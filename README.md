# Vision AI ML Deploy Platform 🚀

An end-to-end Machine Learning deployment platform that allows users to upload datasets, annotate images, train state-of-the-art **YOLOv8** object detection models, and deploy them instantly to the cloud as scalable REST APIs.

![Dashboard Preview](./docs/dashboard.png)
*(Platform Dashboard - Deploy & Integrate)*

## ✨ Key Features

- **No-Code Computer Vision**: Go from raw images to a deployed API endpoint without writing a single line of code.
- **In-Browser Annotation**: Built-in bounding box annotation tool. Annotations are saved locally (IndexedDB) and synced to the cloud seamlessly without blocking the UI.
- **1-Click YOLOv8 Training**: Launch real `YOLOv8-nano` training jobs on your uploaded datasets.
- **Live SSE Progress**: Watch your model train in real-time with Server-Sent Events (SSE) streaming metrics (mAP50, precision, recall) straight to the dashboard.
- **Instant Cloud Deployment**: Trained models are saved to MongoDB GridFS and instantly become available on a dedicated `/predict` endpoint.
- **Smart In-Memory Caching**: 
  - Zero cold-start latency for subsequent requests: YOLO models are cached in memory.
  - Background Warmup (`/api/vision/warmup`): Pre-loads the model when you open the deploy page so the first user prediction is instant.
- **Auto-generated Integration Snippets**: Copy-paste ready code (cURL, React, Python, Node.js) to integrate your trained model into any app.
- **Interactive Demo Sandbox**: Test your live endpoint directly from the browser using a dynamically generated HTML/JS sandbox.

---

## 🏗️ Architecture & Tech Stack

![Demo Preview](./docs/demo.png)
*(Interactive HTML Sandbox Testing the API)*

### Frontend (React + Vite)
- **Framework**: React 18 with TypeScript
- **Styling**: Modern, dark-mode CSS with glassmorphism and smooth micro-animations.
- **State Management**: React Hooks + LocalStorage + IndexedDB for offline-first capabilities.
- **Hosting**: Designed for Vercel or any static host.

### Backend (FastAPI + Python)
- **Framework**: FastAPI (Asynchronous, High Performance)
- **Computer Vision Engine**: `ultralytics` (YOLOv8), `Pillow`, `pi-heif` (for iPhone HEIC support).
- **Database**: MongoDB Atlas (GridFS for large model binary storage `.pt`, Collections for metadata and annotations).
- **Hosting**: Render (Cloud Run) / Railway.

### High-Performance Optimizations ⚡
1. **CPU-Optimized PyTorch**: Uses `--extra-index-url https://download.pytorch.org/whl/cpu` to ensure the backend fits within the 512MB RAM limit of free tier hosting (Render/Railway), preventing CUDA OOM crashes.
2. **Smart Model Caching**: Instead of downloading the 6MB `.pt` file on every request, the server checks the `mtime` against MongoDB's `uploadDate` and only downloads if the model has actually been retrained.
3. **In-Memory Retention**: The loaded `YOLO` python object is kept in memory. Prediction inference takes **~250-300ms**.
4. **Global CORS Resilience**: A global exception handler ensures that even if a 500 Internal Server Error occurs, CORS headers are preserved so the frontend receives a clean JSON error instead of a generic "Failed to Fetch".

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB Atlas cluster URL (with `0.0.0.0/0` IP whitelist)

### 1. Clone the Repository
```bash
git clone https://github.com/Taiyorath/profai-platform.git
cd profai-platform
```

### 2. Backend Setup (FastAPI)
```bash
cd backend
python3 -m venv venv
source venv/bin/activate

# Install requirements (CPU torch will be installed to save RAM)
pip install -r requirements.txt

# Set up environment variables
echo "MONGO_URI=your_mongodb_atlas_connection_string" > .env

# Run the backend (runs on http://localhost:8000)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend Setup (React)
Open a new terminal:
```bash
cd frontend
npm install

# Set up environment variables
echo "VITE_BACKEND_URL=http://localhost:8000" > .env

# Run the frontend (runs on http://localhost:5173 or 5896)
npm run dev
```

---

## 📖 How to Use the Platform

1. **Upload**: Navigate to the **Upload** tab. Drag and drop your images (supports JPG, PNG, WEBP, and HEIC). 
2. **Annotate**: Navigate to the **Annotate** tab. Draw bounding boxes around the objects you want the AI to learn. Assign classes (e.g., `apple`, `mango`).
3. **Train**: Go to the **Train** tab. Click **Start Training**. The backend will download your dataset, generate YOLO YAML configs, and train the model in the background. Watch the metrics stream live!
4. **Deploy & Test**: Go to the **Deploy** tab. Your model is now live! 
   - View your auto-generated API key.
   - Use the **Live Test** dropzone to upload an unseen image and get instant bounding box predictions.
   - Click **Open Demo** to view the standalone HTML sandbox.

---

## 🔌 API Reference

Your trained model is instantly available via REST API.

### Endpoint: Predict Image
```http
POST /predict/{project_id}?confidence=0.25&classes=apple,mango
```

**Headers:**
- `x-api-key`: Your project API key (found in the Deploy tab).

**Body (multipart/form-data):**
- `file`: The image file to analyze.

**Response:**
```json
{
  "project_id": "tdsBCYtIgqzx...",
  "model_version": "v3",
  "base_model": "yolov8n (trained)",
  "classes": ["apple"],
  "status": "success",
  "inference_time_ms": 284.3,
  "predictions": [
    {
      "label": "apple",
      "confidence": 0.981,
      "bbox_normalized": {
        "x_center": 0.47,
        "y_center": 0.47,
        "width": 0.66,
        "height": 0.66
      },
      "bbox_pixels": {
        "x": 89,
        "y": 90,
        "width": 422,
        "height": 422
      }
    }
  ]
}
```

---

## 🛠️ Deployment to Production

### Frontend (Vercel)
1. Push to GitHub.
2. Import project in Vercel.
3. Set build command to `npm run build` and output directory to `dist`.

### Backend (Render Cloud Run)
1. Connect GitHub repository to a new Render Web Service.
2. Set Environment to `Python 3`.
3. Set Build Command: `pip install -r requirements.txt`
4. Set Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add `MONGO_URI` to Render Environment Variables.

---
*Built with ❤️ for ML Engineers and Hackers.*
