# 🚀 ProfAI - Start Here!

**Welcome to ProfAI!** Your 3D AI Professor is ready to teach anything from any textbook.

---

## ⚡ 3-Minute Quick Start

### Step 1: One-Time Setup (2 minutes)
```bash
# Clone/navigate to project
cd profai

# Run setup
./quickstart.sh

# This installs Python, Node, all dependencies
```

### Step 2: Get API Keys (1 minute)
Choose ONE:

**Option A: OpenAI (Recommended)**
1. Go to https://platform.openai.com/api-keys
2. Create new secret key
3. Copy key (starts with "sk-")
4. Edit `.env`:
   ```
   OPENAI_API_KEY=sk-your-key-here
   ```

**Option B: Google Gemini (FREE)**
1. Go to https://ai.google.dev/
2. Click "Get API key"
3. Copy key
4. Edit `.env`:
   ```
   GOOGLE_API_KEY=your-key-here
   ```

### Step 3: Start Voice Server (30 seconds)
1. Open Google Colab: https://colab.research.google.com/
2. Create new notebook
3. Upload & run: `/colab/voice_server.ipynb`
4. Copy the ngrok URL you see
5. Add to `.env`:
   ```
   VOICE_SERVER_URL=https://abc123.ngrok.io
   ```

### Step 4: Start Everything (10 seconds)
```bash
./run.sh
```

Then open: **http://localhost:5173** 🎉

---

## 📚 What You Can Do Now

✅ **Upload any PDF** - Your textbook, any subject  
✅ **Generate lectures** - AI professor teaches from content  
✅ **Watch 3D professor** - With gestures & voice  
✅ **Ask questions** - Get instant answers  
✅ **Multi-language** - English, Spanish, Hindi, etc.  
✅ **Custom difficulty** - High School → Graduate level  

---

## 🎯 First Time Run

### 1️⃣ Open http://localhost:5173

You should see:
```
🎓 ProfAI
Your 3D AI Professor
```

### 2️⃣ Click Upload

Choose a PDF:
- Economics textbook ✅
- Biology book ✅
- History notes ✅
- **Scanned images** ❌

### 3️⃣ Choose Topic

Example good topics:
- "Photosynthesis in Plants"
- "Newton's Laws of Motion"
- "The Great Depression"

### 4️⃣ Click "Generate Lecture"

⏳ Wait 30-60 seconds...

### 5️⃣ Watch & Learn!

Your 3D professor will:
- 🎤 Speak clearly
- 👐 Gesture expressively
- 🎯 Point at visuals
- 📝 Show key concepts
- 🧠 Teach effectively

---

## 🔧 If Something Doesn't Work

### Voice server not connecting?
```bash
# Make sure Colab notebook is running
# Check if ngrok URL is correct in .env
# Test: curl https://your-ngrok-url/health
```

### No API key?
```bash
# Either:
# 1. Set OPENAI_API_KEY in .env, OR
# 2. Set GOOGLE_API_KEY in .env
```

### 3D model not showing?
```bash
# Download from https://www.mixamo.com/
# Convert FBX to GLB
# Place: frontend/public/models/professor.glb
```

**See TROUBLESHOOTING.md for full guide**

---

## 📖 Documentation

- **README.md** - Full project documentation
- **QUICK_REFERENCE.md** - Developer's cheat sheet
- **TROUBLESHOOTING.md** - Problem solving
- **COMPLETION_CHECKLIST.md** - What's included
- **This file** - Getting started

---

## 🌍 Project Structure

```
profai/
├── frontend/           # React + Three.js UI (localhost:5173)
├── backend/            # Python FastAPI (localhost:8000)
├── colab/              # Google Colab notebook (voice server)
├── .env.example        # Config template
├── setup.sh            # Full setup script
├── run.sh              # Start all services
├── quickstart.sh       # Fast setup
└── README.md           # Full documentation
```

---

## 🎓 How It Works

```
You Upload PDF
    ↓
RAG Engine extracts content
    ↓
LLM generates teaching script with gestures
    ↓
Voice server generates audio
    ↓
Frontend syncs 3D professor with audio
    ↓
Student watches lecture & asks questions
```

---

## 💡 Pro Tips

1. **Be specific with topics**
   - ✅ "Cell Mitosis Process"
   - ❌ "Biology"

2. **Use quality PDFs**
   - ✅ Published textbooks
   - ❌ Blurry scans

3. **Ask follow-ups**
   - "Why is this important?"
   - "Give an example"
   - "What about...?"

4. **Adjust student level**
   - More details for graduates
   - More analogies for high school

---

## 🚀 Going Bigger

### Local Development
```bash
# Already set up!
./run.sh
```

### Production Deployment

**Frontend (Vercel)**
```bash
cd frontend && npm run build
# Deploy 'dist' folder to Vercel
```

**Backend (Railway/Render)**
```bash
# Push repo to GitHub
# Connect Railway/Render to repo
# Auto-deploys on push
```

**Voice (Keep Colab running)**
- Or use RunPod/Together.ai
- Or use ElevenLabs API

---

## 🎮 Example Lesson Plan

### Setup (5 min)
1. Upload a history textbook PDF
2. Topic: "French Revolution"
3. Language: English
4. Level: Undergraduate

### Generation (1 min)
Click "Generate Lecture" → Wait for AI

### Learning (10 min)
1. Watch professor teach
2. Take notes on key points
3. Pay attention to gestures (hint important parts)
4. Listen to memory tricks

### Follow-up (5 min)
1. Ask: "What caused the French Revolution?"
2. Listen to instant answer
3. Ask: "How did it end?"
4. Get personalized explanation

### Total Time: 20 minutes for a complete lesson

---

## 🎯 Next Steps

Choose your path:

### For Learners 👨‍🎓
1. Run `./run.sh`
2. Upload textbook
3. Start learning!

### For Developers 👨‍💻
1. Check `backend/main.py` - modify API logic
2. Check `frontend/src/App.jsx` - customize UI
3. Check `backend/lecture_generator.py` - improve pedagogy
4. Deploy to production

### For Researchers 🔬
1. Customize SYSTEM_PROMPT in lecture_generator.py
2. Try different LLMs (Llama, Mistral, etc.)
3. Add emotion detection
4. Build quiz system

---

## ✅ Checklist Before Going Live

- [ ] API key added to .env
- [ ] Voice server URL in .env
- [ ] Backend runs: `http://localhost:8000/docs`
- [ ] Frontend loads: `http://localhost:5173`
- [ ] Can upload a PDF
- [ ] Can generate a lecture
- [ ] Can hear audio with gestures
- [ ] 3D professor appears

---

## 🎉 You're Ready!

Everything is set up and ready to use. 

**Start here:**
```bash
./run.sh
```

Then open: **http://localhost:5173**

---

## 📞 Need Help?

1. **Check documentation** - README.md, QUICK_REFERENCE.md
2. **Check troubleshooting** - TROUBLESHOOTING.md
3. **Check logs** - Terminal output while running
4. **Check API docs** - http://localhost:8000/docs

---

## 🙌 Made by AI for Learning

ProfAI - Because every student deserves a great professor.

**Happy Learning! 🚀**
