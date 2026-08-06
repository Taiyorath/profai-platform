# ProfAI - Developer's Quick Reference

## 🚀 60-Second Startup

```bash
# 1. Install everything (first time only)
./quickstart.sh

# 2. Add your API key to .env
OPENAI_API_KEY=sk-your-key-here
# or
GOOGLE_API_KEY=your-google-key

# 3. Start Colab notebook and copy ngrok URL
# https://colab.research.google.com/ → Open colab/voice_server.ipynb

# 4. Add Voice URL to .env
VOICE_SERVER_URL=https://abc123.ngrok.io

# 5. Run everything
./run.sh

# 6. Open browser
open http://localhost:5173
```

## 📂 File Map

### Frontend (`/frontend`)
- **App.jsx** - Main app logic, upload & config screens
- **components/ProfessorScene.jsx** - 3D character rendering
- **components/LecturePlayer.jsx** - Audio sync & gesture control
- **components/SlidePanel.jsx** - Content display
- **package.json** - Dependencies & scripts

### Backend (`/backend`)
- **main.py** - FastAPI server (8000)
- **rag_engine.py** - PDF processing & search
- **lecture_generator.py** - Pedagogy engine
- **requirements.txt** - Python packages

### Colab (`/colab`)
- **voice_server.ipynb** - Jupyter notebook (run on Colab)

## 🔌 API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/upload` | POST | Upload PDF |
| `/generate_lecture` | POST | Generate lecture |
| `/ask` | POST | Answer question |
| `/audio/{filename}` | GET | Stream audio |
| `/health` | GET | Health check |
| `/docs` | GET | Swagger docs |

### Example Requests

**Upload PDF:**
```bash
curl -X POST -F "file=@textbook.pdf" http://localhost:8000/upload
```

**Generate Lecture:**
```bash
curl -X POST http://localhost:8000/generate_lecture \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "abc123",
    "topic": "Newton'\''s Laws",
    "language": "en"
  }'
```

## 🎯 Key Components

### Pedagogy Engine (lecture_generator.py)
- Converts textbook → teaching script
- Adds gesture tags (excited, thinking, etc.)
- Adds emotion tags (curious, serious, etc.)
- Generates memory tricks
- Creates quiz questions

### RAG Engine (rag_engine.py)
- Chunks PDF into semantic blocks
- Uses SentenceTransformers for embeddings
- ChromaDB for vector storage
- Similarity search for context

### 3D Animation (ProfessorScene.jsx)
- Three.js rendering
- GLTF model loading
- Animation blending
- Gesture synchronization

## 🛠️ Customization

### Change Voice
Edit `backend/lecture_generator.py`:
```python
speaker="Claribel Dervla"  # Change this
```

### Adjust Animation Speed
Edit `frontend/src/components/ProfessorScene.jsx`:
```javascript
currentAction.fadeIn(0.3)  // Increase for slower blending
```

### Modify Prompt
Edit `backend/lecture_generator.py` `SYSTEM_PROMPT` variable.

## 🐛 Debug Tips

### See API Logs
```bash
cd backend
source venv/bin/activate
python main.py
# Watch terminal for detailed output
```

### Check ChromaDB
```bash
# View stored collections
ls -la backend/chroma_db/
```

### Voice Server Issues
```bash
# Test voice server
curl http://localhost:5000/health

# View Colab logs
# Check Colab notebook output
```

### Frontend Issues
```bash
# Build errors
cd frontend
npm install  # Reinstall deps
npm run dev  # Start dev server
```

## 📊 Performance Tips

1. **Faster generation:** Use shorter topics/questions
2. **Better quality:** Use longer, more detailed textbooks
3. **Faster voice:** Keep text under 1000 words
4. **Smoother animations:** Increase pause_after in segments

## 🌍 Deployment

### Vercel (Frontend)
```bash
cd frontend
npm run build
vercel deploy --prod
```

### Railway (Backend)
```bash
# Push to Git
git push
# Railway auto-deploys from Git repo
```

### Keep Voice Running
Option 1: Keep Colab notebook open (free)
Option 2: Deploy to RunPod/Together.ai
Option 3: Use ElevenLabs API instead

## 📝 Environment Variables

```
OPENAI_API_KEY=sk-...           # Required
GOOGLE_API_KEY=...               # Alternative to OpenAI
VOICE_SERVER_URL=https://...     # Colab ngrok URL
VITE_BACKEND_URL=http://...      # Frontend points here
PORT=8000                         # Backend port
ENV=dev                           # dev or prod
```

## 🎓 Teaching Tips

For better lectures, be specific:
- ✅ "Photosynthesis in plant chloroplasts"
- ❌ "Plants"

Use follow-up questions:
- "What would happen if...?"
- "Why is this important?"
- "Can you give an example?"

## 🔑 API Keys

### Get OpenAI Key (Recommended)
1. https://platform.openai.com/api-keys
2. Create new secret key
3. Copy to .env as `OPENAI_API_KEY`
4. Cost: ~$0.02-0.10 per lecture

### Get Google Gemini Key (Free)
1. https://ai.google.dev/
2. Get API key
3. Copy to .env as `GOOGLE_API_KEY`
4. Cost: FREE (limited quota)

## 💡 Advanced

### Custom 3D Model
1. Download from Mixamo
2. Convert FBX → GLB
3. Place in `frontend/public/models/professor.glb`
4. Reload frontend

### Custom Voices
Edit Colab notebook to use different speakers from Coqui TTS.

### Custom LLM
Replace OpenAI/Gemini with:
- Ollama (local, free)
- Hugging Face Transformers
- LiteLLM (multi-provider)

## ✨ Future Enhancements

- [ ] Student emotion detection (webcam)
- [ ] Quiz mode with adaptive difficulty
- [ ] Multiple professor personalities
- [ ] Real lip-sync with Rhubarb
- [ ] AR mode (phone camera)
- [ ] Student dashboard with progress tracking
- [ ] Certificate generation
- [ ] Batch lecture generation

---

**Need help?** Check README.md or GitHub Issues
