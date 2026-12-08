# ProfAI Platform 🚀

Autonomous AI Teacher Assistance, Career Intelligence, and Code Practice Platform.

[![Vercel Deployment](https://img.shields.io/badge/Vercel-Live%20Demo-brightgreen?style=flat&logo=vercel)](https://profai-platform.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React%2018-Vite-61DAFB?style=flat&logo=react)](https://react.dev)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20WebGL-black?style=flat&logo=three.js)](https://threejs.org)

---

## 📸 Platform Preview

### 🌐 Landing Page
![ProfAI Unified Landing](docs/landing.png)

### 🎛️ Unified Architecture Dashboard
![ProfAI Platform Dashboard](docs/dashboard.png)

---

## ✨ Modules

### 1. 🎓 AI Teacher Assistance (ProfAI Core)
Upload textbook PDFs and experience an autonomous, interactive 3D lecture delivered by an animated robotic professor with synchronized speech synthesis, hierarchical topic breakdown, and real-time terminal Q&A.

![3D Autonomous AI Professor Lecture](docs/lecture.png)

- **PDF Textbook Ingestion**: Ingests textbook PDFs, chunks content, and generates vector embeddings.
- **Hierarchical Curriculum Generation**: Automatically structures lectures into major conceptual topics and granular minor subsections.
- **3D Animated Professor Avatar**: Real-time Three.js / WebGL-powered robotic professor featuring dynamic expressions, floating gesturing arms, and synchronized lip movement.
- **Smart Speech Synthesis**: Web Speech API integration defaulting to `Google US English` (`G-US English (US)`), with date/symbol phonetic smoothing and instantaneous on-the-fly voice switching.
- **Interactive Terminal Q&A**: Ask any question during the lecture; the AI queries the textbook databank and provides an instant spoken & written answer.

---

### 2. 🎯 AI Skill Gap Analyzer
Bridge the gap between candidate resumes and modern industry job requirements with deep semantic gap analysis and tailored career timelines.

![Skill Gap Analyzer](docs/skillgap.png)

- **Resume & JD Processing**: Upload candidate resume (PDF/DOC) alongside target job descriptions.
- **Deep Gap Identification**: Detects missing technologies, skill deficits, and readiness level percentages.
- **Personalized Career Roadmap**: Generates a step-by-step 30-day learning curriculum tailored specifically to the target role.

---

### 3. ⚡ CodeForge AI
Master technical interviews with adaptive, personalized coding problems grounded in real job requirements and candidate profiles.

![CodeForge AI Interview Sandbox](docs/codeforge.png)

- **Resume-Aware Problem Generation**: Curates algorithmic and system design challenges based on candidate profile.
- **Interactive Monaco Sandbox**: Full-featured code editor with syntax highlighting, live execution, and test cases.
- **Socratic Hint Coach**: Multi-tier adaptive AI hints to guide learners toward optimal algorithmic solutions without spoiling the answer.

---

## 🏗️ Tech Stack

### Frontend
- **Framework**: React 18 + Vite
- **Styling**: TailwindCSS & Custom Stark Monochrome Dark-Mode
- **3D Graphics**: Three.js, `@react-three/fiber`, `@react-three/drei`
- **Code Editor**: Monaco Editor (`@monaco-editor/react`)
- **Speech Engine**: Web Speech API with Phonetic Regex Normalizer
- **Charts & Icons**: Recharts & Lucide React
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

### 2. One-Command Start (Recommended)
```bash
./start.sh
```
This automatically creates `.env` from `.env.example` (if missing), sets up `backend/venv` and `frontend/node_modules` on first run, and starts both servers:
- **Frontend Portal**: `http://localhost:5995`
- **Backend API**: `http://localhost:8000` (Docs: `http://localhost:8000/docs`)

### 3. Manual Backend Setup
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

### 4. Manual Frontend Setup
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
```
Frontend runs on `http://localhost:5995`.

---

## 🛠️ Production Deployment
- **Frontend Live URL**: [https://profai-platform.vercel.app](https://profai-platform.vercel.app)
- **Deployment Configuration**: Configured with root [vercel.json](vercel.json).
- **Backend Deployment**: Ready for Render, Railway, or Google Cloud Run via FastAPI + Uvicorn.

---

## 📄 License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
