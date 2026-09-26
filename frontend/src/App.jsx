import { useState, useRef } from "react"
import axios from "axios"
import LecturePlayer from "./components/LecturePlayer"
import Landing from "./pages/Landing"
import Dashboard from "./pages/Dashboard"
import SkillGapAnalyzer from "./pages/SkillGapAnalyzer"
import CodeForge from "./pages/CodeForge"

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000"

const DEMO_SCRIPT = {
  title: "Distributed Systems & Consensus",
  overview: "Comprehensive breakdown of consensus algorithms, Byzantine fault tolerance, and high-availability state replication.",
  major_topics: ["Consensus Foundations", "State Machine Replication"],
  segments: [
    {
      segment_index: 0,
      major_topic: "Consensus Foundations",
      minor_topic: "Byzantine Fault Tolerance",
      topic: "Byzantine Fault Tolerance",
      text: "Welcome to this lecture on distributed systems architectures and modern consensus protocols.",
      gesture: "greeting",
      emotion: "confident"
    },
    {
      segment_index: 1,
      major_topic: "Consensus Foundations",
      minor_topic: "Paxos vs Raft Mechanics",
      topic: "Paxos vs Raft Mechanics",
      text: "We will examine how state machine replication guarantees serializable consistency across distributed clusters.",
      gesture: "explaining",
      emotion: "neutral"
    }
  ]
}

export default function App() {
  const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "")
  const initialView = searchParams.get("view") || "landing"
  const initialStep = searchParams.get("step") || "upload"

  const [currentView, setCurrentView] = useState(initialView)
  const [step, setStep] = useState(initialStep) // upload | configure | lecture
  const [sessionId, setSessionId] = useState(searchParams.get("session_id") || "demo_session")
  const [topic, setTopic] = useState("")
  const [language, setLanguage] = useState("en")
  const [studentLevel, setStudentLevel] = useState("undergraduate")
  const [teacherModel, setTeacherModel] = useState("robo")
  const [script, setScript] = useState(() => initialStep === "lecture" ? DEMO_SCRIPT : null)
  const [loading, setLoading] = useState(false)
  const [loadingMsg, setLoadingMsg] = useState("")
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)
    setLoading(true)
    setLoadingMsg("📚 Indexing your textbook...")

    try {
      const formData = new FormData()
      formData.append("file", file)

      const res = await axios.post(`${BACKEND_URL}/upload`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      
      setSessionId(res.data.session_id)
      setStep("configure")
    } catch (err) {
      setError(err.response?.data?.detail || `Upload failed: ${err.message}`)
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateLecture = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic")
      return
    }

    setError(null)
    setLoading(true)
    setLoadingMsg("🧠 Professor is reading your PDF...")

    const timeout1 = setTimeout(() => setLoadingMsg("✍️ Crafting the lecture script via Groq AI..."), 3000)
    const timeout2 = setTimeout(() => setLoadingMsg("🎬 Almost ready — no voice server needed!"), 7000)

    try {
      const res = await axios.post(`${BACKEND_URL}/generate_lecture`, {
        session_id: sessionId,
        topic,
        language,
        student_level: studentLevel
      })

      setScript(res.data.script)
      setStep("lecture")
    } catch (err) {
      setError(err.response?.data?.detail || `Generation failed: ${err.message}`)
      console.error(err)
    } finally {
      clearTimeout(timeout1)
      clearTimeout(timeout2)
      setLoading(false)
    }
  }

  // Show main views
  if (currentView === "landing") {
    return <Landing onEnterPlatform={() => setCurrentView("dashboard")} />
  }

  if (currentView === "dashboard") {
    return (
      <Dashboard 
        onSelect={(view) => setCurrentView(view)} 
        onBack={() => setCurrentView("landing")} 
      />
    )
  }

  if (currentView === "skillgap") {
    return <SkillGapAnalyzer onBack={() => setCurrentView("dashboard")} />
  }

  if (currentView === "codeforge") {
    return <CodeForge onBack={() => setCurrentView("dashboard")} />
  }

  // Loading screen
  if (loading && currentView === "profai") {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column', 
        alignItems: 'center', justifyContent: 'center',
        background: '#000000', color: '#ffffff', fontFamily: "'Inter', sans-serif"
      }}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;700;800&display=swap');
          @keyframes pulse-fast { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
          @keyframes load-bar { 0% { width: 0; left: 0; } 50% { width: 100%; left: 0; } 100% { width: 0; left: 100%; } }
        `}</style>
        
        <div style={{
          position: 'absolute', top: '50%', left: '50%', width: '40vw', height: '40vw',
          transform: 'translate(-50%, -50%)', zIndex: 0,
          background: 'radial-gradient(circle, rgba(0,240,255,0.05) 0%, rgba(0,0,0,0) 60%)',
          filter: 'blur(60px)', pointerEvents: 'none'
        }} />

        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', width: 400 }}>
          <p style={{ color: '#00F0FF', fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 16, animation: 'pulse-fast 1s infinite' }}>
            {loadingMsg}
          </p>
          <div style={{ width: '100%', height: 1, background: '#111', position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', height: '100%', background: '#00F0FF', animation: 'load-bar 1.5s ease infinite' }} />
          </div>
          <p style={{ color: '#444', fontSize: 9, letterSpacing: '0.1em', marginTop: 16, textTransform: 'uppercase' }}>
            Establishing uplink...
          </p>
        </div>
      </div>
    )
  }

  // Lecture view
  if ((step === "lecture" || currentView === "lecture") && (script || DEMO_SCRIPT)) {
    return <LecturePlayer script={script || DEMO_SCRIPT} sessionId={sessionId} teacherModel={teacherModel} />
  }

  // Upload + Configure screens
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column', 
      alignItems: 'center', justifyContent: 'center',
      background: '#000000', color: '#ffffff', fontFamily: "'Inter', sans-serif"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;700;800&display=swap');
      `}</style>
      
      {/* Chromatic ambient glow */}
      <div style={{
        position: 'absolute', top: '50%', left: '50%', width: '40vw', height: '40vw',
        transform: 'translate(-50%, -50%)', zIndex: 0,
        background: 'radial-gradient(circle, rgba(0,240,255,0.05) 0%, rgba(0,0,0,0) 60%)',
        filter: 'blur(60px)', pointerEvents: 'none'
      }} />

      {/* Back Button */}
      <button
        onClick={() => setCurrentView("dashboard")}
        style={{
          position: 'absolute', top: 24, left: 24, zIndex: 10,
          padding: '8px 16px', background: 'transparent', border: '1px solid #444',
          color: '#888', fontSize: 11, cursor: 'pointer', letterSpacing: '0.1em',
          transition: 'all 0.3s', fontFamily: "'Inter', sans-serif"
        }}
        onMouseOver={(e) => {
          e.target.style.borderColor = '#00F0FF'
          e.target.style.color = '#00F0FF'
        }}
        onMouseOut={(e) => {
          e.target.style.borderColor = '#444'
          e.target.style.color = '#888'
        }}
      >
        ← BACK
      </button>

      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', marginBottom: 'clamp(24px, 6vh, 48px)', padding: '0 16px' }}>
        <h1 style={{ 
          fontSize: 'clamp(36px, 8vw, 64px)', fontWeight: 300, margin: 0, letterSpacing: '-0.04em',
          fontFamily: "'EB Garamond', serif"
        }}>
          ProfAI Core
        </h1>
        <p style={{ color: '#888', fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', marginTop: 12 }}>
          Autonomous 3D Lecture System
        </p>
      </div>

      <div style={{
        width: '100%', maxWidth: 600, padding: 'clamp(24px, 5vw, 48px)', background: '#050505',
        border: '1px solid rgba(255,255,255,0.1)', borderRadius: 2, boxSizing: 'border-box'
      }}>
        {error && (
          <div style={{ marginBottom: 24, padding: 16, borderLeft: '2px solid #ff3333', background: 'rgba(255,0,0,0.05)', color: '#ff8888', fontSize: 11, letterSpacing: '0.05em' }}>
            SYSTEM ERROR: {error}
          </div>
        )}

        {/* Step 1: Upload */}
        {step === "upload" && (
          <div>
            <div 
              onClick={() => !loading && fileInputRef.current.click()}
              style={{
                border: '1px dashed rgba(255,255,255,0.2)', padding: 'clamp(28px, 6vw, 48px) 20px', textAlign: 'center',
                cursor: loading ? 'wait' : 'pointer', background: 'rgba(255,255,255,0.02)',
                transition: 'all 0.3s ease', opacity: loading ? 0.5 : 1
              }}
              onMouseOver={(e) => !loading && (e.currentTarget.style.borderColor = '#00F0FF')}
              onMouseOut={(e) => !loading && (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)')}
            >
              <div style={{ fontSize: 24, marginBottom: 16 }}>📄</div>
              <h3 style={{ fontSize: 13, fontWeight: 500, letterSpacing: '0.05em', margin: '0 0 8px 0' }}>
                INITIALIZE DATABANK (PDF)
              </h3>
              <p style={{ color: '#666', fontSize: 11, margin: 0 }}>Click to select textbook</p>
            </div>
            
            <input
              type="file" ref={fileInputRef} onChange={handleUpload}
              accept="application/pdf" style={{ display: 'none' }}
            />
          </div>
        )}

        {/* Step 2: Configure */}
        {step === "configure" && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ padding: 16, borderLeft: '2px solid #00F0FF', background: 'rgba(0,240,255,0.05)' }}>
              <p style={{ color: '#00F0FF', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', margin: '0 0 4px', textTransform: 'uppercase' }}>DATABANK INDEXED</p>
              <p style={{ color: '#888', fontSize: 11, margin: 0 }}>Awaiting runtime parameters...</p>
            </div>

            <div>
              <label style={labelStyle}>Target Topic</label>
              <input
                value={topic} onChange={e => setTopic(e.target.value)}
                onKeyPress={e => e.key === "Enter" && handleGenerateLecture()}
                placeholder="e.g. Quantum Entanglement"
                style={inputStyle}
              />
            </div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, paddingBottom: 8 }}>
              <div style={{ flex: '1 1 150px' }}>
                <label style={labelStyle}>Avatar / Entity</label>
                <select value={teacherModel} onChange={e => setTeacherModel(e.target.value)} style={inputStyle}>
                  <option value="robo">Core AI Robot</option>
                  <option value="robo2">Cyber AI Robot</option>
                  <option value="tamauz">Quantum AI</option>
                </select>
              </div>

              <div style={{ flex: '1 1 150px' }}>
                <label style={labelStyle}>Complexity</label>
                <select value={studentLevel} onChange={e => setStudentLevel(e.target.value)} style={inputStyle}>
                  <option value="undergraduate">Undergraduate</option>
                  <option value="highschool">High School</option>
                  <option value="phd">PhD / Expert</option>
                </select>
              </div>
              
              <div style={{ flex: '1 1 150px' }}>
                <label style={labelStyle}>Language</label>
                <select value={language} onChange={e => setLanguage(e.target.value)} style={inputStyle}>
                  <option value="en">English</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerateLecture}
              disabled={!topic.trim()}
              style={{
                marginTop: 16, border: '1px solid #fff', background: topic.trim() ? '#fff' : 'transparent',
                color: topic.trim() ? '#000' : '#666', padding: '16px', fontSize: 11, fontWeight: 700, 
                letterSpacing: '0.15em', cursor: topic.trim() ? 'pointer' : 'not-allowed', transition: 'all 0.3s',
                width: '100%'
              }}
            >
              EXECUTE LECTURE ROUTINE
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const labelStyle = {
  display: 'block', color: '#666', fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 8
}

const inputStyle = {
  width: '100%', background: 'transparent', border: '1px solid #333', color: '#fff',
  padding: '12px 16px', fontSize: 14, outline: 'none', transition: 'border 0.3s ease',
  boxSizing: 'border-box', fontFamily: "'Inter', sans-serif"
}
