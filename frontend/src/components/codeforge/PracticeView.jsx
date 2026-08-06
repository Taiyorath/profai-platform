import { useState, useEffect, useRef } from "react";
import { RotateCcw, Play, Send, ChevronRight, Copy, Download, ArrowLeft, Sparkles, AlertTriangle, CheckCircle2, XCircle, Loader2, Terminal } from "lucide-react";
import Editor from "@monaco-editor/react";
import axios from "axios";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
const S = {
  bg: "#000000", bgCard: "#050505", bgElevated: "#0a0a0a",
  accent: "#ffffff", secondary: "#888888", teal: "#00ffcc", danger: "#ff3333", warn: "#ffcc00",
  text: "#ffffff", muted: "#444444", border: "#1a1a1a",
  fontSerif: "'EB Garamond', serif", fontSans: "'Inter', sans-serif"
};

const STARTER = {
  python: "def solve(nums, target):\n    # TODO: Implement optimized solution\n    return []",
  c: "#include <stdio.h>\nint main() {\n    return 0;\n}",
  java: "class Solution {\n    public static void main(String[] args) {\n    }\n}",
  javascript: "function solve(nums, target) {\n}"
};

function QuestionPanel({ question, prefs, onGenerate, generating }) {
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: S.bgCard, borderRight: `1px solid ${S.border}` }}>
      <div style={{ padding: "24px", borderBottom: `1px solid ${S.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontFamily: S.fontSerif, fontSize: 18, fontWeight: 400, margin: 0 }}>The Challenge.</h3>
        <button onClick={() => onGenerate()} disabled={generating} style={{ background: 'transparent', border: `1px solid ${S.border}`, color: S.accent, padding: "6px 12px", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', cursor: 'pointer' }}>
          {generating ? "SYNCING..." : "REGENERATE"}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 32 }}>
        {!question ? (
          <div style={{ textAlign: "center", color: S.muted, paddingTop: 40 }}>Initializing AI Session...</div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
              <span style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: S.muted, border: `1px solid ${S.border}`, padding: '4px 10px' }}>{prefs.difficulty}</span>
              <span style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: S.muted, border: `1px solid ${S.border}`, padding: '4px 10px' }}>{question.tags?.[0]}</span>
            </div>

            <h2 style={{ fontFamily: S.fontSerif, fontSize: 32, fontWeight: 400, color: S.text, marginBottom: 16 }}>{question.title}</h2>
            <p style={{ fontSize: 14, color: S.secondary, lineHeight: 1.7, marginBottom: 32, fontWeight: 300 }}>{question.description}</p>

            {question.examples?.map((ex, i) => (
              <div key={i} style={{ marginBottom: 24, borderLeft: `2px solid ${S.border}`, paddingLeft: 20 }}>
                <div style={{ fontSize: 9, color: S.muted, marginBottom: 8, letterSpacing: '0.1em' }}>EXAMPLE_{i + 1}</div>
                <div style={{ fontSize: 13, fontFamily: "'JetBrains Mono', monospace", color: S.secondary }}>Input: {ex.input}</div>
                <div style={{ fontSize: 13, fontFamily: "'JetBrains Mono', monospace", color: S.teal }}>Output: {ex.output}</div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function AIChatPanel({ question, code, language }) {
  const [messages, setMessages] = useState([{ role: "bot", text: "Systems online. How can I guide your implementation today?" }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const getHint = async () => {
    if (!question) return;
    setLoading(true);
    try {
      const res = await axios.post(`${BACKEND}/api/codeforge/hints/generate`, {
        problem_title: question.title, problem_description: question.description, user_code: code, hint_level: 1, language
      });
      setMessages(m => [...m, { role: "bot", text: res.data.hint }]);
    } catch {
      setMessages(m => [...m, { role: "bot", text: "Think about the space-time trade-offs of using a hash map here." }]);
    } finally { setLoading(false); }
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", background: S.bgCard, borderLeft: `1px solid ${S.border}` }}>
      <div style={{ padding: "24px", borderBottom: `1px solid ${S.border}`, fontFamily: S.fontSerif, fontSize: 18 }}>Consultant.</div>
      <div style={{ flex: 1, overflowY: "auto", padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "90%" }}>
            <div style={{ fontSize: 13, color: m.role === "user" ? S.secondary : S.text, lineHeight: 1.6, background: m.role === "user" ? S.bgElevated : "transparent", padding: m.role === "user" ? "12px" : "0", border: m.role === "user" ? `1px solid ${S.border}` : "none" }}>
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <div style={{ padding: "24px", borderTop: `1px solid ${S.border}`, display: "flex", gap: 12 }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && getHint()}
          placeholder="Inquire..." style={{ flex: 1, background: "transparent", border: "none", color: S.text, outline: "none", fontSize: 13 }} />
        <button onClick={getHint} style={{ background: "transparent", border: "none", color: S.accent, cursor: "pointer" }}><Send size={16} /></button>
      </div>
    </div>
  );
}

export default function PracticeView({ userState, onBack, onDashboard, onRoadmap }) {
  const { prefs } = userState;
  const [question, setQuestion] = useState(null);
  const [code, setCode] = useState(STARTER[prefs.language]);
  const [language, setLanguage] = useState(prefs.language);
  const [generating, setGenerating] = useState(false);
  const [results, setResults] = useState(null);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await axios.post(`${BACKEND}/api/codeforge/questions/generate`, { language, difficulty: prefs.difficulty, topic: prefs.topics[0], company: prefs.company });
      setQuestion(res.data);
      setCode(res.data.starter_code?.[language] || STARTER[language]);
    } catch (err) { console.error(err); } finally { setGenerating(false); }
  };

  useEffect(() => { handleGenerate(); }, []);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: S.bg, color: S.text, fontFamily: S.fontSans }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Inter:wght@300;400;700&family=JetBrains+Mono:wght@400&display=swap');`}</style>
      
      {/* Header */}
      <nav style={{ height: 64, borderBottom: `1px solid ${S.border}`, display: "flex", alignItems: "center", padding: "0 24px", gap: 32 }}>
        <button onClick={onBack} style={{ background: "transparent", border: "none", color: S.muted, cursor: "pointer" }}><ArrowLeft size={16} /></button>
        <span style={{ fontFamily: S.fontSerif, fontSize: 20 }}>CodeForge.</span>
        <div style={{ display: "flex", gap: 24 }}>
          {["DASHBOARD", "ROADMAP"].map(t => <button key={t} onClick={t === "DASHBOARD" ? onDashboard : onRoadmap} style={{ background: "transparent", border: "none", color: S.muted, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', cursor: "pointer" }}>{t}</button>)}
        </div>
      </nav>

      <div style={{ flex: 1, display: "grid", gridTemplateColumns: "320px 1fr 300px", overflow: "hidden" }}>
        <QuestionPanel question={question} prefs={prefs} onGenerate={handleGenerate} generating={generating} />
        
        {/* Editor Area */}
        <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "12px 24px", borderBottom: `1px solid ${S.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: S.bgCard }}>
            <span style={{ fontSize: 10, letterSpacing: '0.1em', color: S.muted, fontFamily: "'JetBrains Mono', monospace" }}>{language.toUpperCase()}</span>
            <div style={{ display: "flex", gap: 12 }}>
               <button style={{ background: '#fff', color: '#000', border: 'none', padding: "6px 16px", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', borderRadius: 2, cursor: 'pointer' }}>RUN</button>
               <button style={{ background: 'transparent', border: `1px solid ${S.border}`, color: '#fff', padding: "6px 16px", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', borderRadius: 2, cursor: 'pointer' }}>SUBMIT</button>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <Editor height="100%" language={language} value={code} onChange={v => setCode(v)} theme="vs-dark" options={{ fontSize: 14, fontFamily: "'JetBrains Mono', monospace", minimap: { enabled: false }, padding: { top: 20 } }} />
          </div>
          <div style={{ height: 160, background: S.bgCard, borderTop: `1px solid ${S.border}`, padding: 24 }}>
             <div style={{ fontSize: 10, color: S.muted, letterSpacing: '0.1em', marginBottom: 12 }}>CONSOLE_OUTPUT</div>
             <div style={{ fontSize: 13, color: S.secondary, fontFamily: "'JetBrains Mono', monospace" }}>No execution data available.</div>
          </div>
        </div>

        <AIChatPanel question={question} code={code} language={language} />
      </div>
    </div>
  );
}
