"""
vision_trainer.py — Real YOLOv8 Training Engine for VisionAI Platform

This module handles:
- Storing uploaded images on the backend filesystem
- Storing YOLO-format annotation files per image
- Running real ultralytics YOLOv8-nano training on the annotated dataset
- Serving real trained model inference
- Streaming training progress via SSE
"""

import os
import json
import shutil
import time
from pathlib import Path
from typing import Generator, List, Dict, Any, Optional

# ── Directory Layout ──────────────────────────────────────────────────────────
VISION_BASE = "/tmp/vision_projects"
os.makedirs(VISION_BASE, exist_ok=True)


def project_dir(project_id: str) -> Path:
    p = Path(VISION_BASE) / project_id
    p.mkdir(parents=True, exist_ok=True)
    return p


def images_dir(project_id: str) -> Path:
    d = project_dir(project_id) / "images" / "train"
    d.mkdir(parents=True, exist_ok=True)
    return d


def labels_dir(project_id: str) -> Path:
    d = project_dir(project_id) / "labels" / "train"
    d.mkdir(parents=True, exist_ok=True)
    return d


def model_path(project_id: str) -> Path:
    return project_dir(project_id) / "model" / "best.pt"


def metadata_path(project_id: str) -> Path:
    return project_dir(project_id) / "metadata.json"


# ── Metadata helpers ──────────────────────────────────────────────────────────

def load_project_meta(project_id: str) -> dict:
    mp = metadata_path(project_id)
    if mp.exists():
        try:
            return json.loads(mp.read_text())
        except Exception:
            pass
    return {}


def save_project_meta(project_id: str, meta: dict):
    metadata_path(project_id).write_text(json.dumps(meta, indent=2))


# ── Image Storage ─────────────────────────────────────────────────────────────

def save_image(project_id: str, image_id: str, image_bytes: bytes, ext: str = "jpg") -> str:
    """Save raw image bytes to backend filesystem. Returns filename."""
    filename = f"{image_id}.{ext}"
    img_path = images_dir(project_id) / filename
    img_path.write_bytes(image_bytes)
    return filename


def list_images(project_id: str) -> List[str]:
    """Return list of image filenames for a project."""
    d = images_dir(project_id)
    return [f.name for f in d.iterdir() if f.suffix in {".jpg", ".jpeg", ".png", ".webp"}]


# ── Annotation Storage (YOLO format) ─────────────────────────────────────────

def save_annotations(project_id: str, image_id: str, boxes: List[Dict], classes: List[str], img_w: int = 640, img_h: int = 640):
    """
    Save bounding box annotations in YOLO format.
    boxes: list of {label, x_center, y_center, width, height} — all normalized 0-1
    """
    label_path = labels_dir(project_id) / f"{image_id}.txt"
    lines = []
    for box in boxes:
        label = box.get("label") or box.get("class")
        if label not in classes:
            continue
        class_idx = classes.index(label)
        # Coordinates should already be normalized (0-1)
        xc = box.get("x_center", box.get("xc", 0.5))
        yc = box.get("y_center", box.get("yc", 0.5))
        w  = box.get("width",    box.get("w",  0.2))
        h  = box.get("height",   box.get("h",  0.2))
        lines.append(f"{class_idx} {xc:.6f} {yc:.6f} {w:.6f} {h:.6f}")
    label_path.write_text("\n".join(lines))


def count_labeled_images(project_id: str) -> int:
    """Count how many images have non-empty annotation files."""
    ld = labels_dir(project_id)
    count = 0
    for f in ld.iterdir():
        if f.suffix == ".txt" and f.stat().st_size > 0:
            count += 1
    return count


# ── YAML Dataset Config ───────────────────────────────────────────────────────

def write_dataset_yaml(project_id: str, classes: List[str]) -> str:
    """Write dataset.yaml for ultralytics training. Returns path."""
    base = str(project_dir(project_id))
    yaml_content = f"""path: {base}
train: images/train
val: images/train

nc: {len(classes)}
names: {json.dumps(classes)}
"""
    yaml_path = project_dir(project_id) / "dataset.yaml"
    yaml_path.write_text(yaml_content)
    return str(yaml_path)


# ── Real YOLOv8 Training ──────────────────────────────────────────────────────

def train_model_streaming(
    project_id: str,
    classes: List[str],
    epochs: int = 30,
    imgsz: int = 416,
    batch: int = 4
) -> Generator[Dict[str, Any], None, None]:
    """
    Run real YOLOv8-nano training. Yields SSE-compatible dicts.
    Designed to be called from a FastAPI StreamingResponse.
    """
    try:
        from ultralytics import YOLO
        import yaml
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
        "message": f"Starting YOLOv8-nano training on {num_labeled} labeled images across {len(classes)} classes..."
    }

    if num_labeled < 1:
        yield {"event": "error", "message": f"No labeled images found for project {project_id}. Please annotate at least 1 image."}
        return

    # Write dataset YAML
    yaml_path = write_dataset_yaml(project_id, classes)
    yield {"event": "progress", "step": "dataset", "message": f"Dataset YAML written. {num_labeled} labeled images found.", "epoch": 0, "epochs": epochs}

    # Create output dir
    run_dir = str(project_dir(project_id) / "runs")
    shutil.rmtree(run_dir, ignore_errors=True)

    # Load base model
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

        # Copy best.pt to our standard location
        best_src = Path(run_dir) / "exp" / "weights" / "best.pt"
        model_dest = project_dir(project_id) / "model"
        model_dest.mkdir(exist_ok=True)
        
        if best_src.exists():
            shutil.copy(str(best_src), str(model_dest / "best.pt"))
        else:
            # Try last.pt as fallback
            last_src = Path(run_dir) / "exp" / "weights" / "last.pt"
            if last_src.exists():
                shutil.copy(str(last_src), str(model_dest / "best.pt"))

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

        yield {
            "event": "complete",
            "project_id": project_id,
            "version": meta["version"],
            "training_time_s": elapsed,
            "metrics": metrics,
            "message": f"Training complete in {elapsed}s! Model saved as {meta['version']}."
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
    """
    Run real YOLO inference with the trained model.
    Returns list of predictions or None if no trained model found.
    """
    mp = model_path(project_id)
    if not mp.exists():
        return None  # No trained model — caller should fall back to Groq Vision

    try:
        from ultralytics import YOLO
        from PIL import Image
        import io

        model = YOLO(str(mp))
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        img_w, img_h = img.size

        results = model.predict(img, conf=confidence, verbose=False)
        predictions = []

        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue
            for box in boxes:
                cls_idx = int(box.cls[0])
                conf_score = float(box.conf[0])
                label = classes[cls_idx] if cls_idx < len(classes) else f"class_{cls_idx}"
                # xyxy format
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                # Normalize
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
    return model_path(project_id).exists()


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
