"""
ProfAI Backend - Mock Version (Simplified for demo)
Includes core features without heavy ML dependencies
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
import os
import uuid
import json
from typing import Optional

app = FastAPI(
    title="ProfAI API",
    description="AI Professor Lecture Generation Engine (Mock)",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Create directories
os.makedirs("uploads", exist_ok=True)
os.makedirs("chroma_db", exist_ok=True)

# In-memory session storage
sessions = {}

# ── Data Models ───────────────────────────────────────────────────────────────────

class LectureRequest(BaseModel):
    session_id: str
    topic: str
    language: str = "en"
    teaching_style: str = "storytelling"

class QuestionRequest(BaseModel):
    session_id: str
    question: str
    language: str = "en"

# ── Mock Lecture Generator ─────────────────────────────────────────────────────────

def generate_mock_lecture(topic: str) -> dict:
    """Generate a mock lecture script for demo purposes"""
    return {
        "title": f"Lecture: {topic}",
        "hook": f"Did you know that {topic} is more fascinating than you think? Let's explore why!",
        "segments": [
            {
                "text": f"Welcome to our lesson on {topic}. I'm your AI professor, and today we're going to explore this amazing subject together.",
                "gesture": "presenting",
                "emotion": "excited",
                "pace": "normal",
                "pause_after": 0.5,
                "show_visual": None,
                "start_time": 0.0,
                "duration": 3.0
            },
            {
                "text": "Let me start with a question that might surprise you: What do you think is the most important aspect of this topic?",
                "gesture": "thinking",
                "emotion": "curious",
                "pace": "slow",
                "pause_after": 2.0,
                "show_visual": None,
                "start_time": 3.0,
                "duration": 3.5
            },
            {
                "text": f"The key insight is that {topic} connects to everything we see in the real world. Let me show you why.",
                "gesture": "explaining",
                "emotion": "neutral",
                "pace": "normal",
                "pause_after": 0.3,
                "show_visual": "Main concept diagram",
                "start_time": 6.5,
                "duration": 3.0
            },
            {
                "text": "Here's a fascinating analogy: imagine if you could see this concept in everyday life...",
                "gesture": "pointing",
                "emotion": "excited",
                "pace": "normal",
                "pause_after": 0.3,
                "show_visual": "Real-world example",
                "start_time": 9.5,
                "duration": 3.0
            },
            {
                "text": "This brings us to the most important principle. Pay close attention because this will blow your mind!",
                "gesture": "excited",
                "emotion": "excited",
                "pace": "fast",
                "pause_after": 1.0,
                "show_visual": None,
                "start_time": 12.5,
                "duration": 3.0
            },
            {
                "text": "The core principle is this: understanding the foundation helps us build everything else on top.",
                "gesture": "explaining",
                "emotion": "serious",
                "pace": "slow",
                "pause_after": 0.5,
                "show_visual": "Hierarchical structure",
                "start_time": 15.5,
                "duration": 3.5
            },
            {
                "text": "Now here's where it gets really interesting. There are several important applications we should discuss.",
                "gesture": "talking",
                "emotion": "neutral",
                "pace": "normal",
                "pause_after": 0.3,
                "show_visual": None,
                "start_time": 19.0,
                "duration": 3.0
            },
            {
                "text": "Application one: This helps us solve real-world problems in ways we never imagined before.",
                "gesture": "pointing",
                "emotion": "excited",
                "pace": "normal",
                "pause_after": 0.3,
                "show_visual": "Application 1",
                "start_time": 22.0,
                "duration": 3.0
            },
            {
                "text": "Application two: It revolutionizes how we approach this entire field of study.",
                "gesture": "presenting",
                "emotion": "neutral",
                "pace": "normal",
                "pause_after": 0.3,
                "show_visual": "Application 2",
                "start_time": 25.0,
                "duration": 3.0
            },
            {
                "text": "Let me now ask you to think about this: How would you apply this knowledge to your own life?",
                "gesture": "thinking",
                "emotion": "curious",
                "pace": "slow",
                "pause_after": 2.0,
                "show_visual": None,
                "start_time": 28.0,
                "duration": 3.5
            },
            {
                "text": "Before we wrap up, here's a memory trick to help you remember: Think of it as building blocks stacked one on top of another.",
                "gesture": "explaining",
                "emotion": "neutral",
                "pace": "normal",
                "pause_after": 0.3,
                "show_visual": "Memory trick visualization",
                "start_time": 31.5,
                "duration": 3.0
            },
            {
                "text": "That concludes our lecture on this fascinating topic! Great questions and participation. See you next time!",
                "gesture": "celebrate",
                "emotion": "excited",
                "pace": "normal",
                "pause_after": 0.5,
                "show_visual": None,
                "start_time": 34.5,
                "duration": 2.5
            }
        ],
        "quiz_question": f"Based on what we learned, how would you define the key principle of {topic}?",
        "memory_trick": "Building Blocks: Each concept builds upon the previous one, creating a strong foundation for understanding."
    }

def generate_mock_audio(text: str) -> bytes:
    """Generate mock audio (WAV file with silence for demo)"""
    # Create a simple WAV header for silence
    # This is a minimal WAV file that plays silent audio for ~40 seconds
    import struct
    
    sample_rate = 16000
    duration = 40  # 40 seconds of silence
    num_samples = sample_rate * duration
    
    # WAV header
    channels = 1
    bytes_per_sample = 2
    
    header = b'RIFF'
    chunk_size = 36 + num_samples * bytes_per_sample
    header += struct.pack('<I', chunk_size)
    header += b'WAVE'
    
    # fmt sub-chunk
    header += b'fmt '
    header += struct.pack('<I', 16)  # sub-chunk size
    header += struct.pack('<HHIIHH', 1, channels, sample_rate, 
                         sample_rate * channels * bytes_per_sample,
                         channels * bytes_per_sample, 16)
    
    # data sub-chunk
    header += b'data'
    header += struct.pack('<I', num_samples * bytes_per_sample)
    header += b'\x00' * (num_samples * bytes_per_sample)
    
    return header

# ── API Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "ProfAI Backend"}

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """Upload and index a PDF"""
    session_id = str(uuid.uuid4())[:8]
    
    try:
        pdf_path = f"uploads/{session_id}.pdf"
        
        with open(pdf_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        sessions[session_id] = {
            "pdf_path": pdf_path,
            "filename": file.filename,
            "uploaded_at": str(__import__('datetime').datetime.now())
        }
        
        return {
            "session_id": session_id,
            "status": "ready",
            "message": f"PDF '{file.filename}' uploaded and indexed successfully"
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/generate_lecture")
async def generate_lecture(req: LectureRequest):
    """Generate a lecture from the uploaded PDF"""
    try:
        if req.session_id not in sessions:
            raise HTTPException(status_code=404, detail="Session not found. Upload PDF first.")
        
        # Generate mock lecture script
        script = generate_mock_lecture(req.topic)
        
        # Generate mock audio
        full_text = " ".join([s["text"] for s in script["segments"]])
        audio_data = generate_mock_audio(full_text)
        
        # Save audio
        audio_filename = f"{req.session_id}_lecture.wav"
        audio_path = f"uploads/{audio_filename}"
        
        with open(audio_path, "wb") as f:
            f.write(audio_data)
        
        return {
            "script": script,
            "audio_url": f"/audio/{audio_filename}",
            "total_duration": 37.0,
            "status": "ready"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ask")
async def ask_question(req: QuestionRequest):
    """Handle student follow-up questions"""
    try:
        context_text = f"Regarding your question about {req.question}, here's what the professor would like to clarify:"
        
        response_script = {
            "title": "Follow-up Response",
            "segments": [
                {
                    "text": f"That's a great question! Let me clarify: {req.question}",
                    "gesture": "thinking",
                    "emotion": "interested",
                    "pace": "normal",
                    "pause_after": 0.5,
                    "show_visual": None,
                    "start_time": 0.0,
                    "duration": 2.5
                },
                {
                    "text": "The key point here is that this relates directly to what we learned earlier.",
                    "gesture": "explaining",
                    "emotion": "neutral",
                    "pace": "normal",
                    "pause_after": 0.3,
                    "show_visual": None,
                    "start_time": 2.5,
                    "duration": 2.5
                },
                {
                    "text": "So in summary, remember this connection and you'll have a much deeper understanding!",
                    "gesture": "celebrate",
                    "emotion": "positive",
                    "pace": "normal",
                    "pause_after": 0.5,
                    "show_visual": None,
                    "start_time": 5.0,
                    "duration": 2.0
                }
            ]
        }
        
        # Generate mock audio for response
        full_response_text = " ".join([s["text"] for s in response_script["segments"]])
        audio_data = generate_mock_audio(full_response_text)
        
        audio_filename = f"{req.session_id}_answer.wav"
        audio_path = f"uploads/{audio_filename}"
        
        with open(audio_path, "wb") as f:
            f.write(audio_data)
        
        return {
            "script": response_script,
            "audio_url": f"/audio/{audio_filename}",
            "total_duration": 7.0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/audio/{filename}")
async def get_audio(filename: str):
    """Serve audio files"""
    path = f"uploads/{filename}"
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Audio not found")
    return FileResponse(path, media_type="audio/wav")

@app.get("/")
async def root():
    """API info"""
    return {
        "service": "ProfAI Backend (Mock)",
        "version": "1.0.0",
        "endpoints": {
            "POST /upload": "Upload a PDF textbook",
            "POST /generate_lecture": "Generate a lecture from the PDF",
            "POST /ask": "Ask a follow-up question",
            "GET /audio/{filename}": "Retrieve generated audio",
            "GET /health": "Health check"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
