import { useState, useRef, useEffect } from 'react'
import ChatInput from './ChatInput'

const gestureLabel = {
  thinking: 'THINKING', excited: 'EXCITED', explaining: 'EXPLAINING', pointing: 'POINTING',
  confused: 'CONFUSED', celebrate: 'CELEBRATE', walking: 'TRANSITION', presenting: 'PRESENTING',
  shrugging: 'SHRUG', nodding: 'NODDING', shaking_head: 'SKEPTICAL',
  talking: 'TALKING', idle: 'IDLE'
}

export default function SlidePanel({
  script, currentSegmentIndex, currentVisual, sessionId, lectureEnded, onProfessorResponse
}) {
  const [activeTab, setActiveTab] = useState('slides')
  const activeRef = useRef(null)

  // Auto-scroll so the currently spoken segment is always visible
  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [currentSegmentIndex])

  if (!script) return null

  const Tab = ({ id, label }) => (
    <button
      onClick={() => setActiveTab(id)}
      style={{
        flex: 1, padding: '16px 0', border: 'none', cursor: 'pointer',
        background: 'transparent', fontSize: 11, fontWeight: 700,
        letterSpacing: '0.2em', textTransform: 'uppercase',
        color: activeTab === id ? '#ffffff' : '#555555',
        borderBottom: activeTab === id ? '1px solid #ffffff' : '1px solid rgba(255,255,255,0.1)',
        transition: 'color 0.3s ease, border-color 0.3s ease',
        fontFamily: "'Inter', sans-serif"
      }}
    >
      {label}
    </button>
  )

  return (
    <div style={{
      height: '100%', background: '#000000', color: '#ffffff',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
      fontFamily: "'Inter', sans-serif"
    }}>
      {/* Header */}
      <div style={{ padding: '32px 32px 0', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div style={{ width: 6, height: 6, background: '#ffffff', borderRadius: '50%' }} />
          <span style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#888' }}>
            Current Module
          </span>
        </div>
        <h2 style={{
          fontSize: 22, fontWeight: 300, margin: '0 0 16px 0', lineHeight: 1.2,
          fontFamily: "'EB Garamond', serif", letterSpacing: '-0.02em'
        }}>
          {script.title}
        </h2>
        
        <div style={{ display: 'flex', width: '100%' }}>
          <Tab id="slides" label="Slides" />
          <Tab id="quiz"   label="Evaluation" />
          <Tab id="chat"   label="Terminal" />
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

        {/* SLIDES TAB */}
        {activeTab === 'slides' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '16px 32px 24px' }}>
            
            {/* Visual Feed — only shown when there is content */}
            {currentVisual && (
              <div style={{
                background: '#0a0a0a', border: '1px solid rgba(0,240,255,0.3)',
                padding: '20px 24px', marginBottom: 16, flexShrink: 0,
                position: 'relative', overflow: 'hidden'
              }}>
                <div style={{
                  position: 'absolute', top: 0, right: 0, width: '60%', height: '100%',
                  background: 'linear-gradient(90deg, transparent, rgba(0,255,255,0.03))',
                  pointerEvents: 'none'
                }}/>
                <p style={{ color: '#00f0ff', fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', margin: '0 0 6px 0' }}>
                  VISUAL REFERENCE
                </p>
                <p style={{ color: '#ffffff', fontSize: 13, fontWeight: 300, margin: 0 }}>
                  {currentVisual}
                </p>
              </div>
            )}

            {/* Transcript — auto-scrolling, showing exactly what is being spoken */}
            <div className="custom-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
              {script.segments?.map((seg, i) => {
                const isActive = i === currentSegmentIndex
                const isPast   = i < currentSegmentIndex

                return (
                  <div
                    key={i}
                    ref={isActive ? activeRef : null}
                    style={{
                      padding: '14px 0',
                      borderBottom: '1px solid #111',
                      transition: 'opacity 0.3s ease, background 0.3s ease',
                      opacity: isActive ? 1 : isPast ? 0.28 : 0.5,
                      background: isActive ? 'rgba(0,240,255,0.04)' : 'transparent',
                      paddingLeft: isActive ? 12 : 0,
                      borderLeft: isActive ? '2px solid #00f0ff' : '2px solid transparent',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                      {/* Gesture indicator */}
                      <span style={{
                        fontSize: 9, letterSpacing: '0.12em',
                        color: isActive ? '#00f0ff' : '#444',
                        marginTop: 3, flexShrink: 0, width: 60,
                        textTransform: 'uppercase', fontWeight: 700
                      }}>
                        {gestureLabel[seg.gesture] || 'TALK'}
                      </span>

                      <div style={{ flex: 1 }}>
                        <p style={{
                          color: isActive ? '#ffffff' : isPast ? '#666' : '#aaa',
                          fontSize: 13, lineHeight: 1.65, margin: 0, fontWeight: isActive ? 400 : 300,
                          // Fix: use textDecorationLine instead of shorthand textDecoration
                          textDecorationLine: isPast ? 'line-through' : 'none',
                          textDecorationColor: '#555',
                        }}>
                          {seg.text}
                        </p>
                        {isActive && (
                          <p style={{
                            color: '#00f0ff', fontSize: 9, marginTop: 6,
                            letterSpacing: '0.15em', textTransform: 'uppercase'
                          }}>
                            {seg.emotion?.toUpperCase()} · {seg.pace?.toUpperCase() || 'NORMAL'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              {/* Spacer at bottom so last items can scroll to center */}
              <div style={{ height: 120, flexShrink: 0 }} />
            </div>
          </div>
        )}

        {/* QUIZ TAB */}
        {activeTab === 'quiz' && (
          <QuizSection lectureEnded={lectureEnded} quizQuestion={script.quiz_question} />
        )}

        {/* CHAT TAB */}
        {activeTab === 'chat' && (
          <ChatInput sessionId={sessionId} onProfessorResponse={onProfessorResponse} />
        )}
      </div>

      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 2px; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #222; }
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,300;0,400;1,400&family=Inter:wght@300;400;500;700;800&display=swap');
      `}</style>
    </div>
  )
}

// ── Quiz sub-component with working Transmit ──────────────────────────────────
function QuizSection({ lectureEnded, quizQuestion }) {
  const [answer, setAnswer] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (!lectureEnded) {
    return (
      <div style={{ padding: '32px', color: '#555', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        Evaluation locked until lecture completes.
      </div>
    )
  }

  if (submitted) {
    return (
      <div style={{ padding: '32px' }}>
        <div style={{ borderLeft: '2px solid #00f0ff', paddingLeft: 20, marginBottom: 24 }}>
          <p style={{ color: '#00f0ff', fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', margin: '0 0 8px' }}>
            RESPONSE TRANSMITTED ✓
          </p>
          <p style={{ color: '#ccc', fontSize: 14, fontWeight: 300, lineHeight: 1.6, margin: 0 }}>
            {answer}
          </p>
        </div>
        <button
          onClick={() => { setSubmitted(false); setAnswer('') }}
          style={{
            background: 'transparent', color: '#888', border: '1px solid #333',
            padding: '10px 20px', fontSize: 10, letterSpacing: '0.1em',
            cursor: 'pointer', textTransform: 'uppercase'
          }}
        >
          RETRY
        </button>
      </div>
    )
  }

  return (
    <div style={{ padding: '32px', display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box' }}>
      <p style={{ color: '#888', fontSize: 9, letterSpacing: '0.2em', marginBottom: 12, textTransform: 'uppercase', margin: '0 0 12px' }}>
        SYSTEM INQUIRY
      </p>
      <p style={{ fontSize: 16, fontWeight: 300, lineHeight: 1.6, marginBottom: 24, color: '#fff' }}>
        {quizQuestion}
      </p>
      <textarea
        value={answer}
        onChange={e => setAnswer(e.target.value)}
        placeholder="TYPE YOUR RESPONSE..."
        rows={5}
        style={{
          background: 'transparent', border: '1px solid #333',
          color: '#fff', padding: 16, fontSize: 13, outline: 'none',
          fontFamily: "'Inter', sans-serif", boxSizing: 'border-box',
          resize: 'vertical', width: '100%', transition: 'border 0.2s ease'
        }}
        onFocus={e => e.target.style.borderColor = '#00f0ff'}
        onBlur={e => e.target.style.borderColor = '#333'}
      />
      <button
        onClick={() => { if (answer.trim()) setSubmitted(true) }}
        disabled={!answer.trim()}
        style={{
          marginTop: 16, background: answer.trim() ? '#fff' : 'transparent',
          color: answer.trim() ? '#000' : '#555',
          border: '1px solid ' + (answer.trim() ? '#fff' : '#333'),
          padding: '14px 28px', fontSize: 11, fontWeight: 700, letterSpacing: '0.15em',
          cursor: answer.trim() ? 'pointer' : 'not-allowed',
          transition: 'all 0.2s ease', textTransform: 'uppercase'
        }}
      >
        TRANSMIT
      </button>
    </div>
  )
}
