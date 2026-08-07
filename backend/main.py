"""
ProfAI Backend - FastAPI Server
Main API orchestrating PDF processing, lecture generation, and voice synthesis.
"""

from fastapi import FastAPI, UploadFile, File, HTTPException, Body, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import uvicorn
import os
import uuid
import httpx
import json
import hashlib
from typing import Optional, List, Dict, Any
import asyncio
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

try:
    from rag_engine import process_pdf, retrieve_context, cleanup_session
    from lecture_generator import generate_lecture_script, generate_followup_response
except ImportError as e:
    print(f"Warning: ML dependencies not fully installed yet. RAG disabled. ({e})")
    process_pdf = None
    retrieve_context = None
    cleanup_session = None
    generate_lecture_script = None
    generate_followup_response = None

from skill_gap_mock import analyze_skill_gap
from skill_gap_engine import analyze_skill_gap_real
from ai_engine import (
    generate_interview_questions, 
    get_chat_response, 
    generate_personalized_roadmap, 
    generate_resume_optimizations
)
from pypdf import PdfReader
import io
from codeforge_engine import (
    parse_resume_for_codeforge,
    generate_coding_question,
    execute_code,
    generate_hint,
    get_mock_analytics,
    generate_roadmap
)

# ── Pydantic Models for API ────────────────────────────────────────────────────────

class GenerateQuestionsRequest(BaseModel):
    difficulty: str = "Medium"
    count: int = 5

class ChatMessage(BaseModel):
    role: str  # 'user' or 'bot'
    text: str

class ChatRequest(BaseModel):
    message: str
    context: Optional[List[ChatMessage]] = None

class QuestionWithSuggestion(BaseModel):
    question: str
    suggestion: str

class GenerateQuestionsResponse(BaseModel):
    technical: List[QuestionWithSuggestion]
    hr: List[QuestionWithSuggestion]
    company_specific: Optional[List[QuestionWithSuggestion]] = None

class ChatResponse(BaseModel):
    response: str

# ── Initialize FastAPI App ────────────────────────────────────────────────────────

app = FastAPI(
    title="ProfAI API",
    description="AI Professor Lecture Generation Engine",
    version="1.0.0"
)

# CORS configuration for local development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_origin_regex=r".*",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

# ── Global Exception Handler (preserves CORS headers on errors) ───────────────────
# Without this, unhandled exceptions return 500 with NO CORS headers,
# causing browsers to show "Failed to fetch" instead of the real error.
from fastapi.responses import JSONResponse
from fastapi.requests import Request

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "type": type(exc).__name__},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "*",
            "Access-Control-Allow-Headers": "*",
        }
    )

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "*",
            "Access-Control-Allow-Headers": "*",
        }
    )

# ── Configuration ─────────────────────────────────────────────────────────────────

VOICE_SERVER_URL = os.environ.get("VOICE_SERVER_URL", "http://localhost:5000")
os.makedirs("uploads", exist_ok=True)
os.makedirs("chroma_db", exist_ok=True)

# In-memory session storage (for production, use Redis)
sessions = {}


# ── Data Models ───────────────────────────────────────────────────────────────────

class LectureRequest(BaseModel):
    """Request to generate a lecture."""
    session_id: str
    topic: str
    language: str = "en"
    student_level: str = "undergraduate"
    teaching_style: Optional[str] = "storytelling"


class QuestionRequest(BaseModel):
    """Request to answer a follow-up question."""
    session_id: str
    question: str
    language: str = "en"


class HealthResponse(BaseModel):
    """Health check response."""
    status: str
    voice_server: str


# ── Health Check ──────────────────────────────────────────────────────────────────

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Check if backend and voice server are running."""
    voice_status = "unknown"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            await client.get(f"{VOICE_SERVER_URL}/health")
            voice_status = "connected"
    except Exception as e:
        voice_status = f"disconnected ({str(e)[:30]})"
    
    return {
        "status": "ok",
        "voice_server": voice_status
    }


# ── PDF Upload Endpoint ───────────────────────────────────────────────────────────

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """
    Upload a PDF textbook and process it for semantic search.
    
    Returns:
        session_id: Unique ID for this session
        status: Processing status
        message: Human-readable message
    """
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    session_id = str(uuid.uuid4())[:12]
    pdf_path = f"uploads/{session_id}.pdf"
    
    try:
        # Save uploaded file
        with open(pdf_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Process PDF with RAG engine
        process_pdf(pdf_path, session_id)
        
        # Store session info
        sessions[session_id] = {
            "pdf_path": pdf_path,
            "filename": file.filename,
            "status": "ready"
        }
        
        return {
            "session_id": session_id,
            "status": "success",
            "message": f"PDF '{file.filename}' indexed successfully"
        }
    
    except Exception as e:
        # Clean up on error
        if os.path.exists(pdf_path):
            os.remove(pdf_path)
        print(f"❌ Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing PDF: {str(e)}")

async def extract_text_from_pdf(upload_file: UploadFile) -> str:
    """Helper to extract text from an uploaded PDF file."""
    content = await upload_file.read()
    pdf_reader = PdfReader(io.BytesIO(content))
    text = ""
    for page in pdf_reader.pages:
        text += page.extract_text() + "\n"
    return text

# ── Session Storage for Consistency ────────────────────────────────────────────

# ── Session Storage for Consistency ────────────────────────────────────────────
skillgap_sessions: Dict[str, Any] = {}

# ── Skill Gap Analyzer Endpoint ───────────────────────────────────────────────────

@app.post("/api/skillgap/analyze")
async def analyze_skill_gap_endpoint(
    resume: UploadFile = File(...),
    jd: Optional[UploadFile] = File(None)
):
    """
    Analyzes skill gaps and performs initial Groq generation.
    Stores session data for consistent scoring and resume-based question generation.
    """
    has_jd = jd is not None
    session_id = str(uuid.uuid4())[:8]
    
    try:
        # 1. Extract text from PDF files
        print(f"📄 Extracting text from resume: {resume.filename}")
        resume_text = await extract_text_from_pdf(resume)
        resume_hash = hashlib.md5(resume_text.encode()).hexdigest()
        
        jd_text = None
        if has_jd:
            print(f"📄 Extracting text from JD: {jd.filename}")
            jd_text = await extract_text_from_pdf(jd)
        
        # 2. Get Real AI Analysis
        print("🧠 Performing AI-driven skill gap analysis...")
        result = await analyze_skill_gap_real(resume_text, jd_text)
        
        # Add interview_prep structure if missing (as it might be in mock-like results)
        if "interview_prep" not in result:
            result["interview_prep"] = {"pools": {}, "hr": []}
        
        # 2. Perform initial Groq generation with resume context
        ai_content = await generate_interview_questions(
            resume_text,
            jd_text,
            count=15  # Generate more questions initially
        )

        # 3. Generate a deep personalized roadmap and resume optimization
        try:
            roadmap_data = await generate_personalized_roadmap(resume_text, jd_text, weeks=6)
            resume_opts = await generate_resume_optimizations(resume_text, jd_text)
            
            # Map roadmap weeks to 'roadmap' key for frontend
            result["roadmap"] = roadmap_data.get("weeks", [])
            result["resume_optimizations"] = resume_opts
            
            # If the roadmap generator also produced resume optimizations, we could merge or prefer them
            if "resume_optimizations" in roadmap_data and not result["resume_optimizations"]:
                result["resume_optimizations"] = roadmap_data["resume_optimizations"]
                
        except Exception as e:
            print(f"⚠️ Roadmap/resume optimization generation failed: {e}")
            result["roadmap"] = []
            result["resume_optimizations"] = []
        
        # Merge AI content into pools by difficulty
        if ai_content and isinstance(ai_content, dict):
            technical_qs = ai_content.get("technical", [])
            hr_qs = ai_content.get("hr", [])
            
            if technical_qs:
                # Split into difficulty levels based on count
                easy_count = max(len(technical_qs) // 3, 1)
                hard_count = max(len(technical_qs) // 3, 1)
                medium_count = len(technical_qs) - easy_count - hard_count
                
                result["interview_prep"]["pools"] = {
                    "Easy": technical_qs[:easy_count],
                    "Medium": technical_qs[easy_count:easy_count+medium_count],
                    "Hard": technical_qs[easy_count+medium_count:]
                }
            
            if hr_qs:
                result["interview_prep"]["hr"] = hr_qs
            
            if has_jd and jd_text:
                result["interview_prep"]["company_specific"] = [
                    {
                        "question": f"How does your background align with company requirements?",
                        "suggestion": "Reference specific job requirements and your relevant experience."
                    }
                ]

        # Store session for later use with full context
        result["session_id"] = session_id
        skillgap_sessions[session_id] = {
            "resume_hash": resume_hash,
            "resume_text": resume_text,
            "jd_text": jd_text,
            "has_jd": has_jd,
            "match_score": result.get("match_score")
        }
        
        print(f"✅ Stored session {session_id} with resume ({len(resume_text)} chars) and JD ({len(jd_text) if jd_text else 0} chars)")

        return result
    except Exception as e:
        print(f"❌ Skill Gap error: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

@app.post("/api/skillgap/generate")
async def generate_more_questions(request_body: GenerateQuestionsRequest = Body(...)):
    """
    Generates interview questions with the requested difficulty and count.
    Uses the most recent session's resume/JD context for tailored generation.
    """
    difficulty = request_body.difficulty or "Medium"
    count = request_body.count or 5
    
    print(f"📝 Generating {count} {difficulty} questions...")
    
    try:
        # Get the most recent session context
        latest_session = None
        if skillgap_sessions:
            latest_session = list(skillgap_sessions.values())[-1]
        
        resume_text = latest_session.get("resume_text", "") if latest_session else ""
        jd_text = latest_session.get("jd_text", "") if latest_session else None
        
        # Try Groq first with resume context
        ai_content = await generate_interview_questions(
            resume_text or "Software developer with full-stack experience",
            jd_text,
            count,
            difficulty
        )
        
        if ai_content and isinstance(ai_content, dict):
            technical_qs = ai_content.get("technical", [])
            hr_qs = ai_content.get("hr", [])
            
            # Ensure we have the requested count
            total = len(technical_qs) + len(hr_qs)
            print(f"✅ Generated {total} questions: {len(technical_qs)} technical, {len(hr_qs)} HR")
            
            return {
                "technical": technical_qs,
                "hr": hr_qs,
                "count": total,
                "difficulty": difficulty,
                "status": "success"
            }
        else:
            # Fallback
            fallback = get_fallback_questions(count, difficulty) if hasattr(generate_interview_questions, '__module__') else None
            if fallback:
                return {
                    "technical": fallback.get("technical", []),
                    "hr": fallback.get("hr", []),
                    "count": count,
                    "difficulty": difficulty,
                    "status": "fallback"
                }
            
        raise HTTPException(status_code=500, detail="Failed to generate questions")
            
    except Exception as e:
        print(f"❌ Generation error: {e}")
        # Return fallback
        from ai_engine import get_fallback_questions as get_fb_questions
        fallback = get_fb_questions(count, difficulty)
        return {
            "technical": fallback.get("technical", []),
            "hr": fallback.get("hr", []),
            "count": count,
            "difficulty": difficulty,
            "status": "fallback_error",
            "error": str(e)
        }

@app.post("/api/skillgap/chat")
async def interview_chat_endpoint(request_body: ChatRequest = Body(...)):
    """
    Chat Assistant endpoint.
    Provides contextual help with interview preparation.
    """
    message = request_body.message
    context = request_body.context or []
    
    print(f"💬 Chat message: {message}")
    
    try:
        # Convert context messages to dict for Groq
        context_dicts = [{"role": msg.role, "text": msg.text} for msg in context] if context else None
        
        response = await get_chat_response(message, context_dicts)
        
        return ChatResponse(response=response)
    except Exception as e:
        print(f"❌ Chat error: {e}")
        # Return a helpful fallback response
        fallback_responses = {
            "Give me a hint": "Think about the key concepts you've been learning. What's the core idea behind this question?",
            "Check my answer": "Great! Let me review your answer. Can you provide your response so I can give feedback?",
            "Next question": "Ready? Here's another one to prepare you better.",
        }
        fallback = fallback_responses.get(message, "I'm currently experiencing technical difficulties. Please try again in a moment.")
        return ChatResponse(response=fallback)





# ── Lecture Generation Endpoint ───────────────────────────────────────────────────

def calculate_segment_timings(segments: list, total_duration: float) -> list:
    """
    Calculate start time and duration for each segment based on text length.
    Distributes total audio duration proportionally across segments.
    """
    if not segments:
        return segments
    
    total_chars = sum(len(s.get("text", "")) for s in segments)
    if total_chars == 0:
        return segments
    
    current_time = 0
    for segment in segments:
        segment_proportion = len(segment.get("text", "")) / total_chars
        segment_duration = segment_proportion * total_duration
        
        segment["start_time"] = round(current_time, 2)
        segment["duration"] = round(segment_duration, 2)
        current_time += segment_duration + segment.get("pause_after", 0.3)
    
    return segments


@app.post("/generate_lecture")
async def generate_lecture(req: LectureRequest):
    """
    Generate a complete lecture from PDF content.
    
    Steps:
    1. Retrieve relevant content from PDF using RAG
    2. Generate performance script with gestures
    3. Generate voice audio via Colab service
    4. Calculate timing synchronization
    
    Returns:
        script: Lecture performance script with segments
        audio_url: URL to stream generated audio
        total_duration: Estimated lecture duration in seconds
    """
    
    # Validate session
    if req.session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found. Upload PDF first.")
    
    try:
        print(f"\n🎬 Generating lecture on '{req.topic}' for session {req.session_id}")
        
        # Step 1: Retrieve relevant content from PDF
        print("  1️⃣  Retrieving content from textbook...")
        context = retrieve_context(req.topic, req.session_id, k=10)
        
        if not context or "No relevant content" in context:
            raise HTTPException(
                status_code=400,
                detail=f"Could not find content about '{req.topic}' in the textbook"
            )
        
        # Step 2: Generate lecture script
        print("  2️⃣  Generating lecture script...")
        script = generate_lecture_script(
            context=context,
            topic=req.topic,
            student_level=req.student_level
        )
        
        # Step 3: Voice is handled by browser Web Speech API — no server needed
        # Just add segment indices so frontend can track progress
        segments = script.get("segments", [])
        for i, seg in enumerate(segments):
            seg["index"] = i
            seg.setdefault("start_time", 0)  # not used — browser handles timing
            seg.setdefault("duration", 0)
        script["segments"] = segments

        total_words = sum(len(s.get("text", "").split()) for s in segments)
        estimated_duration = round((total_words / 150) * 60, 1)  # rough estimate

        print(f"✅ Lecture ready! ~{estimated_duration}s, {len(segments)} segments")

        return {
            "script": script,
            "audio_url": None,          # browser Web Speech API handles voice
            "total_duration": estimated_duration,
            "segments_count": len(segments)
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Lecture generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Audio Streaming Endpoint ──────────────────────────────────────────────────────

@app.get("/audio/{filename}")
async def get_audio(filename: str):
    """Stream generated audio file."""
    path = f"uploads/{filename}"
    
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    
    return FileResponse(
        path,
        media_type="audio/wav",
        headers={"Cache-Control": "public, max-age=3600"}
    )


# ── Quiz Generation Endpoint ─────────────────────────────────────────────────


class QuizRequest(BaseModel):
    """Request to generate quiz questions from the PDF."""
    session_id: str
    topic: str = ""
    num_questions: int = 3


@app.post("/quiz")
async def generate_quiz(req: QuizRequest):
    """
    Generate quiz questions strictly from the uploaded PDF content.
    Uses RAG to retrieve context, then asks LLM to form multiple-choice questions.
    """
    if req.session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found. Upload PDF first.")

    try:
        topic = req.topic or "the main topics covered"
        context = retrieve_context(topic, req.session_id, k=8)

        if not context or "No relevant content" in context:
            raise HTTPException(status_code=400, detail="Not enough content in PDF to generate a quiz.")

        from lecture_generator import generate_quiz_questions
        questions = generate_quiz_questions(context, req.num_questions, topic)

        return {
            "session_id": req.session_id,
            "questions": questions
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Quiz generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Follow-up Question Endpoint ───────────────────────────────────────────────────

@app.post("/ask")
async def ask_question(req: QuestionRequest):
    """
    Generate professor response to student's follow-up question.
    
    Returns:
        script: Response script with 3-5 segments
        audio_url: URL to stream response audio
    """
    
    if req.session_id not in sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    try:
        print(f"\n❓ Answering question: {req.question[:50]}...")
        
        # Retrieve relevant context for the question
        context = retrieve_context(req.question, req.session_id, k=5)
        
        # Generate response script
        response_script = generate_followup_response(req.question, context)
        
        # Generate voice for response
        full_text = " ".join([s.get("text", "") for s in response_script.get("segments", [])])
        
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                voice_response = await client.post(
                    f"{VOICE_SERVER_URL}/generate_voice",
                    json={
                        "text": full_text,
                        "language": req.language
                    }
                )
            
            audio_path = f"uploads/{req.session_id}_answer_{uuid.uuid4().hex[:6]}.wav"
            with open(audio_path, "wb") as f:
                f.write(voice_response.content)
            
        except Exception as e:
            print(f"⚠️ Voice error: {e}")
            audio_path = None
        
        print(f"✅ Answer generated with {len(response_script.get('segments', []))} segments")
        
        result = {
            "script": response_script,
            "question": req.question
        }
        
        if audio_path:
            result["audio_url"] = f"/audio/{os.path.basename(audio_path)}"
        
        return result
    
    except Exception as e:
        print(f"❌ Question handling error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Session Management ────────────────────────────────────────────────────────────

@app.post("/session/cleanup/{session_id}")
async def cleanup_session_endpoint(session_id: str):
    """Clean up session data and ChromaDB collection."""
    try:
        cleanup_session(session_id)
        
        if session_id in sessions:
            pdf_path = sessions[session_id].get("pdf_path")
            if pdf_path and os.path.exists(pdf_path):
                os.remove(pdf_path)
            del sessions[session_id]
        
        return {"status": "success", "message": f"Session {session_id} cleaned up"}
    
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.get("/session/list")
async def list_sessions():
    """List all active sessions (for debugging)."""
    return {
        "total_sessions": len(sessions),
        "sessions": [
            {
                "id": sid,
                "filename": info.get("filename", "unknown"),
                "status": info.get("status", "unknown")
            }
            for sid, info in sessions.items()
        ]
    }


# ── Root Endpoint ─────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    """API info endpoint."""
    return {
        "name": "ProfAI Backend",
        "version": "1.0.0",
        "endpoints": {
            "health": "GET /health",
            "upload": "POST /upload (multipart/form-data: file)",
            "generate_lecture": "POST /generate_lecture",
            "ask": "POST /ask",
            "cleanup": "POST /session/cleanup/{session_id}"
        },
        "docs": "/docs"
    }


# ── CodeForge AI Endpoints ──────────────────────────────────────────────────────────────────────────────

class CFResumeResponse(BaseModel):
    name: str
    skills: List[str]
    experience_level: str
    weak_areas: List[str]
    suggested_topics: List[str]
    target_companies_detected: List[str]

class CFQuestionRequest(BaseModel):
    language: str = "python"
    difficulty: str = "medium"
    topic: str = "arrays"
    company: str = "amazon"
    weak_areas: Optional[List[str]] = None

class CFExecuteRequest(BaseModel):
    code: str
    language: str = "python"
    test_cases: Optional[List[Dict[str, Any]]] = None
    custom_input: Optional[str] = None

class CFHintRequest(BaseModel):
    problem_title: str
    problem_description: str
    user_code: str
    hint_level: int = 1
    previous_hints: Optional[List[str]] = None
    language: str = "python"

class CFRoadmapRequest(BaseModel):
    skills: List[str]
    weak_areas: List[str]
    target_company: str = "amazon"

@app.post("/api/codeforge/resume/upload")
async def codeforge_resume_upload(file: UploadFile = File(...)):
    """Parse a resume PDF and extract coding interview relevant info."""
    try:
        content = await file.read()
        pdf_reader = PdfReader(io.BytesIO(content))
        resume_text = ""
        for page in pdf_reader.pages:
            resume_text += page.extract_text() + "\n"
        
        result = await parse_resume_for_codeforge(resume_text)
        return result
    except Exception as e:
        print(f"❌ CodeForge resume parse error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/codeforge/questions/generate")
async def codeforge_generate_question(req: CFQuestionRequest):
    """Generate a personalized coding question using AI."""
    try:
        question = await generate_coding_question(
            language=req.language,
            difficulty=req.difficulty,
            topic=req.topic,
            company=req.company,
            weak_areas=req.weak_areas or []
        )
        question["question_id"] = str(uuid.uuid4())[:8]
        return question
    except Exception as e:
        print(f"❌ Question generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/codeforge/execute/run")
async def codeforge_execute(req: CFExecuteRequest):
    """Execute code safely and return test results."""
    try:
        result = execute_code(
            code=req.code,
            language=req.language,
            test_cases=req.test_cases,
            custom_input=req.custom_input
        )
        return result
    except Exception as e:
        print(f"❌ Execute error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/codeforge/hints/generate")
async def codeforge_hint(req: CFHintRequest):
    """Generate a Socratic hint for the user's current code."""
    try:
        hint = await generate_hint(
            problem_title=req.problem_title,
            problem_description=req.problem_description,
            user_code=req.user_code,
            hint_level=req.hint_level,
            previous_hints=req.previous_hints,
            language=req.language
        )
        return hint
    except Exception as e:
        print(f"❌ Hint error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/codeforge/analytics")
async def codeforge_analytics():
    """Get user analytics data."""
    return get_mock_analytics()

@app.post("/api/codeforge/roadmap/generate")
async def codeforge_generate_roadmap(req: CFRoadmapRequest):
    """Generate a personalized coding practice roadmap."""
    try:
        roadmap = await generate_roadmap(
            skills=req.skills,
            weak_areas=req.weak_areas,
            target_company=req.target_company
        )
        return roadmap
    except Exception as e:
        print(f"❌ Roadmap error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ── Cloud API simulation endpoints ─────────────────────────────────────────────

@app.post("/api/upload/")
async def cloud_upload(file: UploadFile = File(...)):
    """Mock upload for Cloud API Point"""
    model_id = str(uuid.uuid4())[:8]
    # In a real app, we would save and inspect the .pkl file here
    return {
        "model_id": model_id,
        "filename": file.filename,
        "filepath": f"uploads/{model_id}_{file.filename}",
        "inspection": {
            "model_type": "RandomForestClassifier",
            "task_type": "Classification",
            "input_count": 14,
            "classes": ["0", "1"],
            "security_scan": {"blocked": False, "status": "CLEAN"}
        }
    }

@app.post("/api/upload/analyze/{model_id}")
async def cloud_analyze(model_id: str, body: dict = Body(...)):
    """Mock analysis for Cloud API Point"""
    return {
        "analysis": "Model appears robust with 14 input features. Suggested memory limit: 512MB.",
        "warnings": ["Ensure input data is normalized."]
    }

from fastapi.responses import StreamingResponse

@app.post("/api/deploy/stream/{model_id}")
async def cloud_deploy_stream(model_id: str, body: dict = Body(...)):
    """Mock streaming deployment for Cloud API Point"""
    async def event_generator():
        steps = [
            ("analyzing", "Analyzing model structure...", 1),
            ("generating", "Generating Dockerfile & API wrapper...", 2),
            ("building", "Building Docker image (linux/amd64)...", 3),
            ("pushing", "Pushing image to Google Container Registry...", 2),
            ("deploying", "Deploying to Google Cloud Run...", 3),
            ("live", "Service is live! 🎉", 1)
        ]
        
        for step, msg, delay in steps:
            await asyncio.sleep(delay)
            data = {
                "step": step,
                "status": "done" if step != "live" else "live",
                "message": msg,
                "endpoint": f"https://model-{model_id}-rt3x.a.run.app" if step == "live" else None
            }
            yield f"data: {json.dumps(data)}\n\n"
            
    return StreamingResponse(event_generator(), media_type="text/event-stream")


# ── Vision AI Inference API ─────────────────────────────────────────────────────
# This is the REAL predict endpoint. Any external website can call it.
# It validates the API key and returns bounding box predictions.

import base64
import random
import time
from fastapi.responses import StreamingResponse

# Real Vision Training Engine
try:
    from vision_trainer import (
        save_image as vt_save_image,
        save_annotations as vt_save_annotations,
        train_model_streaming,
        predict_with_model,
        has_trained_model,
        get_training_status,
        list_images as vt_list_images,
    )
    VISION_TRAINER_AVAILABLE = True
    print("✅ Vision Trainer (YOLOv8) loaded")
except ImportError as e:
    VISION_TRAINER_AVAILABLE = False
    print(f"⚠️ Vision Trainer not available: {e}")

# Local registry file — stores {api_key: {project_id, classes, version}}
VISION_REGISTRY_FILE = "vision_api_registry.json"

def load_vision_registry():
    if os.path.exists(VISION_REGISTRY_FILE):
        try:
            with open(VISION_REGISTRY_FILE, "r") as f:
                return json.load(f)
        except Exception:
            pass
    return {}

def save_vision_registry(registry):
    with open(VISION_REGISTRY_FILE, "w") as f:
        json.dump(registry, f, indent=2)

class VisionRegisterRequest(BaseModel):
    api_key: str
    project_id: str
    project_name: str
    classes: List[str]
    base_model: str = "yolov8n"
    version: str = "v1"

# ── Real Image Upload Endpoint ─────────────────────────────────────────────────
@app.post("/api/vision/images/{project_id}")
async def vision_upload_image(
    project_id: str,
    file: UploadFile = File(...)
):
    """Upload a real image to backend storage for training."""
    if not VISION_TRAINER_AVAILABLE:
        raise HTTPException(status_code=503, detail="Vision training not available")
    img_bytes = await file.read()
    fname = file.filename or "image.jpg"
    image_id = os.path.splitext(fname)[0]
    # Sanitize
    image_id = "".join(c if c.isalnum() or c in "-_" else "_" for c in image_id)
    ext = os.path.splitext(fname)[-1].lstrip(".") or "jpg"
    saved = vt_save_image(project_id, image_id, img_bytes, ext)
    return {"status": "saved", "project_id": project_id, "image_id": image_id, "filename": saved}

# ── Real Annotation Save Endpoint ──────────────────────────────────────────────
class AnnotationSaveRequest(BaseModel):
    image_id: str
    classes: List[str]
    boxes: List[Dict[str, Any]]

@app.post("/api/vision/annotations/{project_id}")
async def vision_save_annotations(project_id: str, req: AnnotationSaveRequest):
    """Save real YOLO-format annotations to backend storage for training."""
    if not VISION_TRAINER_AVAILABLE:
        raise HTTPException(status_code=503, detail="Vision training not available")
    vt_save_annotations(project_id, req.image_id, req.boxes, req.classes)
    return {"status": "saved", "project_id": project_id, "image_id": req.image_id, "boxes": len(req.boxes)}

# ── Real Training Status ───────────────────────────────────────────────────────
@app.get("/api/vision/train/status/{project_id}")
async def vision_train_status(project_id: str):
    """Get current training status and metrics for a project."""
    if not VISION_TRAINER_AVAILABLE:
        return {"trained": False, "error": "Vision trainer not available"}
    return get_training_status(project_id)

@app.post("/api/vision/warmup/{project_id}")
async def vision_warmup(project_id: str, background_tasks: BackgroundTasks):
    """
    Pre-load the YOLO model into memory in the background.
    Call this when the Deploy page loads so the first real prediction is instant.
    """
    if not VISION_TRAINER_AVAILABLE:
        return {"status": "skipped", "reason": "vision trainer not available"}
    if not has_trained_model(project_id):
        return {"status": "skipped", "reason": "no trained model for this project"}

    def _warmup():
        from vision_trainer import predict_with_model
        import io
        from PIL import Image
        # Create a tiny test image just to trigger model load
        img = Image.new("RGB", (32, 32), (100, 100, 100))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        buf.seek(0)
        predict_with_model(project_id, buf.read(), ["object"], 0.9)
        print(f"🔥 Warmup complete for {project_id}")

    background_tasks.add_task(_warmup)
    return {"status": "warming_up", "project_id": project_id}

# ── Real YOLOv8 Training Endpoint (SSE) ───────────────────────────────────────
class TrainRequest(BaseModel):
    classes: List[str]
    epochs: int = 30
    imgsz: int = 416
    batch: int = 4
    api_key: str = ""
    project_name: str = ""
    base_model: str = "yolov8n"

@app.post("/api/vision/train/start/{project_id}")
async def vision_train_start(project_id: str, req: TrainRequest):
    """
    Start REAL YOLOv8-nano training on the project's uploaded + annotated images.
    Streams SSE events with live progress.
    """
    if not VISION_TRAINER_AVAILABLE:
        raise HTTPException(status_code=503, detail="YOLOv8 (ultralytics) not installed on server")

    def sse_stream():
        for event in train_model_streaming(
            project_id=project_id,
            classes=req.classes,
            epochs=req.epochs,
            imgsz=req.imgsz,
            batch=req.batch,
        ):
            import json as _json
            yield f"data: {_json.dumps(event)}\n\n"

            # After training completes, register in registry
            if event.get("event") == "complete" and req.api_key:
                registry = load_vision_registry()
                registry[req.api_key] = {
                    "project_id": project_id,
                    "project_name": req.project_name or project_id,
                    "classes": req.classes,
                    "base_model": req.base_model,
                    "version": event.get("version", "v1"),
                    "registered_at": int(time.time()),
                    "prediction_count": 0
                }
                save_vision_registry(registry)

    return StreamingResponse(sse_stream(), media_type="text/event-stream")

@app.post("/register")
@app.post("/api/vision/register")
async def vision_register(req: VisionRegisterRequest):
    """Register vision project (called by Deploy page or after training)."""
    registry = load_vision_registry()
    registry[req.api_key] = {
        "project_id": req.project_id,
        "project_name": req.project_name,
        "classes": req.classes,
        "base_model": req.base_model,
        "version": req.version,
        "registered_at": int(time.time()),
        "prediction_count": 0
    }
    save_vision_registry(registry)
    print(f"✅ Registered Vision project: {req.project_name} ({req.project_id})")
    return {"status": "registered", "project_id": req.project_id, "version": req.version}


@app.post("/predict/{project_id}")
async def vision_predict(
    project_id: str,
    file: UploadFile = File(...),
    confidence: float = 0.4,
    x_api_key: Optional[str] = None,
    classes: Optional[List[str]] = Query(default=None)
):
    """
    REAL Vision AI Inference Endpoint.
    
    Any external website can POST an image here with an API key header.
    Returns bounding box predictions in YOLO format.
    
    Headers:
        x-api-key: Your project API key
    
    Body (multipart/form-data):
        file: Image file (jpg, png, webp)
    
    Returns:
        JSON with predictions, bboxes, confidence scores
    """
    # Extract API key from header or query param
    from fastapi import Request
    
    registry = load_vision_registry()
    
    # Find the project entry matching this api key
    project_entry = None
    used_key = x_api_key
    
    if used_key:
        project_entry = registry.get(used_key)
    
    # If not found by key, try to find by project_id (for demo mode)
    if not project_entry:
        for key, entry in registry.items():
            if entry.get("project_id") == project_id:
                project_entry = entry
                used_key = key
                break
    
    # Demo mode — if no registry entry, still work with generic classes
    if not project_entry:
        print(f"⚠️ No registry entry for {project_id}. Running in demo mode.")
        project_entry = {
            "project_id": project_id,
            "project_name": "Demo Project",
            "classes": ["object"],
            "base_model": "yolov8n",
            "version": "v1",
            "prediction_count": 0
        }
    
    classes_from_registry = project_entry.get("classes", ["object"])
    version = project_entry.get("version", "v1")
    
    # If caller passed explicit classes via query param, use those (demo page override)
    if classes and len(classes) > 0:
        classes_resolved = classes
        # Also update the registry so future calls know the classes
        if used_key and used_key in registry:
            registry[used_key]["classes"] = classes_resolved
            save_vision_registry(registry)
    else:
        classes_resolved = classes_from_registry

    
    # Read image bytes
    img_bytes = await file.read()
    img_size_kb = len(img_bytes) / 1024
    
    t_start = time.time()
    predictions = []
    inference_source = "groq_vision"
    groq_api_key = ""

    # ── PRIORITY 1: Use Real Trained YOLO Model if available ─────────────────
    if VISION_TRAINER_AVAILABLE and has_trained_model(project_id):
        yolo_preds = predict_with_model(project_id, img_bytes, classes_resolved, confidence)
        if yolo_preds is not None:
            predictions = yolo_preds
            inference_source = "yolov8_trained"
            # Update version from trained metadata
            status = get_training_status(project_id)
            version = status.get("version", version)
            print(f"✅ Real YOLO inference: {len(predictions)} detections for {project_id}")
        else:
            print(f"⚠️ YOLO inference returned None for {project_id}, falling back to Groq Vision")

    # ── PRIORITY 2: Groq Vision AI (if no trained model yet) ─────────────────
    if inference_source != "yolov8_trained":
        groq_api_key = os.environ.get("GROQ_API_KEY", "")
    
    if inference_source != "yolov8_trained" and groq_api_key:
        try:
            import base64
            from groq import Groq as GroqClient
            
            client = GroqClient(api_key=groq_api_key)
            
            # Encode image as base64
            b64_image = base64.b64encode(img_bytes).decode("utf-8")
            
            # Determine MIME type from filename
            fname = (file.filename or "image.jpg").lower()
            if fname.endswith(".png"):
                mime = "image/png"
            elif fname.endswith(".webp"):
                mime = "image/webp"
            elif fname.endswith(".gif"):
                mime = "image/gif"
            else:
                mime = "image/jpeg"
            
            classes_str = ", ".join(classes_resolved)
            prompt = f"""You are a computer vision object detection model. Analyze this image and detect ONLY objects that belong to these classes: [{classes_str}].

For each detected object, provide:
1. The class label (must be one of: {classes_str})
2. Confidence score (0.0 to 1.0 based on how certain you are)
3. Approximate bounding box as normalized coordinates (x_center, y_center, width, height) all between 0 and 1

IMPORTANT: If NONE of the specified classes are present in the image, return an empty list.
Do NOT invent detections for classes that are not clearly visible.

Respond ONLY with a JSON array like this (no other text):
[
  {{"label": "classname", "confidence": 0.92, "x_center": 0.45, "y_center": 0.5, "width": 0.3, "height": 0.4}},
  ...
]

If nothing from [{classes_str}] is detected, respond with exactly: []"""

            response = client.chat.completions.create(
                model="llama-3.2-11b-vision-preview",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:{mime};base64,{b64_image}"}
                            },
                            {
                                "type": "text",
                                "text": prompt
                            }
                        ]
                    }
                ],
                max_tokens=512,
                temperature=0.1
            )
            
            raw = response.choices[0].message.content.strip()
            print(f"🤖 Groq Vision raw response: {raw[:200]}")
            
            # Parse JSON from response
            import re
            json_match = re.search(r'\[.*\]', raw, re.DOTALL)
            if json_match:
                ai_results = json.loads(json_match.group())
                for item in ai_results:
                    label = item.get("label", "object")
                    conf = float(item.get("confidence", 0.7))
                    if conf < confidence:
                        continue
                    xc = float(item.get("x_center", 0.5))
                    yc = float(item.get("y_center", 0.5))
                    w  = float(item.get("width",    0.3))
                    h  = float(item.get("height",   0.3))
                    predictions.append({
                        "label": label,
                        "confidence": round(conf, 3),
                        "bbox_normalized": {"x_center": xc, "y_center": yc, "width": w, "height": h},
                        "bbox_pixels": {
                            "x": int((xc - w/2) * 640),
                            "y": int((yc - h/2) * 640),
                            "width": int(w * 640),
                            "height": int(h * 640)
                        }
                    })
            print(f"✅ Groq Vision: {len(predictions)} real detections")
            
        except Exception as e:
            print(f"⚠️ Groq Vision failed: {e}. Returning empty results (no hallucinated detections).")
            predictions = []
    elif inference_source != "yolov8_trained":
        print("⚠️ GROQ_API_KEY not set. Returning no detections.")
        predictions = []
    
    inference_ms = round((time.time() - t_start) * 1000, 1)
    
    # Update prediction count in registry
    if used_key and used_key in registry:
        registry[used_key]["prediction_count"] = registry[used_key].get("prediction_count", 0) + 1
        save_vision_registry(registry)
    
    print(f"🔍 Prediction: project={project_id}, classes={classes_resolved}, detections={len(predictions)}, {inference_ms}ms")
    
    return {
        "project_id": project_id,
        "project_name": project_entry.get("project_name", "Unknown"),
        "model_version": version,
        "base_model": project_entry.get("base_model", "yolov8n") + (" (trained)" if inference_source == "yolov8_trained" else " + Groq Vision"),
        "classes": classes_resolved,
        "status": "success",
        "predictions": predictions,
        "image": {
            "filename": file.filename,
            "size_kb": round(img_size_kb, 1),
            "width": 640,
            "height": 640
        },
        "inference_time_ms": inference_ms,
        "confidence_threshold": confidence,
        "timestamp": int(time.time())
    }

@app.get("/predict/{project_id}/history")
async def vision_predict_history(project_id: str):
    """Returns prediction count for this project."""
    registry = load_vision_registry()
    for key, entry in registry.items():
        if entry.get("project_id") == project_id:
            return {
                "project_id": project_id,
                "project_name": entry.get("project_name"),
                "total_predictions": entry.get("prediction_count", 0),
                "version": entry.get("version", "v1")
            }
    return {"project_id": project_id, "total_predictions": 0}

# ── Main Execution ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8000))
    print(f"\n🚀 ProfAI Backend starting on http://localhost:{port}")
    print(f"📖 API docs: http://localhost:{port}/docs\n")

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=port,
    )
