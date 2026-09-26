# ProfAI Platform 🚀

Autonomous AI Teacher Assistance, Career Intelligence, and Code Practice Platform.

## ✨ Modules

### 1. 🎓 AI Teacher Assistance (ProfAI Core)
- **PDF Textbook Ingestion**: Upload textbook PDFs and process chapters into vector embeddings.
- **Autonomous Lecture Generation**: Generates comprehensive, pedagogical lecture scripts using Groq / OpenAI LLMs.
- **3D Interactive Professor Avatar**: Three.js / WebGL-powered 3D animated robotic lecturer delivering interactive lessons with gestures and speech synthesis.

### 2. 🎯 AI Skill Gap Analyzer
- **Resume & Job Description Analysis**: Upload candidate resume (PDF) and target job description.
- **Deep Gap Identification**: Analyzes missing skills, tech stack gaps, experience level readiness, and provides scoring metrics.
- **Personalized Career Roadmap**: AI-generated step-by-step learning roadmap tailored to the target role.

### 3. ⚡ CodeForge AI
- **Resume-Aware Coding Problems**: Personalized technical interview questions derived from candidate profile.
- **Live Execution Sandbox**: Interactive Monaco code editor with live syntax checking and runtime execution.
- **Socratic Hint Coach**: Multi-tier adaptive AI hints to guide learners toward optimal algorithmic solutions without spoiling the answer.

---

## 🏗️ Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: TailwindCSS & Custom Modern Dark Mode
- **3D Graphics**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **Code Editor**: Monaco Editor (`@monaco-editor/react`)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Auth & Database**: Firebase Auth & Firestore

### Backend
- **Framework**: FastAPI (Python 3.10+)
- **LLM Integrations**: Groq AI (`llama-3.3-70b`, `llama-3.1-8b`), OpenAI (`gpt-4o`), Google Gemini
- **PDF Extraction**: PyPDF
- **Vector DB**: ChromaDB & Sentence Transformers

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Node.js 18+
- Python 3.10+

### 2. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Create .env file with your API keys:
# GROQ_API_KEY=...
# OPENAI_API_KEY=...
# GOOGLE_API_KEY=...

python main.py
```
Backend runs on `http://localhost:8000` (Docs: `http://localhost:8000/docs`).

### 3. Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```
Frontend runs on `http://localhost:5173` (or `http://localhost:5896`).

---

## 🛠️ Production Deployment
- **Frontend**: Configured for Vercel deployment with `vercel.json`.
- **Backend**: Ready for Render, Railway, or Google Cloud Run via FastAPI + Uvicorn.
