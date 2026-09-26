import { useState, useRef, useEffect } from 'react'
import ChatInput from './ChatInput'

const gestureLabel = {
  thinking: 'THINKING', excited: 'EXCITED', explaining: 'EXPLAINING', pointing: 'POINTING',
  confused: 'CONFUSED', celebrate: 'CELEBRATE', walking: 'TRANSITION', presenting: 'PRESENTING',
  shrugging: 'SHRUG', nodding: 'NODDING', shaking_head: 'SKEPTICAL',
  talking: 'TALKING', idle: 'IDLE'
}

export default function SlidePanel({
  script, currentSegmentIndex, currentVisual, sessionId, lectureEnded, onProfessorResponse, onSelectSegment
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
      <div style={{ padding: 'clamp(16px, 3vw, 32px) clamp(16px, 3vw, 32px) 0', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div style={{ width: 6, height: 6, background: '#ffffff', borderRadius: '50%' }} />
          <span style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#888' }}>
            Current Module
          </span>
        </div>
        <h2 style={{
          fontSize: 'clamp(18px, 3vw, 22px)', fontWeight: 300, margin: '0 0 16px 0', lineHeight: 1.2,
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
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '16px clamp(16px, 3vw, 32px) 24px' }}>
            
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

            {/* Transcript — auto-scrolling, showing structured Major/Minor topics & Extra Knowledge */}
            <div className="custom-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
              {script.segments?.map((seg, i) => {
                const isActive = i === currentSegmentIndex
                const isPast   = i < currentSegmentIndex

                // Determine if this segment introduces a new Major Topic
                const prevSeg = i > 0 ? script.segments[i - 1] : null
                const isNewMajor = !prevSeg || (seg.major_topic && seg.major_topic !== prevSeg.major_topic)

                return (
                  <div key={i}>
                    {/* Major Topic Section Header */}
                    {isNewMajor && seg.major_topic && (
                      <div style={{
                        marginTop: i === 0 ? 0 : 20,
                        marginBottom: 10,
                        padding: '10px 14px',
                        background: 'linear-gradient(90deg, rgba(0,240,255,0.08), rgba(0,0,0,0))',
                        borderLeft: '3px solid #00f0ff',
                        borderRadius: 2
                      }}>
                        <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#00f0ff', fontWeight: 800 }}>
                          MAJOR TOPIC
                        </div>
                        <h4 style={{ margin: '4px 0 0', fontSize: 13, fontWeight: 600, color: '#ffffff', letterSpacing: '-0.01em' }}>
                          {seg.major_topic}
                        </h4>
                      </div>
                    )}

                    {/* Slide Segment Item */}
                    <div
                      ref={isActive ? activeRef : null}
                      onClick={() => onSelectSegment && onSelectSegment(i)}
                      style={{
                        padding: '14px 12px',
                        borderBottom: '1px solid #141416',
                        transition: 'opacity 0.3s ease, background 0.3s ease, border-color 0.3s ease',
                        opacity: isActive ? 1 : isPast ? 0.5 : 0.65,
                        background: isActive ? 'rgba(0,240,255,0.04)' : 'transparent',
                        borderLeft: isActive ? '3px solid #00f0ff' : '3px solid transparent',
                        borderRadius: 2,
                        cursor: 'pointer',
                        marginBottom: 4
                      }}
                      title="Click to play this slide"
                    >
                      {/* Minor Topic Header */}
                      {seg.minor_topic && (
                        <div style={{
                          fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase',
                          color: isActive ? '#00f0ff' : '#71717A',
                          fontWeight: 600, marginBottom: 6
                        }}>
                          {seg.minor_topic}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        {/* Gesture Indicator */}
                        <span style={{
                          fontSize: 8, letterSpacing: '0.12em',
                          color: isActive ? '#00f0ff' : '#555',
                          marginTop: 3, flexShrink: 0, width: 62,
                          textTransform: 'uppercase', fontWeight: 700
                        }}>
                          {gestureLabel[seg.gesture] || 'TALK'}
                        </span>

                        <div style={{ flex: 1 }}>
                          <p style={{
                            color: isActive ? '#ffffff' : isPast ? '#9CA3AF' : '#D1D5DB',
                            fontSize: 13, lineHeight: 1.6, margin: 0, fontWeight: isActive ? 400 : 300,
                            fontFamily: "'Inter', sans-serif"
                          }}>
                            {seg.text}
                          </p>

                          {/* Extra Knowledge Card */}
                          {seg.extra_knowledge && (
                            <div style={{
                              marginTop: 10,
                              padding: '10px 12px',
                              background: isActive ? 'rgba(245, 158, 11, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                              border: isActive ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(255, 255, 255, 0.05)',
                              borderRadius: 4,
                              transition: 'all 0.25s ease'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                <span style={{ fontSize: 10 }}>💡</span>
                                <span style={{
                                  fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase',
                                  color: '#F59E0B', fontWeight: 700
                                }}>
                                  EXTRA KNOWLEDGE · BEYOND TEXTBOOK
                                </span>
                              </div>
                              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: '#E4E4E7', fontWeight: 300 }}>
                                {seg.extra_knowledge.replace(/^Industry Insight:\s*/i, '')}
                              </p>
                            </div>
                          )}

                          {/* Visual Notes Bullets */}
                          {seg.visual_notes && (
                            <div style={{ marginTop: 8, fontSize: 11, color: '#A1A1AA', lineHeight: 1.5 }}>
                              {seg.visual_notes.split('\n').map((bullet, bi) => (
                                <div key={bi} style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                                  <span style={{ color: '#00F0FF', fontSize: 11, lineHeight: 1.2 }}>›</span>
                                  <span>{bullet.replace(/^[-•*]\s*/, '')}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {isActive && (
                            <div style={{
                              color: '#00f0ff', fontSize: 9, marginTop: 8,
                              letterSpacing: '0.15em', textTransform: 'uppercase'
                            }}>
                              {seg.emotion?.toUpperCase()} · {seg.pace?.toUpperCase() || 'NORMAL'}
                            </div>
                          )}
                        </div>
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
