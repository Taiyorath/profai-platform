import React, { useState, useRef, useEffect } from "react";
import { Send, Sparkles, User, Bot, HelpCircle, Loader2 } from "lucide-react";
import axios from "axios";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

export default function InterviewChat() {
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hello! I'm your AI Interview Assistant. I've analyzed your resume and the questions. How can I help you prepare?" }
  ]);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isThinking) return;
    
    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsThinking(true);

    try {
      const res = await axios.post(`${BACKEND_URL}/api/skillgap/chat`, {
        message: input,
        context: messages.slice(-5) // Send last 5 messages for context
      });
      
      const botMsg = { 
        role: 'bot', 
        text: res.data.response 
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error("Chat failed:", err);
      setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I lost my connection to the AI engine. Please try again." }]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div style={{ 
      height: 'calc(100vh - 120px)', 
      display: 'flex', 
      flexDirection: 'column', 
      background: 'rgba(255, 255, 255, 0.01)', 
      border: '1px solid #222', 
      borderRadius: 12,
      overflow: 'hidden',
      position: 'sticky',
      top: 40
    }}>
      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.02)' }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#00F0FF', boxShadow: '0 0 10px #00F0FF' }} />
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#fff' }}>Interview Assistant</span>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef} 
        className="chat-messages"
        style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}
      >
        {messages.map((msg, i) => (
          <div key={i} style={{ display: 'flex', gap: 12, alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
            {msg.role === 'bot' && (
              <div style={{ minWidth: 28, height: 28, borderRadius: '50%', background: '#111', border: '1px solid #333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Bot size={14} color="#00F0FF" />
              </div>
            )}
            <div style={{ 
              padding: '12px 16px', 
              borderRadius: 12, 
              background: msg.role === 'user' ? '#fff' : 'rgba(255,255,255,0.03)',
              color: msg.role === 'user' ? '#000' : '#ccc',
              fontSize: 13,
              lineHeight: 1.5,
              border: msg.role === 'bot' ? '1px solid #222' : 'none'
            }}>
              {msg.text}
            </div>
            {msg.role === 'user' && (
              <div style={{ minWidth: 28, height: 28, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <User size={14} color="#000" />
              </div>
            )}
          </div>
        ))}
        {isThinking && (
          <div style={{ display: 'flex', gap: 12, alignSelf: 'flex-start' }}>
            <div style={{ minWidth: 28, height: 28, borderRadius: '50%', background: '#111', border: '1px solid #333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bot size={14} color="#00F0FF" />
            </div>
            <div style={{ padding: '12px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', color: '#666', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Loader2 size={14} className="spin" /> Assistant is thinking...
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div style={{ padding: '0 20px 12px 20px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['Give me a hint', 'Check my answer', 'Next question'].map(p => (
          <button 
            key={p} 
            onClick={() => setInput(p)}
            style={{ 
              background: 'transparent', border: '1px solid #333', color: '#666', 
              fontSize: 10, padding: '4px 10px', borderRadius: 20, cursor: 'pointer' 
            }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding: 20, borderTop: '1px solid #222', background: 'rgba(0,0,0,0.2)' }}>
        <div style={{ position: 'relative' }}>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask anything about the interview..."
            style={{ 
              width: '100%', background: '#111', border: '1px solid #333', borderRadius: 8, 
              padding: '12px 40px 12px 16px', color: '#fff', fontSize: 13, outline: 'none'
            }}
          />
          <button 
            onClick={handleSend}
            style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex' }}
          >
            <Send size={16} color={input.trim() ? '#fff' : '#444'} />
          </button>
        </div>
      </div>
      <style>{`
        .chat-messages::-webkit-scrollbar { width: 4px; }
        .chat-messages::-webkit-scrollbar-track { background: transparent; }
        .chat-messages::-webkit-scrollbar-thumb { background: #333; borderRadius: 10px; }
        .chat-messages::-webkit-scrollbar-thumb:hover { background: #444; }
      `}</style>
    </div>
  );
}
