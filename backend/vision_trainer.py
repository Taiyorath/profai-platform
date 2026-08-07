"""
vision_trainer.py — Real YOLOv8 Training Engine for VisionAI Platform (MongoDB Edition)

This module handles:
- Storing uploaded images in MongoDB GridFS
- Storing YOLO-format annotation files in MongoDB collections
- Downloading data to /tmp, running real YOLOv8-nano training
- Saving trained models to GridFS
- Streaming training progress via SSE
"""

import os
import json
import shutil
import time
from pathlib import Path
from typing import Generator, List, Dict, Any, Optional

from database import db, fs

# ── Local Temp Directory for Training ─────────────────────────────────────────
# YOLOv8 requires actual files on disk for training, so we download from MongoDB
# to a temporary directory right before training starts.
VISION_TMP = "/tmp/vision_projects"
os.makedirs(VISION_TMP, exist_ok=True)

# ── In-Memory YOLO Model Cache ────────────────────────────────────────────────
# Keep loaded YOLO model instances in memory so they don't need to be
# reloaded from disk on every inference request. Key: project_id
# Value: dict with 'model', 'upload_date', 'path'
_model_cache: Dict[str, Any] = {}


def get_tmp_dir(project_id: str) -> Path:
    p = Path(VISION_TMP) / project_id
    p.mkdir(parents=True, exist_ok=True)
    return p

# ── Metadata helpers (MongoDB) ────────────────────────────────────────────────

def load_project_meta(project_id: str) -> dict:
    if db is None: return {}
    proj = db.projects.find_one({"project_id": project_id})
    return proj or {}

def save_project_meta(project_id: str, meta: dict):
    if db is None: return
    db.projects.update_one({"project_id": project_id}, {"$set": meta}, upsert=True)


# ── Image Storage (MongoDB GridFS) ────────────────────────────────────────────

def save_image(project_id: str, image_id: str, image_bytes: bytes, ext: str = "jpg") -> str:
    """Save raw image bytes to MongoDB GridFS."""
    if fs is None: return ""
    filename = f"{project_id}_{image_id}.{ext}"
    
    # Check if exists
    existing = fs.find_one({"filename": filename, "metadata.project_id": project_id})
    if existing:
        fs.delete(existing._id)
        
    fs.put(image_bytes, filename=filename, metadata={"project_id": project_id, "image_id": image_id, "type": "image"})
    return filename

def list_images(project_id: str) -> List[str]:
    """Return list of image filenames for a project from GridFS."""
    if fs is None: return []
    cursor = fs.find({"metadata.project_id": project_id, "metadata.type": "image"})
    return [doc.filename for doc in cursor]


# ── Annotation Storage (MongoDB) ──────────────────────────────────────────────

def save_annotations(project_id: str, image_id: str, boxes: List[Dict], classes: List[str]):
    """Save bounding box annotations to MongoDB."""
    if db is None: return
    db.annotations.update_one(
        {"project_id": project_id, "image_id": image_id},
        {"$set": {"boxes": boxes, "classes": classes, "updated_at": time.time()}},
        upsert=True
    )

def count_labeled_images(project_id: str) -> int:
    """Count how many images have non-empty annotations in MongoDB."""
    if db is None: return 0
    return db.annotations.count_documents({"project_id": project_id, "boxes": {"$not": {"$size": 0}}})


# ── YAML Dataset Config ───────────────────────────────────────────────────────

def write_dataset_yaml(project_id: str, classes: List[str]) -> str:
    """Write dataset.yaml for ultralytics training to local /tmp."""
    base = str(get_tmp_dir(project_id))
    yaml_content = f"""path: {base}
train: images/train
val: images/train

nc: {len(classes)}
names: {json.dumps(classes)}
"""
    yaml_path = get_tmp_dir(project_id) / "dataset.yaml"
    yaml_path.write_text(yaml_content)
    return str(yaml_path)


# ── Prepare Dataset for Training ──────────────────────────────────────────────

def download_dataset_from_mongo(project_id: str, classes: List[str]) -> int:
    """
    Downloads images from GridFS and annotations from MongoDB to local /tmp
    folder so YOLO can train on them. Returns number of labeled images downloaded.
    """
    if db is None or fs is None: return 0
    
    tmp_dir = get_tmp_dir(project_id)
    img_dir = tmp_dir / "images" / "train"
    lbl_dir = tmp_dir / "labels" / "train"
    
    shutil.rmtree(img_dir, ignore_errors=True)
    shutil.rmtree(lbl_dir, ignore_errors=True)
    img_dir.mkdir(parents=True, exist_ok=True)
    lbl_dir.mkdir(parents=True, exist_ok=True)
    
    # 1. Download images
    images = fs.find({"metadata.project_id": project_id, "metadata.type": "image"})
    downloaded_images = {}
    for img in images:
        img_id = img.metadata.get("image_id")
        if not img_id: continue
        file_ext = img.filename.split(".")[-1]
        local_path = img_dir / f"{img_id}.{file_ext}"
        local_path.write_bytes(img.read())
        downloaded_images[img_id] = file_ext
        
    # 2. Write YOLO format labels
    annotations = db.annotations.find({"project_id": project_id})
    labeled_count = 0
    
    for ann in annotations:
        img_id = ann.get("image_id")
        if img_id not in downloaded_images: continue
        boxes = ann.get("boxes", [])
        if not boxes: continue
        
        lines = []
        for box in boxes:
            label = box.get("label") or box.get("class")
            if label not in classes: continue
            class_idx = classes.index(label)
            xc = box.get("x_center", box.get("xc", 0.5))
            yc = box.get("y_center", box.get("yc", 0.5))
            w  = box.get("width",    box.get("w",  0.2))
            h  = box.get("height",   box.get("h",  0.2))
            lines.append(f"{class_idx} {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")
            
        if lines:
            lbl_path = lbl_dir / f"{img_id}.txt"
            lbl_path.write_text("\n".join(lines))
            labeled_count += 1
            
    return labeled_count


# ── Real YOLOv8 Training ──────────────────────────────────────────────────────

def train_model_streaming(
    project_id: str,
    classes: List[str],
    epochs: int = 30,
    imgsz: int = 416,
    batch: int = 4
) -> Generator[Dict[str, Any], None, None]:
    """Run real YOLOv8-nano training."""
    try:
        from ultralytics import YOLO
    except ImportError:
        yield {"event": "error", "message": "ultralytics not installed on this server."}
        return

    num_images = len(list_images(project_id))
    num_labeled = count_labeled_images(project_id)

    yield {
        "event": "start",
        "project_id": project_id,
        "images": num_images,
        "labeled": num_labeled,
        "classes": classes,
        "epochs": epochs,
        "message": f"Downloading {num_labeled} labeled images from MongoDB..."
    }

    if num_labeled < 1:
        yield {"event": "error", "message": f"No labeled images found for project {project_id}. Please annotate at least 1 image."}
        return

    # Download from MongoDB to /tmp
    actual_labeled = download_dataset_from_mongo(project_id, classes)
    
    if actual_labeled < 1:
        yield {"event": "error", "message": "Failed to download labeled images from MongoDB."}
        return

    # Write dataset YAML
    yaml_path = write_dataset_yaml(project_id, classes)
    yield {"event": "progress", "step": "dataset", "message": f"Dataset YAML written. {actual_labeled} labeled images downloaded.", "epoch": 0, "epochs": epochs}

    # Create output dir
    run_dir = str(get_tmp_dir(project_id) / "runs")
    shutil.rmtree(run_dir, ignore_errors=True)

    yield {"event": "progress", "step": "loading", "message": "Loading YOLOv8-nano base weights...", "epoch": 0, "epochs": epochs}
    
    try:
        model = YOLO("yolov8n.pt")
    except Exception as e:
        yield {"event": "error", "message": f"Failed to load YOLOv8 weights: {e}"}
        return

    yield {"event": "progress", "step": "training", "message": "Training started!", "epoch": 0, "epochs": epochs}

    # Train the model
    try:
        t0 = time.time()
        results = model.train(
            data=yaml_path,
            epochs=epochs,
            imgsz=imgsz,
            batch=batch,
            project=run_dir,
            name="exp",
            verbose=False,
            plots=False,
            save=True,
            exist_ok=True,
            device="cpu",
            workers=0,
            patience=10,
        )
        elapsed = round(time.time() - t0, 1)

        # Upload best.pt to GridFS
        best_src = Path(run_dir) / "exp" / "weights" / "best.pt"
        if not best_src.exists():
            best_src = Path(run_dir) / "exp" / "weights" / "last.pt"
            
        if best_src.exists():
            # Save to GridFS
            model_filename = f"{project_id}_best.pt"
            existing = fs.find_one({"filename": model_filename, "metadata.type": "model"})
            if existing: fs.delete(existing._id)
            fs.put(best_src.read_bytes(), filename=model_filename, metadata={"project_id": project_id, "type": "model"})
        else:
            yield {"event": "error", "message": "Training completed but no model file was generated."}
            return

        # Extract real metrics
        metrics = {}
        try:
            metrics = {
                "map50": round(float(results.results_dict.get("metrics/mAP50(B)", 0)), 4),
                "map50_95": round(float(results.results_dict.get("metrics/mAP50-95(B)", 0)), 4),
                "precision": round(float(results.results_dict.get("metrics/precision(B)", 0)), 4),
                "recall": round(float(results.results_dict.get("metrics/recall(B)", 0)), 4),
            }
        except Exception:
            metrics = {"map50": 0, "precision": 0, "recall": 0}

        # Save metadata
        meta = load_project_meta(project_id)
        meta.update({
            "project_id": project_id,
            "trained": True,
            "version": f"v{meta.get('train_count', 0) + 1}",
            "train_count": meta.get("train_count", 0) + 1,
            "classes": classes,
            "epochs_run": epochs,
            "training_time_s": elapsed,
            "metrics": metrics,
            "trained_at": int(time.time()),
        })
        save_project_meta(project_id, meta)
        
        # Save job history
        db.jobs.insert_one({
            "project_id": project_id,
            "version": meta["version"],
            "base_model": "yolov8n",
            "epochs": epochs,
            "final_map50": metrics["map50"],
            "status": "complete",
            "started_at": int(time.time() - elapsed),
            "completed_at": int(time.time())
        })

        yield {
            "event": "complete",
            "project_id": project_id,
            "version": meta["version"],
            "training_time_s": elapsed,
            "metrics": metrics,
            "message": f"Training complete! Model saved as {meta['version']}."
        }

    except Exception as e:
        yield {"event": "error", "message": f"Training failed: {str(e)}"}


# ── Real YOLO Inference ───────────────────────────────────────────────────────

def predict_with_model(
    project_id: str,
    image_bytes: bytes,
    classes: List[str],
    confidence: float = 0.4
) -> Optional[List[Dict]]:
    """Run real YOLO inference with the trained model from GridFS."""
    if fs is None: return None
    
    # Check if model exists in GridFS
    model_filename = f"{project_id}_best.pt"
    model_file = fs.find_one({"filename": model_filename, "metadata.type": "model"})
    if not model_file:
        return None

    # Download model to /tmp to run inference
    tmp_model_path = get_tmp_dir(project_id) / "best.pt"
    gridfs_upload_date = model_file.upload_date
    
    # Smart cache: only re-download if GridFS model is newer than local cached file
    needs_download = True
    if tmp_model_path.exists():
        local_mtime = tmp_model_path.stat().st_mtime
        if gridfs_upload_date is not None:
            import calendar
            gridfs_ts = calendar.timegm(gridfs_upload_date.timetuple())
            if local_mtime >= gridfs_ts:
                needs_download = False
    
    if needs_download:
        print(f"📥 Downloading model from GridFS: {model_filename}")
        tmp_model_path.write_bytes(model_file.read())
    else:
        print(f"💾 Using cached model file: {model_filename}")

    # Check in-memory model cache (avoid re-loading YOLO each request)
    cache_key = str(gridfs_upload_date) if gridfs_upload_date else str(tmp_model_path.stat().st_mtime)
    cached = _model_cache.get(project_id)

    try:
        from ultralytics import YOLO
        from PIL import Image
        import io

        # Register pi-heif if available so iPhone HEIC images work
        try:
            from pi_heif import register_heif_opener
            register_heif_opener()
        except ImportError:
            pass

        # Reuse cached model if upload date matches
        if cached and cached.get('upload_date') == cache_key:
            model = cached['model']
            print(f"⚡ Using in-memory YOLO model (cached)")
        else:
            print(f"🔄 Loading YOLO model into memory...")
            model = YOLO(str(tmp_model_path))
            _model_cache[project_id] = {'model': model, 'upload_date': cache_key}
            print(f"✅ YOLO model cached in memory for {project_id}")

        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_w, img_h = img.size

        results = model.predict(img, conf=confidence, verbose=False)
        predictions = []

        for result in results:
            boxes = result.boxes
            if boxes is None: continue
            for box in boxes:
                cls_idx = int(box.cls[0])
                conf_score = float(box.conf[0])
                label = classes[cls_idx] if cls_idx < len(classes) else f"class_{cls_idx}"
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                xc = ((x1 + x2) / 2) / img_w
                yc = ((y1 + y2) / 2) / img_h
                w  = (x2 - x1) / img_w
                h  = (y2 - y1) / img_h
                predictions.append({
                    "label": label,
                    "confidence": round(conf_score, 3),
                    "bbox_normalized": {
                        "x_center": round(xc, 4),
                        "y_center": round(yc, 4),
                        "width": round(w, 4),
                        "height": round(h, 4)
                    },
                    "bbox_pixels": {
                        "x": int(x1), "y": int(y1),
                        "width": int(x2 - x1), "height": int(y2 - y1)
                    }
                })
        return predictions
    except Exception as e:
        print(f"⚠️ YOLO inference failed: {e}")
        return None


def has_trained_model(project_id: str) -> bool:
    if fs is None: return False
    return fs.find_one({"filename": f"{project_id}_best.pt", "metadata.type": "model"}) is not None


def get_training_status(project_id: str) -> dict:
    meta = load_project_meta(project_id)
    return {
        "trained": meta.get("trained", False),
        "version": meta.get("version", "v0"),
        "metrics": meta.get("metrics", {}),
        "training_time_s": meta.get("training_time_s", 0),
        "trained_at": meta.get("trained_at"),
        "classes": meta.get("classes", []),
        "images": len(list_images(project_id)),
        "labeled": count_labeled_images(project_id),
        "model_exists": has_trained_model(project_id),
    }
