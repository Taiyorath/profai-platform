import { useState, useRef, useEffect } from 'react'
import axios from 'axios'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'

export default function ChatInput({ sessionId, onProfessorResponse }) {
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [history])

  const handleAsk = async () => {
    const q = question.trim()
    if (!q || loading || !sessionId) return

    setQuestion('')
    setError(null)
    setLoading(true)

    const userMsg = { role: 'user', text: q, id: Date.now() }
    setHistory(h => [...h, userMsg])

    try {
      const res = await axios.post(`${BACKEND_URL}/ask`, {
        session_id: sessionId,
        question: q,
        language: 'en'
      })

      const { script, audio_url } = res.data
      const segments = script?.segments || []
      const answerText = segments.map(s => s.text).join(' ')
      const firstSeg = segments[0] || {}

      const extraKnowledge = segments.find(s => s.extra_knowledge)?.extra_knowledge || null

      setHistory(h => [...h, {
        role: 'professor',
        text: answerText,
        extra_knowledge: extraKnowledge,
        gesture: firstSeg.gesture || 'talking',
        emotion: firstSeg.emotion || 'neutral',
        id: Date.now()
      }])

      if (onProfessorResponse) {
        onProfessorResponse({ script })
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.message
      setError(msg)
      setHistory(h => [...h, {
        role: 'professor',
        text: `Error processing query: ${msg}`,
        gesture: 'confused',
        emotion: 'serious',
        id: Date.now()
      }])
    } finally {
      setLoading(false)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleAsk()
    }
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: '#000', fontFamily: "'Inter', sans-serif"
    }}>
      {/* Messages Area */}
      <div className="custom-scroll" style={{
        flex: 1, overflowY: 'auto', padding: '32px',
        display: 'flex', flexDirection: 'column', gap: 24
      }}>
        {history.length === 0 && (
          <div style={{ textAlign: 'left', color: '#555', marginTop: 16 }}>
            <p style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 8 }}>
              Terminal Active
            </p>
            <p style={{ fontSize: 13, lineHeight: 1.6, fontWeight: 300, color: '#888' }}>
              Input queries regarding the current databank. <br/>
              The system will compute and synthesize a response sequentially.
            </p>
          </div>
        )}

        {history.map(msg => (
          <div key={msg.id} style={{
            display: 'flex', flexDirection: 'column',
            alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start'
          }}>
            <span style={{ 
              fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', 
              color: msg.role === 'user' ? '#888' : '#00f0ff',
              marginBottom: 6 
            }}>
              {msg.role === 'user' ? 'GUEST_OVERRIDE' : 'SYSTEM_NODE'}
            </span>

            <div style={{
              maxWidth: '85%',
              padding: '16px',
              border: msg.role === 'user' ? '1px solid #333' : '1px solid rgba(0,240,255,0.2)',
              background: msg.role === 'user' ? '#0a0a0a' : 'rgba(0,240,255,0.02)',
              borderRadius: 2
            }}>
              <p style={{
                color: msg.role === 'user' ? '#ccc' : '#fff', 
                fontSize: 13, lineHeight: 1.6, margin: 0, fontWeight: 300,
                fontFamily: msg.role === 'user' ? "'Inter', sans-serif" : "'EB Garamond', serif"
              }}>
                {msg.text}
              </p>
              {msg.extra_knowledge && (
                <div style={{
                  marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)',
                  display: 'flex', gap: 6, alignItems: 'flex-start', fontSize: 11, color: '#F59E0B'
                }}>
                  <span style={{ fontWeight: 700, flexShrink: 0 }}>💡 INSIGHT:</span>
                  <span style={{ color: '#E4E4E7', lineHeight: 1.4, fontWeight: 300 }}>
                    {msg.extra_knowledge.replace(/^Industry Insight:\s*/i, '')}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{ fontSize: 9, letterSpacing: '0.15em', color: '#00f0ff', marginBottom: 6 }}>
              SYSTEM_NODE
            </span>
            <div style={{
              padding: '16px', border: '1px solid rgba(0,240,255,0.2)',
              background: 'rgba(0,240,255,0.02)', borderRadius: 2,
              display: 'flex', gap: 6, alignItems: 'center'
            }}>
              <div className="blinking-cursor" style={{ width: 8, height: 12, background: '#00f0ff' }} />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div style={{
        padding: '24px 32px', borderTop: '1px solid #111', background: '#050505',
        display: 'flex', gap: 12, alignItems: 'center'
      }}>
        <input
          ref={inputRef}
          value={question}
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={handleKey}
          placeholder={sessionId ? 'TYPE COMMAND...' : 'AWAITING DATABANK...'}
          disabled={!sessionId || loading}
          style={{
            flex: 1, background: 'transparent',
            border: 'none', borderBottom: '1px solid #333',
            padding: '8px 0', color: '#fff', fontSize: 13, outline: 'none',
            letterSpacing: '0.05em', borderRadius: 0, fontWeight: 300,
            opacity: !sessionId ? 0.4 : 1, transition: 'border 0.3s ease'
          }}
          onFocus={e => e.target.style.borderColor = '#00f0ff'}
          onBlur={e => e.target.style.borderColor = '#333'}
        />

        <button
          onClick={handleAsk}
          disabled={!question.trim() || loading || !sessionId}
          style={{
            border: '1px solid #333', background: question.trim() ? '#fff' : 'transparent',
            color: question.trim() ? '#000' : '#555',
            padding: '10px 24px', fontSize: 10, letterSpacing: '0.1em', fontWeight: 700,
            cursor: question.trim() && !loading ? 'pointer' : 'default',
            transition: 'all 0.3s ease', borderRadius: 2
          }}
        >
          {loading ? 'WAIT' : 'EXECUTE'}
        </button>
      </div>

      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 2px; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #333; }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        .blinking-cursor { animation: blink 1s step-end infinite; }
      `}</style>
    </div>
  )
}
