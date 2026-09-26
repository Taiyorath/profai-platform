import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import ProfessorScene from "./ProfessorScene"
import SlidePanel from "./SlidePanel"

const synth = window.speechSynthesis

// ── Speech Sanitizer: Expands dates, times, slashes, underscores, and dots ────
// Guarantees speech synthesis speaks natural English and NEVER pronounces "dot", "underscore", or "slash"
export function cleanTextForSpeechSynthesis(rawText) {
  if (!rawText) return ""
  let text = String(rawText)

  // 1. Remove URLs and file extensions
  text = text.replace(/https?:\/\/\S+/gi, '')
  text = text.replace(/[\w\-./\\]+\.(png|jpg|jpeg|gif|svg|pdf|docx?|zip|tar|gz)/gi, '')

  // 2. Remove citations like [7], [12, 13], (Author et al., 2020)
  text = text.replace(/\[\d+(?:[–\-,]\s*\d+)*\]/g, '')
  text = text.replace(/\([A-Z][a-zA-Z]+(?:\s+et\s+al\.)?,?\s*\d{4}\)/g, '')

  // 3. Remove leading bullets, numbers, hyphens (e.g. "1.1 ", "1. ", "• ")
  text = text.replace(/^\s*\d+\.\d+\s*/, '')
  text = text.replace(/^\s*\d+\.\s*/, '')
  text = text.replace(/^[\s\d\.\-•*–—:]+/, '')

  // 4. Expand common tech / text slashes before generic slash removal
  text = text.replace(/\band\/or\b/gi, 'and or')
  text = text.replace(/\bw\/o\b/gi, 'without')
  text = text.replace(/\bw\/\b/gi, 'with')
  text = text.replace(/\bc\/o\b/gi, 'care of')
  text = text.replace(/\bclient\/server\b/gi, 'client server')
  text = text.replace(/\baudio\/video\b/gi, 'audio and video')
  text = text.replace(/\bread\/write\b/gi, 'read and write')
  text = text.replace(/\binput\/output\b/gi, 'input output')
  text = text.replace(/\b24\/7\b/gi, 'twenty-four seven')
  text = text.replace(/\bp2p\/sfu\b/gi, 'P2P or SFU')
  text = text.replace(/\bpeer\/mesh\b/gi, 'peer mesh')

  // 5. Expand Dates: YYYY-MM-DD or YYYY/MM/DD to "Month Day, Year"
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                  'August', 'September', 'October', 'November', 'December']

  text = text.replace(/\b(19\d\d|20\d\d)[-\/](0?[1-9]|1[0-2])[-\/](0?[1-9]|[12]\d|3[01])\b/g, (match, y, m, d) => {
    const monthName = months[parseInt(m, 10) - 1]
    const day = parseInt(d, 10)
    return `${monthName} ${day}, ${y}`
  })

  // Format: MM/DD/YYYY or DD/MM/YYYY
  text = text.replace(/\b(0?[1-9]|1[0-2])[-\/](0?[1-9]|[12]\d|3[01])[-\/](19\d\d|20\d\d)\b/g, (match, m, d, y) => {
    const monthName = months[parseInt(m, 10) - 1]
    const day = parseInt(d, 10)
    return `${monthName} ${day}, ${y}`
  })

  // Short date: MM/YYYY or MM/YY
  text = text.replace(/\b(0?[1-9]|1[0-2])\/(19\d\d|20\d\d)\b/g, (match, m, y) => {
    const monthName = months[parseInt(m, 10) - 1]
    return `${monthName} ${y}`
  })

  // 6. Replace remaining slashes between words with " or "
  text = text.replace(/([a-zA-Z0-9]+)\/([a-zA-Z0-9]+)/g, '$1 or $2')
  text = text.replace(/\//g, ' ')

  // 7. Replace ALL underscores with space so TTS never says "underscore"
  text = text.replace(/_+/g, ' ')

  // 8. Expand abbreviations with periods so TTS never says "dot"
  text = text.replace(/\be\.g\.,?\b/gi, 'for example, ')
  text = text.replace(/\bi\.e\.,?\b/gi, 'that is, ')
  text = text.replace(/\betc\.\b/gi, 'etcetera')
  text = text.replace(/\bvs\.\b/gi, 'versus')
  text = text.replace(/\bapprox\.\b/gi, 'approximately')
  text = text.replace(/\bdept\.\b/gi, 'department')
  text = text.replace(/\bfig\.\s*(\d+)/gi, 'Figure $1')
  text = text.replace(/\bsec\.\s*(\d+)/gi, 'Section $1')
  text = text.replace(/\bch\.\s*(\d+)/gi, 'Chapter $1')
  text = text.replace(/\bno\.\s*(\d+)/gi, 'number $1')

  // 9. Convert decimal numbers: 3.14 -> 3 point 14 (prevents "dot")
  text = text.replace(/(\d+)\.(\d+)/g, '$1 point $2')

  // 10. Ellipses to pause
  text = text.replace(/\.{2,}/g, ', ')

  // 11. Internal dots between letters (e.g. system.out)
  text = text.replace(/([a-zA-Z])\.([a-zA-Z])/g, '$1 $2')

  // 12. Hyphens and dashes to pause
  text = text.replace(/\s+-\s+/g, ', ')
  text = text.replace(/[—–]/g, ', ')

  // 13. Symbols to natural words
  text = text.replace(/@/g, ' at ')
  text = text.replace(/&/g, ' and ')
  text = text.replace(/%/g, ' percent ')
  text = text.replace(/\+/g, ' plus ')
  text = text.replace(/=/g, ' equals ')

  // 14. Remove brackets and markdown artifacts
  text = text.replace(/[*~`#^|\\<>{}[\]]/g, ' ')

  // 15. Clean spaces and ensure proper ending punctuation
  text = text.replace(/\s+/g, ' ').trim()
  if (text && !/[.!?]$/.test(text)) {
    text += '.'
  }

  return text
}

function speakUtterance(text, { rate = 1.0, pitch = 1.0, voice = null, onEnd, onBoundary, onError }) {
  synth.cancel()
  const sanitized = cleanTextForSpeechSynthesis(text)
  const u = new SpeechSynthesisUtterance(sanitized)
  u.lang = 'en-US'
  u.rate = rate
  u.pitch = pitch
  u.volume = 1

  if (voice) u.voice = voice
  else {
    const voices = synth.getVoices()
    u.voice = voices.find(v => v.name === 'Google US English') ||
              voices.find(v => v.name.includes('Google') && (v.name.includes('US') || v.lang === 'en-US')) ||
              voices.find(v => (v.lang || '').toLowerCase().replace('_', '-') === 'en-us') ||
              voices[0]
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
  const selectedVoiceRef = useRef(null)
  const qaModeRef = useRef(false)
  const qaSegsRef = useRef([])
  const qaIdxRef = useRef(0)

  // Critical guards to prevent slide-skipping avalanche when switching voice or pausing
  const slideTimeoutRef = useRef(null)
  const isSwitchingVoiceRef = useRef(false)

  // Use the script directly without shattering sentences on commas
  const scriptMemo = useMemo(() => {
    if (!script) return null
    return script
  }, [script])

  const segments = scriptMemo?.segments || []

  // Load Voices safely, keeping all previous voices while defaulting to US English
  useEffect(() => {
    const loadVoices = () => {
      const vList = window.speechSynthesis.getVoices()
      if (!vList || vList.length === 0) return

      // Popular expressive voice names from previous implementation
      const namesToFind = [
        'Samantha', 'Siri', 'Google UK English Female', 'Google US English', 
        'Tessa', 'Victoria', 'Moira', 'Karen', 'Microsoft Aria', 'Microsoft Jenny',
        'Microsoft David', 'Microsoft Zira', 'Alex', 'Fred', 'Amie'
      ]

      const curated = []
      // 1. Add known popular voices
      vList.forEach(v => {
        if (namesToFind.some(n => v.name.includes(n)) && (v.lang.startsWith('en') || !v.lang)) {
          if (!curated.find(c => c.name === v.name)) {
            curated.push(v)
          }
        }
      })

      // 2. Add all other English voices like previously
      vList.filter(v => v.lang.startsWith('en')).forEach(v => {
        if (!curated.find(c => c.name === v.name)) {
          curated.push(v)
        }
      })

      const finalVoices = curated.length > 0 ? curated : vList

      // Sort so Google US English is at the very top of the list as requested
      finalVoices.sort((a, b) => {
        const aIsGoogleUS = a.name === 'Google US English' || (a.name.includes('Google') && a.lang.startsWith('en-US'))
        const bIsGoogleUS = b.name === 'Google US English' || (b.name.includes('Google') && b.lang.startsWith('en-US'))
        if (aIsGoogleUS && !bIsGoogleUS) return -1
        if (!aIsGoogleUS && bIsGoogleUS) return 1
        return 0
      })

      setVoices(finalVoices)

      // Guarantee "Google US English" is selected as the default on open
      setSelectedVoiceURI(prev => {
        if (prev && finalVoices.some(v => v.voiceURI === prev)) return prev

        // Prioritize "Google US English"
        const defaultUS = finalVoices.find(v => v.name === 'Google US English' || (v.name.includes('Google') && (v.name.includes('US') || v.lang === 'en-US'))) ||
                          finalVoices.find(v => (v.lang || '').toLowerCase().replace('_', '-') === 'en-us') ||
                          finalVoices[0]

        if (defaultUS) {
          selectedVoiceRef.current = defaultUS
          return defaultUS.voiceURI
        }
        return ''
      })
    }

    loadVoices()
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = () => loadVoices()
    }

    return () => {
      if (slideTimeoutRef.current) clearTimeout(slideTimeoutRef.current)
      synth.cancel()
    }
  }, [])

  const getSelectedVoice = () => {
    if (selectedVoiceRef.current) return selectedVoiceRef.current
    if (selectedVoiceURI && voices.length > 0) {
      const found = voices.find(v => v.voiceURI === selectedVoiceURI)
      if (found) return found
    }
    const vList = (typeof window !== 'undefined' && window.speechSynthesis) ? window.speechSynthesis.getVoices() : []
    const googleUS = vList.find(v => v.name === 'Google US English') ||
                     vList.find(v => v.name.includes('Google') && (v.name.includes('US') || (v.lang && v.lang.startsWith('en-US')))) ||
                     vList.find(v => (v.lang || '').toLowerCase().replace('_', '-') === 'en-us') ||
                     vList[0]
    return googleUS || null
  }

  // Automatically start playback with Google US English voice when lecture opens
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!playingRef.current && segments && segments.length > 0) {
        isSwitchingVoiceRef.current = false
        setIsPlaying(true)
        setLectureEnded(false)
        playingRef.current = true
        speakSegment(0)
      }
    }, 600)
    return () => clearTimeout(timer)
  }, [segments.length])

  // Speak a slide segment with instantaneous voice override support
  const speakSegment = useCallback((idx, voiceOverride = null) => {
    if (!playingRef.current) return

    // Clear any pending advancement timeout
    if (slideTimeoutRef.current) {
      clearTimeout(slideTimeoutRef.current)
      slideTimeoutRef.current = null
    }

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

    const activeVoice = voiceOverride || getSelectedVoice()

    // Dynamic pace & pitch adjustment
    const baseRate = seg.pace === 'slow' ? 0.9 : seg.pace === 'fast' ? 1.05 : 0.96
    const rate = baseRate * playbackSpeedRef.current
    const pitch = seg.emotion === 'excited' ? 1.04 : seg.emotion === 'serious' ? 0.94 : 0.98

    isSwitchingVoiceRef.current = false

    speakUtterance(seg.text, {
      rate, pitch,
      voice: activeVoice,
      onEnd: () => {
        // If playback stopped or user is switching voice, DO NOT advance!
        if (!playingRef.current || isSwitchingVoiceRef.current) return
        const pause = (seg.pause_after || 0.4) * 1000
        slideTimeoutRef.current = setTimeout(() => {
          if (playingRef.current && !isSwitchingVoiceRef.current) {
            speakSegment(idx + 1)
          }
        }, pause)
      },
      onError: (event) => {
        // When synth.cancel() is called, Web Speech API fires error with 'canceled' or 'interrupted'.
        // DO NOT advance slide in this case!
        if (!playingRef.current || isSwitchingVoiceRef.current || event?.error === 'canceled' || event?.error === 'interrupted') {
          return
        }
        slideTimeoutRef.current = setTimeout(() => {
          if (playingRef.current && !isSwitchingVoiceRef.current) {
            speakSegment(idx + 1)
          }
        }, 300)
      }
    })
  }, [segments, voices, selectedVoiceURI])

  // Speak QA answer with voice override support
  const speakQA = useCallback((idx, voiceOverride = null) => {
    if (slideTimeoutRef.current) {
      clearTimeout(slideTimeoutRef.current)
      slideTimeoutRef.current = null
    }

    const segs = qaSegsRef.current
    if (idx >= segs.length) {
      qaModeRef.current = false
      setQaMode(false)
      setIsPlaying(false)
      setCurrentGesture("idle")
      return
    }

    qaIdxRef.current = idx
    const s = segs[idx]
    setCurrentGesture(s.gesture || "talking")
    setCurrentEmotion(s.emotion || "neutral")

    const activeVoice = voiceOverride || getSelectedVoice()
    isSwitchingVoiceRef.current = false

    speakUtterance(s.text, {
      rate: 0.96 * playbackSpeedRef.current,
      pitch: 0.98,
      voice: activeVoice,
      onEnd: () => {
        if (!qaModeRef.current || isSwitchingVoiceRef.current) return
        slideTimeoutRef.current = setTimeout(() => {
          if (qaModeRef.current && !isSwitchingVoiceRef.current) {
            speakQA(idx + 1)
          }
        }, (s.pause_after || 0.4) * 1000)
      },
      onError: (event) => {
        if (!qaModeRef.current || isSwitchingVoiceRef.current || event?.error === 'canceled' || event?.error === 'interrupted') {
          return
        }
        slideTimeoutRef.current = setTimeout(() => {
          if (qaModeRef.current && !isSwitchingVoiceRef.current) {
            speakQA(idx + 1)
          }
        }, 300)
      }
    })
  }, [voices, selectedVoiceURI])

  // Instant live voice switching: changes voice on the fly WITHOUT skipping slides
  const handleVoiceChange = (newURI) => {
    setSelectedVoiceURI(newURI)
    const newVoice = voices.find(v => v.voiceURI === newURI) || null
    selectedVoiceRef.current = newVoice

    if (isPlaying) {
      // 1. Mark that we are switching voices so onEnd/onError don't trigger rapid advancement
      isSwitchingVoiceRef.current = true

      // 2. Clear any pending slide advancement timeout
      if (slideTimeoutRef.current) {
        clearTimeout(slideTimeoutRef.current)
        slideTimeoutRef.current = null
      }

      // 3. Cancel active utterance
      synth.cancel()

      // 4. Immediately restart current segment with the new voice
      setTimeout(() => {
        if (qaModeRef.current) {
          isSwitchingVoiceRef.current = false
          speakQA(qaIdxRef.current, newVoice)
        } else if (playingRef.current) {
          isSwitchingVoiceRef.current = false
          speakSegment(idxRef.current, newVoice)
        }
      }, 50)
    }
  }

  const handlePlay = () => {
    if (qaMode) return
    isSwitchingVoiceRef.current = false
    setIsPlaying(true)
    setLectureEnded(false)
    playingRef.current = true
    speakSegment(idxRef.current)
  }

  const handlePause = () => {
    isSwitchingVoiceRef.current = true
    if (slideTimeoutRef.current) {
      clearTimeout(slideTimeoutRef.current)
      slideTimeoutRef.current = null
    }
    synth.cancel()
    setIsPlaying(false)
    setCurrentGesture("idle")
    playingRef.current = false
  }

  const handleRestart = () => {
    isSwitchingVoiceRef.current = true
    if (slideTimeoutRef.current) {
      clearTimeout(slideTimeoutRef.current)
      slideTimeoutRef.current = null
    }
    synth.cancel()
    idxRef.current = 0
    setCurrentIdx(0)
    setProgress(0)
    setLectureEnded(false)
    playingRef.current = true
    setIsPlaying(true)
    setCurrentGesture("idle")
    setTimeout(() => {
      isSwitchingVoiceRef.current = false
      speakSegment(0)
    }, 100)
  }

  const handleSelectSegment = (targetIdx) => {
    isSwitchingVoiceRef.current = true
    if (slideTimeoutRef.current) {
      clearTimeout(slideTimeoutRef.current)
      slideTimeoutRef.current = null
    }
    synth.cancel()
    idxRef.current = targetIdx
    setCurrentIdx(targetIdx)
    playingRef.current = true
    setIsPlaying(true)
    setTimeout(() => {
      isSwitchingVoiceRef.current = false
      speakSegment(targetIdx)
    }, 50)
  }

  const handleProfessorResponse = useCallback(({ script: qaScript }) => {
    const segs = qaScript?.segments || []
    if (!segs.length) return
    if (isPlaying) handlePause()

    qaSegsRef.current = segs
    qaIdxRef.current = 0
    qaModeRef.current = true
    setQaMode(true)
    setIsPlaying(true)

    const first = segs[0]
    setCurrentGesture(first.gesture || "talking")
    setCurrentEmotion(first.emotion || "neutral")

    speakQA(0)
  }, [isPlaying, speakQA])

  const currentSeg = segments[currentIdx]

  return (
    <div className="lecture-player-container" style={{
      background: '#000000', color: '#ffffff',
      overflow: 'hidden', fontFamily: "'Inter', sans-serif"
    }}>

      {/* ── LEFT: Cinematic 3D Scene ──────────────────────────────────────── */}
      <div className="lecture-scene-panel">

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
        <div className="lecture-top-bar" style={{
          position: 'absolute', top: 20, left: 20, right: 20, zIndex: 30,
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8
        }}>
          <h2 style={{ 
            fontSize: 11, fontWeight: 800, letterSpacing: '0.2em', margin: 0, color: '#A1A1AA' 
          }}>
            PROFAI / AI CORE
          </h2>
          
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {/* Speed Selector */}
            <div style={{
              background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '4px 8px',
              display: 'flex', alignItems: 'center', gap: 6
            }}>
              <span style={{ fontSize: 9, letterSpacing: '0.1em', color: '#71717A', textTransform: 'uppercase' }}>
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
                  fontSize: 11, fontWeight: 600, cursor: 'pointer', WebkitAppearance: 'none'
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
              border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, padding: '4px 10px',
              display: 'flex', alignItems: 'center', gap: 6
            }}>
              <span style={{ fontSize: 9, letterSpacing: '0.1em', color: '#71717A', textTransform: 'uppercase' }}>
                Voice
              </span>
              <select 
                value={selectedVoiceURI} 
                onChange={(e) => handleVoiceChange(e.target.value)}
                style={{
                  background: 'transparent', color: '#fff', border: 'none', outline: 'none', 
                  fontSize: 11, fontWeight: 500, cursor: 'pointer', WebkitAppearance: 'none'
                }}
              >
                {voices.map((v, i) => (
                  <option key={i} value={v.voiceURI} style={{ color: '#000' }}>
                    {v.name.replace('Microsoft ', '').replace('Google ', 'G-')} {v.lang.startsWith('en-US') ? '(US)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Status / State display */}
        {qaMode && (
          <div style={{
            position: 'absolute', top: 90, left: 20, zIndex: 20,
            color: '#00F0FF', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
            display: 'flex', alignItems: 'center', gap: 8,
            animation: 'pulse 2s ease-in-out infinite'
          }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#00F0FF' }} />
            PROCESSING TERMINAL QUERY...
          </div>
        )}

        {/* Minimal Subtitle Overlay with Major & Minor Topics */}
        {currentSeg && isPlaying && !qaMode && (
          <div style={{
            position: 'absolute', bottom: 100, left: 'clamp(16px, 4vw, 40px)', right: 'clamp(16px, 4vw, 40px)', zIndex: 20,
            background: 'linear-gradient(to right, rgba(0,0,0,0.92), rgba(0,0,0,0.85) 50%, rgba(0,0,0,0.96) 100%)',
            padding: '16px 20px', borderLeft: '3px solid #00F0FF', borderRadius: 4, backdropFilter: 'blur(12px)'
          }}>
            {/* Major & Minor Topic Header */}
            {currentSeg.major_topic && (
              <div style={{ 
                display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6,
                fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 6 
              }}>
                <span style={{ color: '#00F0FF', fontWeight: 700 }}>
                  {currentSeg.major_topic}
                </span>
                {currentSeg.minor_topic && (
                  <>
                    <span style={{ color: '#666' }}>›</span>
                    <span style={{ color: '#E4E4E7', fontWeight: 600 }}>
                      {currentSeg.minor_topic}
                    </span>
                  </>
                )}
              </div>
            )}

            <p style={{
              color: '#ffffff', fontSize: 'clamp(15px, 2.5vw, 21px)', fontWeight: 300,
              lineHeight: 1.45, margin: 0, fontFamily: "'EB Garamond', serif", fontStyle: 'italic'
            }}>
              "{currentSeg.text}"
            </p>

            {/* Extra Knowledge Badge in Subtitle */}
            {currentSeg.extra_knowledge && (
              <div style={{
                marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)',
                display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 11, color: '#D4D4D8'
              }}>
                <span style={{ color: '#F59E0B', fontWeight: 700, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', flexShrink: 0 }}>
                  💡 EXTRA KNOWLEDGE:
                </span>
                <span style={{ lineHeight: 1.4, fontWeight: 300 }}>
                  {currentSeg.extra_knowledge.replace(/^Industry Insight:\s*/i, '')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Minimalist Controls */}
        <div className="lecture-controls" style={{
          position: 'absolute', bottom: 20, left: 'clamp(16px, 4vw, 40px)', right: 'clamp(16px, 4vw, 40px)', zIndex: 20,
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16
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
          <div style={{ flex: '1 1 120px', height: 1, background: 'rgba(255,255,255,0.2)', position: 'relative' }}>
            <div style={{
              position: 'absolute', top: 0, left: 0, height: '100%', 
              background: '#ffffff', width: `${progress}%`, transition: 'width 0.4s ease'
            }} />
          </div>
          <span style={{ color: '#71717A', fontSize: 10, letterSpacing: '0.1em' }}>
            {String(currentIdx + 1).padStart(2, '0')} / {String(segments.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      {/* ── RIGHT: Slide Panel ──────────────────────────────────────── */}
      <div className="lecture-slide-panel">
        <SlidePanel
          script={scriptMemo}
          currentSegmentIndex={currentIdx}
          currentVisual={currentVisual}
          sessionId={sessionId}
          lectureEnded={lectureEnded}
          onProfessorResponse={handleProfessorResponse}
          onSelectSegment={handleSelectSegment}
        />
      </div>

      <style>{`
        @keyframes pulse {
          0%,100% { opacity:1; }
          50% { opacity:0.4; }
        }
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;700;800&display=swap');

        .lecture-player-container {
          display: flex;
          height: 100vh;
        }
        .lecture-scene-panel {
          width: 55%;
          position: relative;
          overflow: hidden;
        }
        .lecture-slide-panel {
          width: 45%;
          border-left: 1px solid rgba(255,255,255,0.1);
          background: #09090B;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        @media (max-width: 900px) {
          .lecture-player-container {
            flex-direction: column !important;
            height: 100vh !important;
            overflow-y: auto !important;
          }
          .lecture-scene-panel {
            width: 100% !important;
            height: 42vh !important;
            min-height: 250px !important;
          }
          .lecture-slide-panel {
            width: 100% !important;
            height: 58vh !important;
            min-height: 350px !important;
            border-left: none !important;
            border-top: 1px solid rgba(255,255,255,0.1) !important;
          }
        }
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
