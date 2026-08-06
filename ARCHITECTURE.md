# ProfAI System Architecture

## High-Level System Design

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER BROWSER                              │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │         React App (localhost:5173)                        │   │
│  │                                                            │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ Upload Screen                                        │ │   │
│  │  │ - File picker                                        │ │   │
│  │  │ - PDF validation                                     │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  │                         ↓                                  │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ Configuration Screen                                 │ │   │
│  │  │ - Topic selection                                    │ │   │
│  │  │ - Language choice                                    │ │   │
│  │  │ - Difficulty level                                   │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  │                         ↓                                  │   │
│  │  ┌─────────────────────────────────────────────────────┐ │   │
│  │  │ Lecture Player                                       │ │   │
│  │  │ ┌───────────────────────────────────────────────┐   │ │   │
│  │  │ │ 3D Professor (Three.js Canvas)               │   │ │   │
│  │  │ │ - Animation sync with audio                   │   │ │   │
│  │  │ │ - Gesture rendering                           │   │ │   │
│  │  │ │ - Emotion-based behavior                      │   │ │   │
│  │  │ └───────────────────────────────────────────────┘   │ │   │
│  │  │ ┌───────────────────────────────────────────────┐   │ │   │
│  │  │ │ Slide Panel                                   │   │ │   │
│  │  │ │ - Current segment display                     │   │ │   │
│  │  │ │ - Visuals & diagrams                          │   │ │   │
│  │  │ │ - Memory tricks                               │   │ │   │
│  │  │ │ - Quiz questions                              │   │ │   │
│  │  │ └───────────────────────────────────────────────┘   │ │   │
│  │  │ ┌───────────────────────────────────────────────┐   │ │   │
│  │  │ │ Controls                                      │   │ │   │
│  │  │ │ - Play/Pause                                  │   │ │   │
│  │  │ │ - Progress slider                             │   │ │   │
│  │  │ │ - Segment list                                │   │ │   │
│  │  │ └───────────────────────────────────────────────┘   │ │   │
│  │  │                     ↓                                 │ │   │
│  │  │  ┌──────────────────────────────────────────────┐   │ │   │
│  │  │  │ Ask Questions                                │   │ │   │
│  │  │  │ - Text input field                           │   │ │   │
│  │  │  │ - Real-time response                         │   │ │   │
│  │  │  └──────────────────────────────────────────────┘   │ │   │
│  │  └─────────────────────────────────────────────────────┘ │   │
│  │                                                            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                         ↕ (HTTP/REST)                            │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                      FASTAPI BACKEND                             │
│                   (localhost:8000)                               │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              API ENDPOINTS                               │   │
│  │                                                            │   │
│  │  POST /upload                                             │   │
│  │  ├─ Receive PDF file                                      │   │
│  │  └─ Return session_id                                     │   │
│  │                                                            │   │
│  │  POST /generate_lecture                                   │   │
│  │  ├─ Retrieve context (RAG)                                │   │
│  │  ├─ Generate script (LLM)                                 │   │
│  │  ├─ Generate voice (Colab)                                │   │
│  │  └─ Return script + audio_url                             │   │
│  │                                                            │   │
│  │  POST /ask                                                │   │
│  │  ├─ Get question                                          │   │
│  │  ├─ Generate response                                     │   │
│  │  └─ Return response script                                │   │
│  │                                                            │   │
│  │  GET /audio/{filename}                                    │   │
│  │  └─ Stream audio file                                     │   │
│  │                                                            │   │
│  │  GET /health                                              │   │
│  │  └─ Check if services running                             │   │
│  │                                                            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                         ↓                                         │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │            SERVICE LAYERS                                │   │
│  │                                                            │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │ RAG ENGINE (rag_engine.py)                         │  │   │
│  │  │                                                     │  │   │
│  │  │ process_pdf(pdf_path, session_id)                 │  │   │
│  │  │ ├─ Load PDF with PyPDF                            │  │   │
│  │  │ ├─ Split into chunks (RecursiveCharacterSplitter)│  │   │
│  │  │ ├─ Create embeddings (SentenceTransformers)      │  │   │
│  │  │ └─ Store in ChromaDB                             │  │   │
│  │  │                                                     │  │   │
│  │  │ retrieve_context(query, session_id)               │  │   │
│  │  │ └─ Semantic search via ChromaDB                   │  │   │
│  │  │    Returns top-k relevant chunks                  │  │   │
│  │  │                                                     │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  │                                                            │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │ LECTURE GENERATOR (lecture_generator.py)           │  │   │
│  │  │ [PEDAGOGY ENGINE]                                  │  │   │
│  │  │                                                     │  │   │
│  │  │ generate_lecture_script(context, topic)           │  │   │
│  │  │ ├─ Send to LLM with SYSTEM_PROMPT                 │  │   │
│  │  │ │  (teaches how to improvise lectures)            │  │   │
│  │  │ └─ LLM returns JSON with:                         │  │   │
│  │  │    ├─ Title                                        │  │   │
│  │  │    ├─ Hook (opening line)                         │  │   │
│  │  │    ├─ Segments (15-25 per lecture):               │  │   │
│  │  │    │  ├─ Text (what professor says)               │  │   │
│  │  │    │  ├─ Gesture (idle|talking|excited|etc)      │  │   │
│  │  │    │  ├─ Emotion (neutral|excited|curious|etc)   │  │   │
│  │  │    │  ├─ Pace (slow|normal|fast)                  │  │   │
│  │  │    │  ├─ Pause_after (seconds)                    │  │   │
│  │  │    │  └─ Show_visual (diagram description)        │  │   │
│  │  │    ├─ Quiz question                               │  │   │
│  │  │    └─ Memory trick                                │  │   │
│  │  │                                                     │  │   │
│  │  │ generate_followup_response(question, context)     │  │   │
│  │  │ └─ Similar process for student questions          │  │   │
│  │  │                                                     │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  │                                                            │   │
│  │  ┌────────────────────────────────────────────────────┐  │   │
│  │  │ SESSION MANAGER                                    │  │   │
│  │  │                                                     │  │   │
│  │  │ Tracks:                                            │  │   │
│  │  │ - PDF files per session                           │  │   │
│  │  │ - ChromaDB collections                            │  │   │
│  │  │ - Generated audio files                           │  │   │
│  │  │ - Session metadata                                │  │   │
│  │  │                                                     │  │   │
│  │  └────────────────────────────────────────────────────┘  │   │
│  │                                                            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                         ↓                                         │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │          DATA STORAGE                                   │   │
│  │                                                            │   │
│  │  FileSystem:                                             │   │
│  │  ├─ uploads/                                            │   │
│  │  │  ├─ {session_id}.pdf                               │   │
│  │  │  ├─ {session_id}_lecture.wav                        │   │
│  │  │  └─ {session_id}_answer.wav                         │   │
│  │  │                                                       │   │
│  │  ChromaDB (Vector Store):                               │   │
│  │  └─ chroma_db/                                          │   │
│  │     └─ session_{session_id} collection                 │   │
│  │        ├─ Embeddings (1536-dim vectors)                │   │
│  │        ├─ Metadata (page numbers, source)              │   │
│  │        └─ Text chunks (semantic units)                 │   │
│  │                                                            │   │
│  └──────────────────────────────────────────────────────────┘   │
│                         ↕ (HTTPS/ngrok)                          │
└─────────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                             │
│                                                                   │
│  ┌────────────────────────────┐ ┌──────────────────────────────┐│
│  │  LLM SERVICE               │ │ VOICE SERVICE (Colab)        ││
│  │                            │ │                              ││
│  │  OpenAI GPT-4o-mini        │ │ Flask + TTS                  ││
│  │  or Google Gemini          │ │ Coqui XTTS-v2 Model         ││
│  │                            │ │ GPU Acceleration             ││
│  │  Input: Topic + Context    │ │                              ││
│  │  Output: JSON Script       │ │ Input: Text + Language       ││
│  │                            │ │ Output: WAV Audio            ││
│  │                            │ │                              ││
│  │  Cost: ~$0.01-0.10/lecture │ │ Cost: FREE (Colab)           ││
│  │                            │ │ ngrok tunneling              ││
│  │                            │ │                              ││
│  └────────────────────────────┘ └──────────────────────────────┘│
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
User Action → Frontend Event → API Call → Backend Processing → External Service → Response → Frontend Update → Rendering

EXAMPLE: Upload PDF and Generate Lecture

1. User clicks upload
   └─> Frontend: POST /upload with FormData(file)

2. Backend receives PDF
   ├─> Save to uploads/{session_id}.pdf
   └─> Call rag_engine.process_pdf()
       ├─> PyPDFLoader reads file
       ├─> RecursiveCharacterTextSplitter chunks it
       ├─> SentenceTransformer creates embeddings
       └─> ChromaDB stores collection
   └─> Return session_id

3. User enters topic and clicks "Generate Lecture"
   └─> Frontend: POST /generate_lecture {session_id, topic, language}

4. Backend orchestrates:
   ├─> RAG: retrieve_context(topic, session_id)
   │   └─> ChromaDB similarity search
   │       └─> Returns top-5 relevant chunks
   │
   ├─> LECTURE_GEN: generate_lecture_script(context, topic)
   │   ├─> Call OpenAI/Gemini API
   │   ├─> Send SYSTEM_PROMPT + content
   │   └─> LLM returns JSON script
   │       {title, hook, segments[], memory_trick, quiz_question}
   │
   ├─> VOICE: Full text → Voice Server
   │   ├─> HTTP POST to VOICE_SERVER_URL/generate_voice
   │   ├─> Colab TTS processes text
   │   └─> Returns WAV audio
   │
   ├─> Calculate timings
   │   └─> Distribute audio duration across segments
   │
   └─> Return {script, audio_url, total_duration}

5. Frontend receives and displays:
   ├─> Load audio file
   ├─> Parse script segments
   ├─> Render 3D character
   └─> Display slide panel

6. User clicks Play
   ├─> Audio plays
   ├─> Frontend polls currentTime every 100ms
   ├─> For each segment timestamp reached:
   │   ├─> Update current gesture animation
   │   ├─> Update emotion state
   │   ├─> Update current visual
   │   └─> Highlight current segment in panel
   └─> Rendering updates in real-time
```

## Component Interaction

```
┌─────────────────────────────────────────────────┐
│              Frontend Components                 │
│                                                   │
│  App.jsx (Main Orchestrator)                    │
│  ├─ State: {step, sessionId, script, audio}    │
│  ├─ Manages upload/config/lecture flows        │
│  └─ Routes to child components                  │
│      │                                           │
│      ├─> LecturePlayer                          │
│      │   ├─ State: {currentSegment, gesture}   │
│      │   ├─ Effect: Audio sync loop             │
│      │   ├─ Children:                           │
│      │   │  ├─> ProfessorScene               │
│      │   │  │   ├─ Three.js Canvas            │
│      │   │  │   ├─ Animation blending        │
│      │   │  │   └─ Props: gesture, emotion   │
│      │   │  │                                  │
│      │   │  └─> SlidePanel                   │
│      │   │      ├─ Current segment display   │
│      │   │      ├─ Visual area                │
│      │   │      └─ Memory tricks section      │
│      │   │                                     │
│      │   └─ Props: script, audioUrl           │
│      │       └─ Callback: handleSeek          │
│      │                                         │
│      └─> UploadScreen / ConfigScreen          │
│          ├─ Form inputs                       │
│          └─ API calls to backend              │
│                                                 │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│              Backend Modules                     │
│                                                   │
│  main.py (FastAPI Application)                 │
│  ├─ Initializes FastAPI app                    │
│  ├─ Defines all routes                         │
│  ├─ CORS middleware setup                      │
│  └─ Imports:                                    │
│      ├─> rag_engine                           │
│      └─> lecture_generator                    │
│                                                 │
│  rag_engine.py (Vector Search)                │
│  ├─ process_pdf()                              │
│  ├─ retrieve_context()                         │
│  └─ cleanup_session()                          │
│      └─ Uses ChromaDB + SentenceTransformers  │
│                                                 │
│  lecture_generator.py (Pedagogy)              │
│  ├─ generate_lecture_script()                  │
│  ├─ generate_followup_response()               │
│  └─ initialize_client() → OpenAI/Gemini      │
│      └─ Uses LangChain for LLM calls          │
│                                                 │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│           External Service Integration           │
│                                                   │
│  OpenAI / Google Gemini                         │
│  └─> LLM for script generation                │
│      Request: {system_prompt, user_prompt}    │
│      Response: {JSON script}                   │
│                                                 │
│  Colab Voice Server                            │
│  └─> TTS for audio generation                 │
│      Request: {text, language}                │
│      Response: WAV audio stream                │
│                                                 │
│  ChromaDB                                       │
│  └─> Vector storage for PDFs                  │
│      Stores: Embeddings + Metadata            │
│      Query: Similarity search                  │
│                                                 │
└─────────────────────────────────────────────────┘
```

## Deployment Architecture

```
Development:
  Frontend Dev Server (Vite) ←→ Backend Dev Server ←→ Local Colab Tunnel
  localhost:5173             localhost:8000           ngrok tunnel

Production:
  ┌──────────────────────────────────────────────────────────────┐
  │                      CDN / Load Balancer                      │
  └──────────────────────────────────────────────────────────────┘
         ↓                              ↓                    ↓
  ┌─────────────────┐  ┌──────────────────────────┐  ┌──────────────────┐
  │  Vercel         │  │  Railway/Render Backend  │  │  Voice Service   │
  │  (Frontend)     │  │  (FastAPI Server)        │  │  (Colab/RunPod)  │
  │                 │  │                          │  │                  │
  │  ✓ Static files │  │  ✓ API endpoints         │  │  ✓ TTS Service   │
  │  ✓ Auto-deploy  │  │  ✓ Auto-scaling         │  │  ✓ GPU access    │
  │  ✓ Caching      │  │  ✓ Environment vars     │  │  ✓ Tunneling     │
  │  ✓ Analytics    │  │  ✓ Logs & monitoring    │  │                  │
  │                 │  │                          │  │                  │
  │  Domain:        │  │  Domain:                 │  │  Domain:         │
  │  profai.com     │  │  api.profai.com          │  │  voice.profai.com│
  │                 │  │                          │  │                  │
  └─────────────────┘  └──────────────────────────┘  └──────────────────┘
         ↓                       ↓                           ↓
  ┌──────────────────────────────────────────────────────────────┐
  │                   Database/Storage                            │
  │                                                                │
  │  PostgreSQL (metadata)                                        │
  │  ├─ User sessions                                            │
  │  ├─ Lecture history                                          │
  │  └─ Feedback data                                            │
  │                                                                │
  │  S3 / Cloud Storage (files)                                   │
  │  ├─ PDFs                                                      │
  │  ├─ Generated audio                                          │
  │  └─ Model cache                                              │
  │                                                                │
  │  Redis (sessions)                                             │
  │  └─ Distributed session management                          │
  │                                                                │
  └──────────────────────────────────────────────────────────────┘
```

## Performance Considerations

```
Frontend Optimization:
  • Vite for ~300ms dev startup
  • Code splitting for lazy loading
  • Three.js LOD for 3D performance
  • Audio compression for streaming
  • CSS-in-JS for dynamic styling

Backend Optimization:
  • FastAPI async for concurrent requests
  • ChromaDB indexing for fast search
  • Response caching
  • Batch processing for voice
  • Connection pooling for DB

Voice Service Optimization:
  • GPU acceleration in Colab
  • Model caching after first load
  • Streaming responses
  • Fallback to lower quality if needed

Memory Management:
  • Chunk PDFs (not full load)
  • Stream audio (not full buffer)
  • Delete old sessions
  • Limit concurrent operations
```

---

This architecture supports:
- ✅ 100-1000s concurrent users
- ✅ Fast response times (<2s)
- ✅ Reliable delivery
- ✅ Easy scaling
- ✅ Production monitoring
- ✅ Cost optimization
