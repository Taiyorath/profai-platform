# ProfAI

A 3D animated AI professor that reads any textbook and improvises a real lecture with gestures, voice, and lip sync.

**Zero to demo in 24 hours. Built for hackathons.**

---

## 🚀 Quick Start

```bash
# 1. Setup everything
./setup.sh

# 2. Get API keys
# - OpenAI: https://platform.openai.com/api-keys
# - Google Gemini: https://ai.google.dev/

# 3. Edit .env with your keys
nano .env

# 4. Start the Colab notebook for voice generation
# (See instructions below)

# 5. Start all services
./run.sh

# 6. Open browser
open http://localhost:5173
```

---

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+
- An LLM API key (OpenAI OR Google Gemini)
- Google Colab account (free)

---

## 🔧 Project Structure

```
profai/
├── frontend/          # React + Three.js UI
│   ├── src/
│   │   ├── components/
│   │   │   ├── ProfessorScene.jsx
│   │   │   ├── LecturePlayer.jsx
│   │   │   └── SlidePanel.jsx
│   │   └── App.jsx
│   └── package.json
│
├── backend/           # Python FastAPI
│   ├── main.py
│   ├── rag_engine.py
│   ├── lecture_generator.py
│   └── requirements.txt
│
├── colab/             # Google Colab notebook
│   └── voice_server.ipynb
│
├── setup.sh           # Initial setup
├── run.sh             # Start everything
└── .env.example       # Configuration template
```

---

## 🎓 How It Works

### 1. **PDF Upload** (Frontend)
- Student uploads any textbook PDF
- RAG engine indexes it for semantic search

### 2. **Lecture Generation** (Backend)
- LLM receives topic + textbook content
- Generates performance script with:
  - Gesture tags (idle, talking, explaining, etc.)
  - Emotion tags (excited, curious, serious, etc.)
  - Pacing (slow, normal, fast)
  - Visuals to display
  - Memory tricks and quiz questions

### 3. **Voice Generation** (Colab)
- Full lecture script converted to speech
- Uses XTTS-v2 for high-quality voice synthesis
- Returns WAV file with timing

### 4. **Synchronization** (Frontend)
- 3D professor performs lecture
- Gestures sync with audio timing
- Slide panel updates with current segment
- Student can ask follow-up questions

---

## 🎙️ Voice Server Setup (Google Colab)

This is **critical** - without it, no voice generation!

### Step 1: Open Google Colab
Go to: https://colab.research.google.com/

### Step 2: Create New Notebook
Click **"New notebook"**

### Step 3: Copy & Run Each Cell Below

**Cell 1 - Install Dependencies:**
```python
!pip install TTS flask flask-ngrok pyngrok -q
print("✅ Dependencies installed")
```

**Cell 2 - Initialize Voice Server:**
```python
from flask import Flask, request, send_file
from TTS.api import TTS
import io
import os

app = Flask(__name__)

# Load TTS model (first time = slow, ~5min)
print("🔄 Loading TTS model... (this may take 5 minutes on first run)")
tts = TTS("tts_models/multilingual/multi_dataset/xtts_v2", gpu=True, verbose=False)
print("✅ TTS model ready")

@app.route('/generate_voice', methods=['POST'])
def generate_voice():
    data = request.json
    text = data.get('text', '')
    language = data.get('language', 'en')
    
    if not text:
        return {'error': 'No text provided'}, 400
    
    output_path = "/tmp/lecture_audio.wav"
    
    try:
        tts.tts_to_file(
            text=text,
            file_path=output_path,
            language=language,
            speaker="Claribel Dervla"
        )
        return send_file(output_path, mimetype='audio/wav')
    except Exception as e:
        return {'error': str(e)}, 500

@app.route('/health', methods=['GET'])
def health():
    return {'status': 'ok'}, 200

if __name__ == '__main__':
    app.run(port=5000)

print("✅ Flask server initialized")
```

**Cell 3 - Expose with ngrok:**
```python
from pyngrok import ngrok

# Kill any existing tunnels
ngrok.kill()

# Create tunnel
public_url = ngrok.connect(5000)
print(f"\n🌐 Voice Server URL: {public_url}")
print("\nCopy this URL to VOICE_SERVER_URL in .env")

# Start app
app.run(port=5000)
```

### Step 4: Copy the URL
You'll see something like:
```
🌐 Voice Server URL: https://abcd1234.ngrok.io
```

### Step 5: Update .env
```bash
VOICE_SERVER_URL=https://abcd1234.ngrok.io
```

### Step 6: Keep Colab Running
Keep the notebook cell running - the server runs in the background.

---

## 📚 Configuration (.env)

```bash
# LLM API Key (required)
OPENAI_API_KEY=sk-...
# OR
GOOGLE_API_KEY=...

# Voice server from Colab (required)
VOICE_SERVER_URL=https://abcd1234.ngrok.io

# Backend
PORT=8000
ENV=dev

# Frontend
VITE_BACKEND_URL=http://localhost:8000
```

---

## 🎮 Using ProfAI

### Upload a Textbook
1. Open http://localhost:5173
2. Click upload area → select any PDF
3. Wait for indexing ✅

### Generate a Lecture
1. Enter topic: "Newton's Laws", "Photosynthesis", etc.
2. Select language
3. Choose student level
4. Click **"Generate Lecture"**
5. Wait 30-60 seconds ⏳

### Watch the Lecture
1. Professor appears (3D character)
2. Click **"Play Lecture"**
3. Watch professor teach with gestures
4. Slide panel shows current topic
5. Subtitle shows what professor says

### Ask Questions
*(Feature: In progress)*

---

## 🚀 Deployment

### Frontend (Vercel - Free)
```bash
cd frontend
npm run build
# Deploy 'dist' folder to Vercel
```

### Backend (Railway/Render - Free)
```bash
# Add Procfile in backend/:
# web: uvicorn main:app --host 0.0.0.0 --port $PORT
```

### Voice Server (Keep Colab Running)
Or self-host on:
- Replicate API
- Together.ai
- Hugging Face Spaces

---

## 🔑 API Endpoints

### Upload PDF
```bash
POST /upload
Content-Type: multipart/form-data

Response:
{
  "session_id": "abc123",
  "status": "success",
  "message": "PDF indexed"
}
```

### Generate Lecture
```bash
POST /generate_lecture
{
  "session_id": "abc123",
  "topic": "Newton's Laws",
  "language": "en",
  "student_level": "undergraduate"
}

Response:
{
  "script": { ... },
  "audio_url": "/audio/abc123_lecture.wav",
  "total_duration": 180
}
```

### Ask Question
```bash
POST /ask
{
  "session_id": "abc123",
  "question": "What is inertia?",
  "language": "en"
}

Response:
{
  "script": { ... },
  "audio_url": "/audio/abc123_answer.wav"
}
```

Full API docs: http://localhost:8000/docs

---

## 🛠️ Troubleshooting

### Voice server not connecting
- Check VOICE_SERVER_URL in .env
- Make sure Colab notebook is still running
- Check ngrok tunnel is active

### "No relevant content found"
- PDF may have poor OCR or be an image
- Try a text-based PDF
- Ask a more specific question

### Backend won't start
```bash
cd backend
source venv/bin/activate
python main.py
```

### Frontend won't build
```bash
cd frontend
rm -rf node_modules
npm install
npm run dev
```

### 3D model not loading
- Put professor.glb in `frontend/public/models/`
- Download from Mixamo: https://www.mixamo.com/

---

## 📦 Download 3D Professor

1. Go to: https://www.mixamo.com/ (free, Adobe login)
2. Search for a character you like
3. Click **Download** → Select **"FBX for Unity"** → **"T-Pose"**
4. Convert FBX to GLB: https://products.aspose.app/3d/conversion/fbx-to-glb
5. Save as `frontend/public/models/professor.glb`

### Download Animations
Download these animations separately and put in `frontend/public/models/animations/`:
- idle.fbx
- talking.fbx
- thinking.fbx
- excited.fbx
- explaining.fbx
- pointing.fbx
- confused.fbx
- celebrate.fbx
- walking.fbx
- presenting.fbx

**Tip:** When downloading animations, select **"Without Skin"** to get just the motion.

---

## 💡 Tips for Great Lectures

The pedagogy engine improvises better when:

1. **Be specific with topics**
   - ✅ "Newton's Laws of Motion"
   - ❌ "Physics"

2. **Use technical textbooks**
   - ✅ College textbooks work best
   - ❌ Image-only PDFs don't work

3. **Ask follow-ups**
   - Ask "Why is this important?"
   - Ask "Give an example"
   - Ask "How does this relate to..."

4. **Adjust student level**
   - High School = Simple, relatable
   - Undergraduate = Technical, detailed
   - Graduate = Research-level depth

---

## 🎯 What Makes ProfAI Different

**vs ChatGPT:**
- ✅ Performs lectures, not just summarizes
- ✅ 3D character with gestures & emotions
- ✅ Synchronized voice with animations
- ✅ Improves retention through pedagogy

**vs YouTube tutorials:**
- ✅ AI-generated from your textbook
- ✅ Customizable to any topic
- ✅ Interactive Q&A
- ✅ Works for any subject instantly

**vs Traditional e-learning:**
- ✅ No recording needed
- ✅ Instant generation from PDFs
- ✅ Real improvisation & personality
- ✅ Scales to unlimited subjects

---

## 📝 License

MIT - Use freely, credit appreciated

---

## 🙋 Support

- **GitHub Issues:** Report bugs here
- **Discussions:** Ask questions
- **Email:** (add if applicable)

---

**Built for hackathons. Made with ❤️ by developers.**

ProfAI - Because every student deserves a great professor.
