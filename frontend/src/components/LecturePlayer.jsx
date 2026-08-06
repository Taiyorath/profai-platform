import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import ProfessorScene from "./ProfessorScene"
import SlidePanel from "./SlidePanel"

const synth = window.speechSynthesis

function speakUtterance(text, { rate = 1.0, pitch = 1.0, voice = null, onEnd, onBoundary, onError }) {
  synth.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  u.pitch = pitch
  u.volume = 1

  if (voice) u.voice = voice
  else {
    const voices = synth.getVoices()
    u.voice = voices.find(v => v.lang === 'en-US' && v.name.includes('Google')) || voices[0]
  }

  if (onBoundary) u.onboundary = onBoundary
  if (onEnd)      u.onend      = onEnd
  if (onError)    u.onerror    = onError
  synth.speak(u)
}


export default function LecturePlayer({ script, sessionId, teacherModel }) {
  const [currentIdx, setCurrentIdx] = useState(0)
  const [currentGesture, setCurrentGesture] = useState("idle")
  const [currentEmotion, setCurrentEmotion] = useState("neutral")
  const [currentVisual, setCurrentVisual] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [lectureEnded, setLectureEnded] = useState(false)
  const [progress, setProgress] = useState(0)
  const [qaMode, setQaMode] = useState(false)

  // Voice Selection
  const [voices, setVoices] = useState([])
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("")
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const playbackSpeedRef = useRef(1.0)

  const playingRef = useRef(false)
  const idxRef = useRef(0)

  const scriptMemo = useMemo(() => {
    if (!script) return null
    const newSegments = []

    // Palette of highly animated gestures to cycle through for sub-clauses
    const gList = ['explaining', 'pointing', 'talking', 'shrugging', 'shaking_head', 'nodding', 'excited', 'thinking']
    const eList = ['neutral', 'curious', 'serious', 'sad', 'proud', 'skeptical', 'surprised']

    let gI = 0
    let eI = 0

    script.segments?.forEach(seg => {
      const raw = seg.text || ""

      if (raw.length < 35 && !raw.includes(',') && !raw.includes('—')) {
        newSegments.push(seg)
        return
      }

      const parts = raw.split(/(?<=[,;—])\s+/)
      parts.forEach((part, i) => {
        if (!part.trim()) return
        newSegments.push({
          ...seg,
          text: part.trim(),
          gesture: i === 0 ? seg.gesture : gList[(gI++) % gList.length],
          emotion: i === 0 ? seg.emotion : eList[(eI++) % eList.length],
          pause_after: 0.1
        })
      })
    })
    return { ...script, segments: newSegments }
  }, [script])

  const segments = scriptMemo?.segments || []

  // Load Voices safely
  useEffect(() => {
    const loadVoices = () => {
      const vList = window.speechSynthesis.getVoices()
      if (vList.length > 0) {
        // Grab top 5-6 distinct English voices for a curated list
        const curated = []
        // Look for sweet / expressive / Siri-like voices
        const namesToFind = [
          'Samantha', 'Siri', 'Google UK English Female', 'Google US English', 
          'Tessa', 'Victoria', 'Moira', 'Karen', 'Microsoft Aria', 'Amie'
        ]
        
        // Grab known good voices first
        vList.forEach(v => {
          if (namesToFind.some(n => v.name.includes(n)) && v.lang.startsWith('en')) {
            if (!curated.find(c => c.name === v.name)) {
              curated.push(v)
            }
          }
        })
        
        // If not enough known voices (e.g. on Windows or an edge case browser), pad with generic English
        if (curated.length < 3) {
           const generics = vList.filter(v => v.lang.startsWith('en'))
           generics.forEach(g => { if (!curated.includes(g)) curated.push(g) })
        }
        
        const finalVoices = curated.slice(0, 6) // keep UI clean
        setVoices(finalVoices)
        
        if (!selectedVoiceURI && finalVoices.length > 0) {
          // Default to the first curated voice
          setSelectedVoiceURI(finalVoices[0].voiceURI)
        }
      }
    }
    
    // Some browsers need a delay or the event listener
    loadVoices()
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = () => loadVoices()
    }
    
    return () => synth.cancel()
  }, [])

  const getSelectedVoice = () => voices.find(v => v.voiceURI === selectedVoiceURI)

  const speakSegment = useCallback((idx) => {
    if (!playingRef.current) return
    if (idx >= segments.length) {
      setIsPlaying(false)
      setLectureEnded(true)
      setCurrentGesture("celebrate")
      setCurrentEmotion("excited")
      playingRef.current = false
      setTimeout(() => {
        setCurrentGesture("idle")
        setCurrentEmotion("neutral")
      }, 4000)
      return
    }

    const seg = segments[idx]
    idxRef.current = idx
    setCurrentIdx(idx)
    setCurrentGesture(seg.gesture || "talking")
    setCurrentEmotion(seg.emotion || "neutral")
    setCurrentVisual(seg.show_visual || null)
    setProgress(Math.round((idx / segments.length) * 100))

    // Robot pitch adjustment + speed multiplier
    const baseRate = seg.pace === 'slow' ? 0.9 : seg.pace === 'fast' ? 1.05 : 0.95
    const rate = baseRate * playbackSpeedRef.current
    const pitch = seg.emotion === 'excited' ? 1.05 : seg.emotion === 'serious' ? 0.92 : 0.98

    speakUtterance(seg.text, {
      rate, pitch,
      voice: getSelectedVoice(),
      onEnd: () => {
        if (!playingRef.current) return
        const pause = (seg.pause_after || 0.3) * 1000
        setTimeout(() => speakSegment(idx + 1), pause)
      },
      onError: () => {
        if (!playingRef.current) return
        setTimeout(() => speakSegment(idx + 1), 300)
      }
    })
  }, [segments, voices, selectedVoiceURI])

  const handlePlay = () => {
    if (qaMode) return
    setIsPlaying(true)
    setLectureEnded(false)
    playingRef.current = true
    speakSegment(idxRef.current)
  }

  const handlePause = () => {
    synth.cancel()
    setIsPlaying(false)
    setCurrentGesture("idle")
    playingRef.current = false
  }

  const handleRestart = () => {
    synth.cancel()
    idxRef.current = 0
    setCurrentIdx(0)
    setProgress(0)
    setLectureEnded(false)
    playingRef.current = true
    setIsPlaying(true)
    setCurrentGesture("idle")
    setTimeout(() => speakSegment(0), 100)
  }

  const handleProfessorResponse = useCallback(({ script: qaScript }) => {
    const segs = qaScript?.segments || []
    if (!segs.length) return
    if (isPlaying) handlePause()

    const first = segs[0]
    setCurrentGesture(first.gesture || "talking")
    setCurrentEmotion(first.emotion || "neutral")
    setQaMode(true)
    setIsPlaying(true)

    let i = 0
    const speakQA = (idx) => {
      if (idx >= segs.length) {
        setQaMode(false)
        setIsPlaying(false)
        setCurrentGesture("idle")
        return
      }
      const s = segs[idx]
      setCurrentGesture(s.gesture || "talking")
      setCurrentEmotion(s.emotion || "neutral")
      
      speakUtterance(s.text, {
        rate: 0.95, pitch: 0.98,
        voice: getSelectedVoice(),
        onEnd: () => setTimeout(() => speakQA(idx + 1), (s.pause_after || 0.4) * 1000),
        onError: () => setTimeout(() => speakQA(idx + 1), 300)
      })
    }
    speakQA(0)
  }, [isPlaying, voices, selectedVoiceURI])

  const currentSeg = segments[currentIdx]

  return (
    <div style={{
      display: 'flex', height: '100vh',
      background: '#000000', color: '#ffffff', // Stark black monochrome
      overflow: 'hidden', fontFamily: "'Inter', sans-serif"
    }}>

      {/* ── LEFT: Cinematic 3D Scene ──────────────────────────────────────── */}
      <div style={{ width: '55%', position: 'relative', overflow: 'hidden' }}>

        {/* Chromatic ambient glow */}
        <div style={{
          position: 'absolute', top: '20%', left: '20%', width: '60%', height: '60%', zIndex: 0,
          background: 'radial-gradient(circle, rgba(0,240,255,0.08) 0%, rgba(0,0,0,0) 70%)',
          filter: 'blur(80px)'
        }} />

        <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%' }}>
          <ProfessorScene
            currentGesture={currentGesture}
            currentEmotion={currentEmotion}
            isPlaying={isPlaying}
            teacherModel={teacherModel}
          />
        </div>

        {/* Top Bar: Speed + Voice Selector */}
        <div style={{
          position: 'absolute', top: 24, left: 24, right: 24, zIndex: 30,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <h2 style={{ 
            fontSize: 12, fontWeight: 800, letterSpacing: '0.2em', margin: 0, color: '#A1A1AA' 
          }}>
            PROFAI / AI CORE
          </h2>
          
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {/* Speed Selector */}
            <div style={{
              background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '4px 10px',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              <span style={{ fontSize: 10, letterSpacing: '0.1em', color: '#71717A', textTransform: 'uppercase' }}>
                Speed
              </span>
              <select
                value={playbackSpeed}
                onChange={(e) => {
                  const v = parseFloat(e.target.value)
                  setPlaybackSpeed(v)
                  playbackSpeedRef.current = v
                }}
                style={{
                  background: 'transparent', color: '#fff', border: 'none', outline: 'none',
                  fontSize: 12, fontWeight: 600, cursor: 'pointer', WebkitAppearance: 'none'
                }}
              >
                {[0.2, 0.5, 1, 1.5, 2, 2.5, 3].map(s => (
                  <option key={s} value={s} style={{ color: '#000' }}>{s}×</option>
                ))}
              </select>
            </div>

            {/* Voice Selector */}
            <div style={{
              background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '4px 12px',
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              <span style={{ fontSize: 10, letterSpacing: '0.1em', color: '#71717A', textTransform: 'uppercase' }}>
                Voice
              </span>
              <select 
                value={selectedVoiceURI} 
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                style={{
                  background: 'transparent', color: '#fff', border: 'none', outline: 'none', 
                  fontSize: 12, fontWeight: 500, cursor: 'pointer', WebkitAppearance: 'none'
                }}
              >
                {voices.map((v, i) => (
                  <option key={i} value={v.voiceURI} style={{ color: '#000' }}>
                    {v.name.replace('Microsoft ', '').replace('Google ', 'G-')}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Status / State display */}
        {qaMode && (
          <div style={{
            position: 'absolute', top: 100, left: 24, zIndex: 20,
            color: '#00F0FF', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
            display: 'flex', alignItems: 'center', gap: 8,
            animation: 'pulse 2s ease-in-out infinite'
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00F0FF' }} />
            PROCESSING QUERY...
          </div>
        )}

        {/* Minimal Subtitle Overlay */}
        {currentSeg && isPlaying && !qaMode && (
          <div style={{
            position: 'absolute', bottom: 120, left: 40, right: 40, zIndex: 20,
            background: 'linear-gradient(to right, rgba(0,0,0,0.8), rgba(0,0,0,0.6) 50%, rgba(0,0,0,0) 100%)',
            padding: '24px 32px', borderLeft: '2px solid rgba(255,255,255,0.8)'
          }}>
            <p style={{
              color: '#ffffff', fontSize: 22, fontWeight: 300,
              lineHeight: 1.4, margin: 0, fontFamily: "'EB Garamond', serif", fontStyle: 'italic'
            }}>
              "{currentSeg.text}"
            </p>
          </div>
        )}

        {/* Minimalist Controls */}
        <div style={{
          position: 'absolute', bottom: 24, left: 40, right: 40, zIndex: 20,
          display: 'flex', alignItems: 'center', gap: 24
        }}>
          <button 
            onClick={isPlaying && !qaMode ? handlePause : handlePlay}
            disabled={qaMode}
            style={btnStyle(qaMode ? 'disabled' : 'primary')}
          >
            {isPlaying && !qaMode ? 'PAUSE STREAM' : 'START LECTURE'}
          </button>
          
          <button onClick={handleRestart} disabled={qaMode} style={btnStyle('ghost')}>
            RESTART
          </button>

          {/* Progress Timeline */}
          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.2)', position: 'relative' }}>
            <div style={{
              position: 'absolute', top: 0, left: 0, height: '100%', 
              background: '#ffffff', width: `${progress}%`, transition: 'width 0.4s ease'
            }} />
          </div>
          <span style={{ color: '#71717A', fontSize: 11, letterSpacing: '0.1em' }}>
            {String(currentIdx + 1).padStart(2, '0')} / {String(segments.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* ── RIGHT: Slide Panel (45%) ──────────────────────────────────────── */}
      <div style={{
        width: '45%',
        borderLeft: '1px solid rgba(255,255,255,0.1)',
        background: '#09090B',
        display: 'flex', flexDirection: 'column', overflow: 'hidden'
      }}>
        <SlidePanel
          script={scriptMemo}
          currentSegmentIndex={currentIdx}
          currentVisual={currentVisual}
          sessionId={sessionId}
          lectureEnded={lectureEnded}
          onProfessorResponse={handleProfessorResponse}
        />
      </div>

      <style>{`
        @keyframes pulse {
          0%,100% { opacity:1; }
          50% { opacity:0.4; }
        }
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;700;800&display=swap');
      `}</style>
    </div>
  )
}

function btnStyle(variant = 'primary') {
  const base = {
    background: 'transparent',
    border: '1px solid rgba(255,255,255,0.2)', 
    color: '#ffffff', fontSize: 11, fontWeight: 700, letterSpacing: '0.15em',
    padding: '12px 24px', cursor: 'pointer', transition: 'all 0.3s',
    textTransform: 'uppercase'
  }
  if (variant === 'primary') return {
    ...base, 
    background: '#ffffff', color: '#000000', border: '1px solid #ffffff',
  }
  if (variant === 'ghost') return {
    ...base, 
  }
  return { ...base, opacity: 0.3, cursor: 'not-allowed' }
}
