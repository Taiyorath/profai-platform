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
    generate_resume_optimizations,
    get_fallback_questions
)
from pypdf import PdfReader
import io
import re
import zipfile
import xml.etree.ElementTree as ET
try:
    import docx
except ImportError:
    docx = None
from codeforge_engine import (
    parse_resume_for_codeforge,
    generate_coding_question,
    execute_code,
    generate_hint,
    consultant_chat,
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
        pdf_data = process_pdf(pdf_path, session_id)
        
        full_text = pdf_data.get("full_text", "") if isinstance(pdf_data, dict) else ""
        pages_list = pdf_data.get("pages", []) if isinstance(pdf_data, dict) else []
        total_p = pdf_data.get("total_pages", len(pages_list)) if isinstance(pdf_data, dict) else 1

        # Fallback if full_text is empty
        if not full_text:
            full_text = extract_text_from_document_bytes(content, file.filename)

        # Store session info with complete document representation
        sessions[session_id] = {
            "pdf_path": pdf_path,
            "filename": file.filename,
            "status": "ready",
            "full_text": full_text,
            "pages": pages_list,
            "total_pages": total_p
        }
        
        return {
            "session_id": session_id,
            "status": "success",
            "total_pages": total_p,
            "message": f"PDF '{file.filename}' ({total_p} pages) stored and indexed successfully"
        }
    
    except Exception as e:
        # Clean up on error
        if os.path.exists(pdf_path):
            os.remove(pdf_path)
        print(f"❌ Upload error: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing PDF: {str(e)}")

def extract_text_from_document_bytes(content: bytes, filename: str = "") -> str:
    """
    Robust multi-format document parser supporting PDF, DOCX, DOC, and plain text.
    Handles corrupt headers, XML fallbacks, and encoded text seamlessly.
    """
    if not content:
        return ""

    filename_lower = (filename or "").lower()
    text = ""

    # Check 1: DOCX (Zip archive starting with PK\x03\x04 or .docx/.dotx extension)
    is_docx = filename_lower.endswith((".docx", ".dotx")) or content.startswith(b"PK\x03\x04")
    if is_docx:
        # Try python-docx first
        if docx is not None:
            try:
                doc = docx.Document(io.BytesIO(content))
                paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
                for table in doc.tables:
                    for row in table.rows:
                        for cell in row.cells:
                            ct = cell.text.strip()
                            if ct and ct not in paragraphs:
                                paragraphs.append(ct)
                text = "\n".join(paragraphs).strip()
                if text:
                    return text
            except Exception as e:
                print(f"⚠️ python-docx parsing failed, trying raw XML extraction: {e}")

        # Fallback for DOCX via direct ZIP & XML parsing
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as z:
                xml_names = [n for n in z.namelist() if n.endswith(".xml")]
                priority_names = [n for n in ["word/document.xml", "word/header1.xml", "word/footer1.xml"] if n in z.namelist()]
                if not priority_names:
                    priority_names = xml_names
                extracted_chunks = []
                for xn in priority_names:
                    xml_data = z.read(xn)
                    try:
                        tree = ET.fromstring(xml_data)
                        text_elements = [elem.text for elem in tree.iter() if elem.text and elem.tag.endswith("}t")]
                        if text_elements:
                            extracted_chunks.append(" ".join(text_elements))
                    except Exception:
                        pass
                if extracted_chunks:
                    text = "\n".join(extracted_chunks).strip()
                    if text:
                        return text
        except Exception as e:
            print(f"⚠️ ZIP XML extraction failed: {e}")

    # Check 2: PDF (starts with %PDF or has .pdf extension)
    is_pdf = filename_lower.endswith(".pdf") or (b"%PDF" in content[:1024])
    if is_pdf:
        try:
            pdf_reader = PdfReader(io.BytesIO(content))
            pages_text = []
            for page in pdf_reader.pages:
                page_content = page.extract_text()
                if page_content:
                    pages_text.append(page_content)
            text = "\n".join(pages_text).strip()
            if text:
                return text
        except Exception as e:
            print(f"⚠️ PdfReader failed: {e}")

    # Check 3: Plain text / UTF-8 / ASCII / RTF
    try:
        decoded = content.decode("utf-8")
        if decoded.strip():
            return decoded.strip()
    except UnicodeDecodeError:
        try:
            decoded = content.decode("latin-1")
            if decoded.strip():
                return decoded.strip()
        except Exception:
            pass

    # Check 4: Binary/Legacy DOC fallback - extract ASCII/UTF-8 strings
    try:
        raw_strings = re.findall(rb'[\x20-\x7E\r\n\t]{4,}', content)
        if raw_strings:
            text = "\n".join(s.decode("utf-8", errors="ignore") for s in raw_strings).strip()
            if text:
                return text
    except Exception as e:
        print(f"⚠️ Binary fallback extraction failed: {e}")

    return text

async def extract_text_from_pdf(upload_file: UploadFile) -> str:
    """Helper to extract text from an uploaded document (PDF, DOCX, DOC, TXT)."""
    content = await upload_file.read()
    return extract_text_from_document_bytes(content, upload_file.filename)

extract_text_from_document = extract_text_from_pdf

# ── Session Storage for Consistency ────────────────────────────────────────────
skillgap_sessions: Dict[str, Any] = {}

# ── Skill Gap Analyzer Endpoint ───────────────────────────────────────────────────

@app.post("/api/skillgap/analyze")
async def analyze_skill_gap_endpoint(
    resume: UploadFile = File(...),
    jd: Optional[UploadFile] = File(None)
):
    """
    Analyzes skill gaps and performs initial Groq/deep generation.
    Stores session data for consistent scoring and resume-based question generation.
    """
    has_jd = jd is not None
    session_id = str(uuid.uuid4())[:8]
    
    try:
        # 1. Extract text from uploaded documents (PDF, DOCX, DOC, TXT)
        print(f"📄 Extracting text from resume: {resume.filename}")
        resume_text = await extract_text_from_pdf(resume)
        if not resume_text or len(resume_text.strip()) < 10:
            resume_text = f"Candidate Resume ({resume.filename}): Software Engineer with Full-Stack and Backend development experience."
        
        resume_hash = hashlib.md5(resume_text.encode()).hexdigest()
        
        jd_text = None
        if has_jd:
            print(f"📄 Extracting text from JD: {jd.filename}")
            jd_text = await extract_text_from_pdf(jd)
            if not jd_text or len(jd_text.strip()) < 10:
                jd_text = f"Job Description ({jd.filename}): Full-Stack Software Engineer with Cloud and Distributed Systems experience."
        
        # 2. Get Deep AI Analysis
        print("🧠 Performing deep skill gap analysis...")
        result = await analyze_skill_gap_real(resume_text, jd_text, jd.filename if has_jd and jd else "")
        
        # Ensure interview_prep structure exists
        if "interview_prep" not in result or not isinstance(result["interview_prep"], dict):
            result["interview_prep"] = {"pools": {}, "hr": []}
        
        # 3. Perform question generation with candidate context
        try:
            ai_content = await generate_interview_questions(
                resume_text,
                jd_text,
                count=15
            )
            if ai_content and isinstance(ai_content, dict):
                technical_qs = ai_content.get("technical", [])
                hr_qs = ai_content.get("hr", [])
                
                if technical_qs:
                    easy_count = max(len(technical_qs) // 3, 1)
                    hard_count = max(len(technical_qs) // 3, 1)
                    medium_count = max(len(technical_qs) - easy_count - hard_count, 1)
                    
                    result["interview_prep"]["pools"] = {
                        "Easy": technical_qs[:easy_count],
                        "Medium": technical_qs[easy_count:easy_count+medium_count],
                        "Hard": technical_qs[easy_count+medium_count:]
                    }
                
                if hr_qs:
                    result["interview_prep"]["hr"] = hr_qs
        except Exception as e:
            print(f"⚠️ Question generation fallback used: {e}")

        # 4. Generate personalized roadmap and resume optimizations
        try:
            roadmap_data = await generate_personalized_roadmap(resume_text, jd_text, weeks=6)
            resume_opts = await generate_resume_optimizations(resume_text, jd_text)
            
            if roadmap_data.get("weeks"):
                result["roadmap"] = roadmap_data.get("weeks", [])
            result["resume_optimizations"] = resume_opts
        except Exception as e:
            print(f"⚠️ Roadmap/resume optimization subtask failed: {e}")

        # 5. Guarantee complete data structure for frontend ResultsDashboard
        if not result.get("roadmap") or not isinstance(result["roadmap"], list):
            from skill_gap_engine import get_heuristic_analysis
            h_data = get_heuristic_analysis(resume_text, jd_text)
            result["roadmap"] = h_data.get("roadmap", [])

        # Ensure all weeks have valid tasks lists
        for wk in result.get("roadmap", []):
            if "tasks" not in wk or not isinstance(wk["tasks"], list) or not wk["tasks"]:
                wk["tasks"] = [
                    f"Master core architecture and design patterns for {wk.get('focus', 'core skills')}.",
                    f"Implement hands-on production code exercise for {wk.get('focus', 'core skills')}.",
                    "Conduct peer code review and document performance benchmarks."
                ]

        # Guarantee resume_suggestions is a list of strings
        if not result.get("resume_suggestions") or not isinstance(result["resume_suggestions"], list):
            result["resume_suggestions"] = [
                f"Quantify project impact with metrics: 'Accomplished [X], as measured by [Y], by doing [Z]'.",
                f"Highlight hands-on production experience with {result.get('skill_gaps', ['Distributed Systems'])[0] if result.get('skill_gaps') else 'System Design'}.",
                "Add an ATS-friendly 'Core Competencies' section with targeted technology keywords.",
                "Detail cloud infrastructure and CI/CD deployment workflows in your recent project bullets."
            ]

        # Ensure company_intel has all fields for CompanyIntelligenceCard
        if not result.get("company_intel") or not isinstance(result["company_intel"], dict):
            from skill_gap_engine import extract_company_and_role
            result["company_intel"] = extract_company_and_role(jd_text)
        else:
            default_intel = {
                "company_name": "Target Tech Enterprise",
                "role": "Full Stack Software Engineer",
                "hiring_difficulty": "High",
                "tech_focus": "Distributed Systems, Cloud Platforms & Modern Frameworks",
                "hiring_priority": "System Architecture & Scalable Microservices",
                "experience_expected": "3+ Years Production Experience",
                "culture_signal": "Autonomous execution, technical rigor, and cross-functional leadership"
            }
            for k, v in default_intel.items():
                if k not in result["company_intel"] or not result["company_intel"][k]:
                    result["company_intel"][k] = v

        if has_jd and jd_text:
            result["interview_prep"]["company_specific"] = [
                {
                    "question": f"Why do you want to join {result['company_intel']['company_name']}, and how does your background align with our team's mission?",
                    "suggestion": "Reference specific job requirements, company products, and your relevant engineering achievements."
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
        # Even on outermost error, return graceful heuristic fallback instead of 500!
        try:
            from skill_gap_engine import get_heuristic_analysis
            fallback_res = get_heuristic_analysis(resume_text if 'resume_text' in locals() else "", jd_text if 'jd_text' in locals() else None)
            fallback_res["session_id"] = session_id
            return fallback_res
        except Exception:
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
        
        session_info = sessions.get(req.session_id, {})
        full_text = session_info.get("full_text", "")
        pages = session_info.get("pages", [])

        # Step 2: Generate lecture script with full document structure
        print("  2️⃣  Generating hierarchical lecture script...")
        script = generate_lecture_script(
            context=context,
            topic=req.topic,
            student_level=req.student_level,
            full_text=full_text,
            pages=pages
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
        
        session_info = sessions.get(req.session_id, {})
        full_text = session_info.get("full_text", "")
        pages = session_info.get("pages", [])

        # If full_text is missing (e.g. server restart), reload from disk
        if not full_text:
            pdf_path = session_info.get("pdf_path") or f"uploads/{req.session_id}.pdf"
            if os.path.exists(pdf_path):
                try:
                    with open(pdf_path, "rb") as f:
                        content_bytes = f.read()
                    full_text = extract_text_from_document_bytes(content_bytes, pdf_path)
                except Exception as ex:
                    print(f"⚠️ Could not reload PDF: {ex}")

        # Retrieve relevant context for the question
        context = retrieve_context(req.question, req.session_id, k=8)
        
        # Generate response script with accurate stored document evidence
        response_script = generate_followup_response(
            question=req.question,
            context=context,
            full_text=full_text,
            pages=pages
        )
        
        # Prepare response
        full_text_spoken = " ".join([s.get("text", "") for s in response_script.get("segments", [])])
        
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                voice_response = await client.post(
                    f"{VOICE_SERVER_URL}/generate_voice",
                    json={
                        "text": full_text_spoken,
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
    exclude_title: Optional[str] = None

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

class CFConsultantRequest(BaseModel):
    problem_title: str
    problem_description: str
    user_code: str
    user_message: str
    chat_history: Optional[List[Dict[str, str]]] = None
    language: str = "python"
    test_results: Optional[Dict[str, Any]] = None
    examples: Optional[List[Dict[str, Any]]] = None
    constraints: Optional[List[str]] = None

class CFRoadmapRequest(BaseModel):
    skills: List[str]
    weak_areas: List[str]
    target_company: str = "amazon"

@app.post("/api/codeforge/resume/upload")
async def codeforge_resume_upload(file: UploadFile = File(...)):
    """Parse a resume (PDF, DOCX, DOC, TXT) and extract coding interview relevant info."""
    try:
        content = await file.read()
        resume_text = extract_text_from_document_bytes(content, file.filename)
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
            weak_areas=req.weak_areas or [],
            exclude_title=req.exclude_title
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

@app.post("/api/codeforge/consultant/chat")
async def codeforge_consultant(req: CFConsultantRequest):
    """Screen-aware interactive Consultant focused strictly on current problem."""
    try:
        result = await consultant_chat(
            problem_title=req.problem_title,
            problem_description=req.problem_description,
            user_code=req.user_code,
            user_message=req.user_message,
            chat_history=req.chat_history,
            language=req.language,
            test_results=req.test_results,
            examples=req.examples,
            constraints=req.constraints
        )
        return result
    except Exception as e:
        print(f"❌ Consultant error: {e}")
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
