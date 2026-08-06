# ProfAI - Troubleshooting Guide

## Common Issues & Solutions

### 🔴 Voice Server Not Connecting
**Error:** "Connection refused" or "VOICE_SERVER_URL not accessible"

**Solutions:**
1. Check Colab notebook is running
   - Open colab/voice_server.ipynb
   - Run all cells
   - Copy ngrok URL

2. Update .env
   ```bash
   VOICE_SERVER_URL=https://your-ngrok-url.ngrok.io
   ```

3. Test connection
   ```bash
   curl https://your-ngrok-url.ngrok.io/health
   ```

4. ngrok URL expired?
   - Colab disconnected
   - Restart Colab and get new URL
   - Update .env again

---

### 🔴 "No LLM API Key" Error
**Error:** "No OPENAI_API_KEY or GOOGLE_API_KEY configured"

**Solutions:**
1. Get OpenAI Key (Free $5)
   - Go to https://platform.openai.com/api-keys
   - Create new secret key
   - Copy entire key (starts with "sk-")

2. OR Get Google Gemini Key (FREE)
   - Go to https://ai.google.dev/
   - Click "Get API key"
   - Copy key

3. Add to .env
   ```bash
   OPENAI_API_KEY=sk-...
   # or
   GOOGLE_API_KEY=...
   ```

4. Restart backend
   ```bash
   cd backend && python main.py
   ```

---

### 🔴 "No Relevant Content Found"
**Error:** "Could not find content about 'topic' in textbook"

**Causes:**
- PDF is image-only (no text)
- Topic not in textbook
- OCR failed

**Solutions:**
1. Try different PDF
   - Use text-based PDFs
   - Avoid scanned images
   - Use published textbooks

2. Ask more specific question
   - ✅ "Newton's First Law" (specific)
   - ❌ "Physics" (too vague)

3. Check PDF quality
   - Open PDF in reader
   - Can you select text?
   - Is text clear?

---

### 🔴 3D Model Not Loading
**Error:** "Failed to load professor.glb" or blank 3D area

**Solutions:**
1. Download model from Mixamo
   - Go to https://www.mixamo.com/
   - Search and download character
   - Format: FBX for Unity, T-Pose

2. Convert FBX to GLB
   - Use: https://products.aspose.app/3d/conversion/fbx-to-glb
   - Upload FBX file
   - Download as GLB

3. Place in correct location
   ```bash
   frontend/public/models/professor.glb
   ```
   (Not .fbx - must be .glb)

4. Reload frontend
   ```bash
   npm run dev
   ```

---

### 🔴 Backend Won't Start
**Error:** "Port 8000 already in use" or Import errors

**Solutions:**
1. Kill existing process
   ```bash
   lsof -i :8000
   kill -9 <PID>
   ```

2. Check Python environment
   ```bash
   cd backend
   source venv/bin/activate
   pip install -r requirements.txt
   ```

3. Check Python version (3.8+)
   ```bash
   python --version
   ```

4. Try different port
   ```bash
   PORT=8001 python main.py
   ```

---

### 🔴 Frontend Won't Start
**Error:** "npm: command not found" or Module errors

**Solutions:**
1. Install Node.js
   - macOS: `brew install node`
   - Ubuntu: `sudo apt install nodejs npm`
   - Windows: Download from nodejs.org

2. Clear dependencies
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

3. Check Node version (16+)
   ```bash
   node --version
   npm --version
   ```

4. Try different port
   ```bash
   VITE_PORT=5174 npm run dev
   ```

---

### 🟡 Slow Lecture Generation
**Slow:** Takes >60 seconds to generate

**Causes:**
- First LLM call is slower (initial model load)
- Long topic/PDF content
- Voice generation is slow

**Solutions:**
1. Be patient first time (30-60s normal)

2. Use specific topics
   - ✅ "Photosynthesis" (fast)
   - ❌ "Explain everything" (slow)

3. Shorter voice generation
   - Lectures under 1000 words are faster
   - Complex topics take longer

4. Check backend logs
   ```bash
   # Terminal should show progress
   cd backend && python main.py
   ```

---

### 🟡 Gesture Not Syncing
**Issue:** Professor gesture doesn't match what's being said

**Causes:**
- Animation file not found
- Timing calculation off
- Audio duration estimation wrong

**Solutions:**
1. Download all animations from Mixamo
   - Put in `frontend/public/models/animations/`
   - File names must match: idle.fbx, talking.fbx, etc.

2. Check animation names match
   ```javascript
   // ProfessorScene.jsx - ANIMATION_MAP
   const ANIMATION_MAP = {
     idle: "idle",      // Must match .fbx name
     talking: "talking",
     // etc
   }
   ```

3. Reload frontend
   ```bash
   npm run dev
   ```

---

### 🟡 Audio Not Playing
**Issue:** No sound from professor

**Causes:**
- Volume muted
- Audio file corrupted
- Browser blocked audio

**Solutions:**
1. Check browser volume
   - Check system volume
   - Check browser audio permission

2. Check if audio file exists
   ```bash
   ls -la backend/uploads/
   ```

3. Try in incognito/private mode
   - Some sites block autoplay

4. Check browser console
   - F12 → Console tab
   - Look for error messages

---

### 🟡 Out of Memory Error
**Error:** "CUDA out of memory" or "MemoryError"

**Causes:**
- Colab free tier has limited memory
- Text too long
- Too many concurrent requests

**Solutions:**
1. Reduce text length
   - Shorter lectures
   - Less detailed content

2. Restart Colab kernel
   - Runtime → Restart runtime

3. Upgrade Colab
   - Colab Pro ($10/mo)
   - More GPU memory

4. Split into multiple lectures
   - Generate in parts
   - Combine later

---

## 🔧 Debug Commands

### Check Backend Health
```bash
curl http://localhost:8000/health
```

### Check Voice Server
```bash
curl https://your-ngrok-url.ngrok.io/health
```

### Check Processes Running
```bash
lsof -i :5173  # Frontend
lsof -i :8000  # Backend
lsof -i :5000  # Voice
```

### View Backend Logs
```bash
cd backend
source venv/bin/activate
python main.py  # Shows all output
```

### Check Python Packages
```bash
cd backend
source venv/bin/activate
pip list
```

### Test API Directly
```bash
# Upload PDF
curl -F "file=@sample.pdf" http://localhost:8000/upload

# Generate lecture
curl -X POST http://localhost:8000/generate_lecture \
  -H "Content-Type: application/json" \
  -d '{"session_id":"test","topic":"example"}'
```

---

## 🆘 Still Stuck?

1. **Check logs carefully**
   - Read error message fully
   - Copy error text

2. **Search for the error**
   - Google the exact error
   - GitHub issues
   - Stack Overflow

3. **Try minimal example**
   - Test with simple PDF
   - Use common topic
   - Check step by step

4. **Restart everything**
   ```bash
   # Kill all processes
   killall python node npm
   
   # Start fresh
   ./run.sh
   ```

5. **Check dependencies**
   ```bash
   # Reinstall backend
   cd backend && rm -rf venv && python3 -m venv venv && pip install -r requirements.txt
   
   # Reinstall frontend
   cd frontend && rm -rf node_modules && npm install
   ```

---

## 📞 Get Help

- **Check README.md** - Full documentation
- **API Docs** - http://localhost:8000/docs (when running)
- **Colab Notebook** - Read the cells carefully
- **GitHub Issues** - Report bugs
