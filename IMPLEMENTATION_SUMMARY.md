# ProfAI Platform — Implementation & Architecture Guide

A complete, unified technical reference for the **ProfAI Platform**, detailing system architecture, module specifications, API endpoints, environment configuration, troubleshooting, and deployment workflows.

---

## 1. System Overview & Architecture

ProfAI is an integrated AI-powered engineering and educational platform organized into three core pillars:

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                   CLIENT BROWSER                                │
│                                                                                 │
│   Landing Page (Hero + 3D Avatar Scene + Google Auth)                           │
│        │                                                                        │
│        ▼                                                                        │
│   Dashboard (Module Selector)                                                   │
│   ├── Module 1: ProfAI Core (AI Teacher Assistance & 3D Interactive Lectures)   │
│   ├── Module 2: AI Skill Gap Analyzer (Resume vs JD Career Roadmap)             │
│   └── Module 3: CodeForge AI (Personalized Coding Sandbox & Socratic Coach)     │
└──────────────────────────────────────┬──────────────────────────────────────────┘
                                       │ HTTP / REST APIs
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                               FASTAPI BACKEND (8000)                            │
│                                                                                 │
│   ├── /upload               -> PDF Textbook Ingestion & PyPDF parsing           │
│   ├── /generate_lecture     -> RAG Context Retrieval + LLM Lecture Script       │
│   ├── /ask                  -> Real-time Q&A on lecture context                 │
│   ├── /api/skill_gap        -> Resume/JD Skill Gap Extraction & Scoring         │
│   ├── /api/codeforge        -> Coding Question Generation, Runner, & Consultant │
│   └── /api/roadmap          -> AI 30-Day Personalized Learning Timeline         │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Core Modules Specification

### 🎓 Module 1: AI Teacher Assistance (`profai`)
- **Full-Document Databank Ingestion & Storage**:
  - Automatically parses and persists all pages (even 20+ page textbooks) in session memory and ChromaDB vector index.
  - Page-by-page mapping enables exact citation and grounded answers.
- **Hierarchical Curriculum Generation**:
  - Automatically organizes the uploaded document into **Major Topics** (e.g. `Section 1: Foundations & Architecture`, `Section 2: Core Protocols`) and nested **Minor Topics** (e.g. `1.1 Streaming Pipelines`, `1.2 Signaling`).
  - Guarantees complete, deep coverage across all pages so students listening to the slides cover everything in the document without omissions.
  - Spoken professor sentences are articulate, coherent, and fluent (eliminating sentence shredding on punctuation).
- **Extra Knowledge & Industry Insights**:
  - Every slide segment includes an **Extra Knowledge** card delivering real-world production insights, architectural patterns, and practical trade-offs extending beyond the textbook text.
- **Persistent Terminal Q&A**:
  - The `TERMINAL` tab allows querying the document databank at any time.
  - Employs hybrid semantic vector retrieval + page-level direct keyword scoring to provide accurate, authoritative answers grounded in the uploaded document.
- **Seamless Live Voice Switching**:
  - Automatically defaults to **US English** (`en-US`) voices (e.g. Google US English, Samantha, Alex) while preserving all previous system English voices (UK, Australian, etc.) in the selector.
  - Enables instantaneous live voice switching while the professor is actively speaking: selecting a new voice cancels old audio and immediately restarts the current slide with the chosen voice without skipping or triggering slide advancement loops.
- **Phonetic Speech Sanitization**:
  - Implements an automated text-to-speech cleaning pipeline in both frontend and backend.
  - Converts dates (e.g. `2024-09-27` -> `September 27, 2024`), times, slashes (e.g. `and/or` -> `and or`, `P2P/SFU` -> `P2P or SFU`), underscores (e.g. `snake_case` -> `snake case`), and abbreviations (`e.g.`, `i.e.`, `etc.`, `1.1`) into natural spoken English.
  - Completely eliminates awkward TTS pronunciations of "dot", "underscore", or "slash".
- **3D Animated Avatars**:
  - `robo`: Core AI Robot
  - `robo2`: Cyber AI Robot
  - `tamauz`: Quantum AI
  - Real-time gesture rendering (`explaining`, `thinking`, `welcoming`, `pointing`, `celebrate`) synchronized with speech.

### 🎯 Module 2: AI Skill Gap Analyzer (`skillgap`)
- **Universal Multi-Format Document Ingestion**:
  - Automatically parses PDF, DOCX (Word), legacy DOC, and plain text files.
  - Multi-tier extraction: `python-docx` -> Direct ZIP/XML parsing -> `pypdf.PdfReader` -> UTF-8/Latin-1 decoders -> Binary ASCII string extractors.
  - Prevents stream corruption errors and ensures 100% extraction resilience.
- **Deep Semantic Skill Analysis**:
  - 100+ skill taxonomy spanning Languages, Frontend, Backend, Databases, Cloud/DevOps, Testing, and System Design.
  - Intelligently segments candidate competencies into **Matched & Verified**, **Weak / Partial Exposure**, and **Missing Critical Skills**.
  - Computes a weighted, realistic Match Score (0-100%).
- **Company & Role Intelligence**:
  - Extracts target organization name (e.g. Alvino, Amazon, Google) and job role from JD text or filename.
  - Generates hiring difficulty calibration, technical stack priorities, and culture alignment signals.
- **Personalized 6-Week Learning Roadmap**:
  - Structured week-by-week timeline with practical tasks, estimated hours, and curated official documentation resources.
- **Actionable Resume Suggestions**:
  - Provides Google XYZ-format bullet rewrites, ATS-friendly keyword indexing, and architecture highlight recommendations.
- **Dynamic Interview Prep**:
  - Auto-generates Easy, Medium, and Hard technical questions, STAR-method behavioral questions, and company-specific alignment prompts.

### ⚡ Module 3: CodeForge AI (`codeforge`)
- **Company & Resume-Aware Problems**: Dynamically generates algorithm challenges tailored to candidate weak areas (Amazon, Google, Microsoft styles).
- **Execution Sandbox**: Runs user code in an isolated subprocess with automated test case evaluation. Supports functions (`def isValid(s): ...`, `def solution(nums): ...`) and procedural scripts.
- **Live Screen-Aware Consultant**:
  - Displays real-time `LIVE SCREEN SYNC` status.
  - Receives live editor code, problem description, and console test outputs.
  - Guides the user with next-line logic and targeted debugging.
  - **Strict Scope Boundary**: Rejects off-topic inquiries to keep candidate focused on the active problem.

---

## 3. Backend API Reference

### Core Lecture APIs
| Endpoint | Method | Description |
|---|---|---|
| `/upload` | `POST` | Upload textbook PDF, extract text, returns `session_id` |
| `/generate_lecture` | `POST` | Generates structured lecture script with topic, level, and language |
| `/ask` | `POST` | Ask follow-up questions during 3D lecture playback |
| `/health` | `GET` | System health check and model availability |

### Skill Gap APIs
| Endpoint | Method | Description |
|---|---|---|
| `/api/skill_gap/analyze` | `POST` | Analyzes resume PDF vs Job Description text |
| `/api/roadmap/generate` | `POST` | Generates custom career timeline |

### CodeForge APIs
| Endpoint | Method | Description |
|---|---|---|
| `/api/codeforge/resume/upload` | `POST` | Parses resume for DSA recommendations |
| `/api/codeforge/questions/generate` | `POST` | Generates tailored coding challenge with test cases |
| `/api/codeforge/execute/run` | `POST` | Runs code in sandbox against challenge test cases |
| `/api/codeforge/consultant/chat` | `POST` | Screen-aware interactive AI interview consultant |
| `/api/codeforge/roadmap/generate` | `POST` | Generates 4-week coding practice plan |
| `/api/codeforge/analytics` | `GET` | Retrieves practice performance metrics |

---

## 4. Environment Variables Configuration

Create a `.env` file in the project root:

```env
# Server Port & Mode
PORT=8000
ENV=dev

# Frontend API Endpoint
VITE_BACKEND_URL=http://localhost:8000

# LLM Keys (Groq is recommended for ultra-fast generation)
GROQ_API_KEY=gsk_your_groq_api_key_here
OPENAI_API_KEY=sk_your_openai_key_here
GOOGLE_API_KEY=your_gemini_api_key_here

# Firebase Authentication (Optional client-side config)
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
```

---

## 5. Troubleshooting Guide

### 1. Port Conflicts (Port 8000 or 5896 in use)
```bash
# Find and kill process on port 8000
lsof -ti :8000 | xargs kill -9

# Find and kill process on port 5896
lsof -ti :5896 | xargs kill -9
```

### 2. Python Virtual Environment Setup
Ensure Python 3.10+ is used:
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

### 3. Frontend Build & Dependencies
```bash
cd frontend
npm install --legacy-peer-deps
npm run build   # Validates production build
npm run dev     # Starts local development server
```

### 4. Git Author Verification / Vercel Deployments
If Vercel blocks deployment due to commit author verification:
```bash
git config --global user.name "YourName"
git config --global user.email "your-verified-github-email@example.com"
```
Or disable "Git Author Verification" in Vercel under **Project Settings → Deployment Protection**.

---

## 7. Mobile & Responsive Design Architecture

ProfAI is engineered for fluid responsiveness across desktop, tablet, and mobile devices (screen widths from 320px up to 4K):

1. **CodeForge Practice View (`PracticeView.jsx`)**:
   - **Desktop (> 1024px)**: Full 3-column split (`330px 1fr 390px`) displaying the Challenge description, Monaco Code Editor, and Consultant AI side-by-side.
   - **Mobile / Tablet (≤ 1024px)**: Automatically displays an adaptive segmented top bar `[ 📄 CHALLENGE | 💻 CODE | 🤖 CONSULTANT ]`. Selecting any tab renders that panel at 100% full width and height without unmounting the Monaco editor or losing active cursor/editor state.
   - **Test Case Cards**: Test case results dynamically adapt with `repeat(auto-fit, minmax(130px, 1fr))` preventing input/expected/actual clipping on narrow phones.

2. **Landing Page (`Landing.jsx`)**:
   - Responsive hero layout collapses from 2-column to single-column stacked layout on mobile screens (`≤ 900px`).
   - Dynamic typography with CSS `clamp()` (`clamp(40px, 8vw, 84px)`) and responsive paddings.
   - Project overview cards scale seamlessly using `repeat(auto-fit, minmax(260px, 1fr))`.

3. **Module Selector (`Dashboard.jsx`)**:
   - Terminal module selection grid smoothly reflows from 3 columns down to 1 column on mobile phones (`minmax(260px, 1fr)`).
   - Flexible headers and padding ensure touch targets are easily accessible.

4. **Skill Gap Analyzer (`SkillGapAnalyzer.jsx` & subcomponents)**:
   - Dual upload dropzones for Resume and Job Description transition from side-by-side to vertically stacked cards on mobile devices.
   - Match gauges, intelligence cards, and interview simulator config bars wrap cleanly without horizontal scrollbars.

5. **3D Lecture Player (`LecturePlayer.jsx` & `SlidePanel.jsx`)**:
   - On screens `≤ 900px`, the 3D Professor scene transitions to a responsive top viewport (42vh) with the interactive Slide & Q&A panel positioned below (58vh).
   - Speed and voice selectors adapt with compact touch-friendly chips.

---

## 8. Directory Structure

```
profai-platform/
├── backend/
│   ├── main.py                  # FastAPI application & route controllers
│   ├── codeforge_engine.py      # Code execution sandbox, Tree parser & Consultant AI
│   ├── lecture_generator.py     # Lecture script synthesis
│   ├── rag_engine.py            # PDF document indexing & retrieval
│   ├── skill_gap_engine.py      # Resume & JD analysis engine
│   ├── skill_gap_mock.py        # Mock fallback data for skill gap
│   ├── requirements.txt         # Production dependencies
│   ├── uploads/                 # Temporary user upload directory
│   └── chroma_db/               # Vector database directory
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Main view manager & state router
│   │   ├── pages/
│   │   │   ├── Landing.jsx      # Home hero with 3D avatar & auth
│   │   │   ├── Dashboard.jsx    # Module selection terminal
│   │   │   ├── SkillGapAnalyzer.jsx # Career intelligence interface
│   │   │   └── CodeForge.jsx    # Coding practice workspace
│   │   └── components/
│   │       ├── codeforge/       # PracticeView, Editor, Consultant panel
│   │       ├── skillgap/        # Skills radar & roadmap visualizers
│   │       └── ProfessorScene.jsx # Three.js 3D lecture presenter
│   ├── package.json             # Frontend dependencies
│   ├── vercel.json              # Vercel deployment routes
│   └── vite.config.js           # Vite server configuration
├── run.sh                       # Unified startup script for backend & frontend
├── setup.sh                     # Automated one-step dependency installer
├── IMPLEMENTATION_SUMMARY.md    # Complete architectural guide (this file)
└── README.md                    # Quick start & repository overview
```


