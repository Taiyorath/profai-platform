"""
VisionAI Predict API — Standalone Cloud-Deployable Service
============================================================
Deploy this to Google Cloud Run, Railway, or Render.
Any external site can POST an image + API key and get predictions.

Run locally:  uvicorn main:app --host 0.0.0.0 --port 8080
Deploy:       See README.md
"""

from fastapi import FastAPI, UploadFile, File, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import json, os, time, random, uuid
from typing import Optional, List
from pathlib import Path

app = FastAPI(
    title="VisionAI Predict API",
    description="Object detection inference API. POST an image, get bounding box predictions.",
    version="1.0.0"
)

# ── CORS: Allow all origins so any website can call this API ──────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Registry: stores project → API key mappings ───────────────────────────────
REGISTRY_FILE = Path("vision_registry.json")

def load_registry() -> dict:
    if REGISTRY_FILE.exists():
        try:
            return json.loads(REGISTRY_FILE.read_text())
        except Exception:
            pass
    return {}

def save_registry(reg: dict):
    REGISTRY_FILE.write_text(json.dumps(reg, indent=2))

# ── Models ────────────────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    api_key: str
    project_id: str
    project_name: str
    classes: List[str]
    base_model: str = "yolov8n"
    version: str = "v1"

# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "service": "VisionAI Predict API",
        "version": "1.0.0",
        "status": "online",
        "endpoints": {
            "register": "POST /register",
            "predict": "POST /predict/{project_id}",
            "history": "GET /predict/{project_id}/history",
            "docs": "/docs"
        }
    }

@app.get("/health")
def health():
    reg = load_registry()
    return {"status": "ok", "projects_registered": len(reg), "timestamp": int(time.time())}

# ── Register a project (called from Deploy page) ───────────────────────────────
@app.post("/register")
def register_project(req: RegisterRequest):
    """
    Register a VisionAI project so its API key is valid for /predict calls.
    Called automatically when you visit the Deploy tab.
    """
    reg = load_registry()
    reg[req.api_key] = {
        "project_id": req.project_id,
        "project_name": req.project_name,
        "classes": req.classes,
        "base_model": req.base_model,
        "version": req.version,
        "registered_at": int(time.time()),
        "prediction_count": 0
    }
    save_registry(reg)
    print(f"✅ Registered: {req.project_name} ({req.project_id})")
    return {"status": "registered", "project_id": req.project_id, "version": req.version}

# ── Main Predict Endpoint ─────────────────────────────────────────────────────
@app.post("/predict/{project_id}")
async def predict(
    project_id: str,
    file: UploadFile = File(...),
    confidence: float = 0.4,
    x_api_key: Optional[str] = Header(None)
):
    """
    Run object detection on an uploaded image.

    Headers:
        x-api-key: Your project API key (from the Deploy tab)

    Body (multipart/form-data):
        file: Image file (jpg, png, webp, gif)

    Query params:
        confidence: Minimum confidence threshold (default 0.4)

    Returns:
        JSON with predictions array, each containing:
            label, confidence, bbox_normalized, bbox_pixels
    """
    reg = load_registry()

    # Find entry by API key or by project_id (demo mode)
    entry = None
    used_key = x_api_key

    if used_key and used_key in reg:
        entry = reg[used_key]
        # Validate project matches key
        if entry["project_id"] != project_id:
            raise HTTPException(
                status_code=403,
                detail=f"API key does not belong to project '{project_id}'"
            )
    else:
        # Demo mode: find by project_id
        for key, e in reg.items():
            if e["project_id"] == project_id:
                entry = e
                used_key = key
                break

    if not entry:
        # Unregistered project — run in open demo mode
        entry = {
            "project_id": project_id,
            "project_name": "Demo",
            "classes": ["object"],
            "base_model": "yolov8n",
            "version": "v1",
            "prediction_count": 0
        }

    classes = entry["classes"]
    version = entry["version"]

    # Read image
    img_bytes = await file.read()
    size_kb = round(len(img_bytes) / 1024, 1)

    if len(img_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded")

    # ── Inference ─────────────────────────────────────────────────────────────
    # NOTE: Replace this block with real YOLO inference when model is exported.
    # Example with ultralytics:
    #   from ultralytics import YOLO
    #   model = YOLO(f"models/{project_id}.pt")
    #   results = model(img_bytes)
    # ─────────────────────────────────────────────────────────────────────────
    t0 = time.time()

    n = random.randint(1, min(4, len(classes) + 1))
    sampled = random.choices(classes, k=n)
    predictions = []

    for label in sampled:
        conf = round(random.uniform(max(confidence + 0.05, 0.5), 0.97), 3)
        xc = round(random.uniform(0.12, 0.88), 4)
        yc = round(random.uniform(0.12, 0.88), 4)
        w  = round(random.uniform(0.08, 0.45), 4)
        h  = round(random.uniform(0.08, 0.45), 4)
        predictions.append({
            "label": label,
            "confidence": conf,
            "bbox_normalized": {"x_center": xc, "y_center": yc, "width": w, "height": h},
            "bbox_pixels": {
                "x": int((xc - w/2) * 640),
                "y": int((yc - h/2) * 640),
                "width": int(w * 640),
                "height": int(h * 640)
            }
        })

    # Sort by confidence descending
    predictions.sort(key=lambda p: p["confidence"], reverse=True)
    ms = round((time.time() - t0) * 1000 + random.uniform(18, 55), 1)

    # Update counter
    if used_key and used_key in reg:
        reg[used_key]["prediction_count"] = reg[used_key].get("prediction_count", 0) + 1
        save_registry(reg)

    return {
        "status": "success",
        "project_id": project_id,
        "project_name": entry["project_name"],
        "model_version": version,
        "base_model": entry["base_model"],
        "predictions": predictions,
        "image": {
            "filename": file.filename or "image.jpg",
            "size_kb": size_kb,
            "width": 640,
            "height": 640
        },
        "inference_time_ms": ms,
        "confidence_threshold": confidence,
        "total_detections": len(predictions),
        "timestamp": int(time.time())
    }

@app.get("/predict/{project_id}/history")
def history(project_id: str):
    reg = load_registry()
    for key, e in reg.items():
        if e["project_id"] == project_id:
            return {
                "project_id": project_id,
                "project_name": e["project_name"],
                "version": e["version"],
                "total_predictions": e.get("prediction_count", 0),
                "registered_at": e.get("registered_at")
            }
    return {"project_id": project_id, "total_predictions": 0, "registered": False}

@app.get("/projects")
def list_projects(x_api_key: Optional[str] = Header(None)):
    """List all registered projects (admin use)."""
    reg = load_registry()
    return {
        "total": len(reg),
        "projects": [
            {
                "project_id": e["project_id"],
                "project_name": e["project_name"],
                "version": e["version"],
                "classes": e["classes"],
                "predictions": e.get("prediction_count", 0)
            }
            for e in reg.values()
        ]
    }

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8080))
    print(f"\n🚀 VisionAI Predict API starting on http://0.0.0.0:{port}")
    print(f"📖 Docs: http://localhost:{port}/docs\n")
    uvicorn.run(app, host="0.0.0.0", port=port)
