import { useState, useEffect, useRef } from "react";
import { 
  Play, Send, ArrowLeft, CheckCircle2, XCircle, AlertTriangle, 
  Loader2, Terminal, Eye, Sparkles, RefreshCw, Check, Copy, CornerDownLeft,
  BookOpen, Code2, Bot
} from "lucide-react";
import Editor from "@monaco-editor/react";
import axios from "axios";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
const S = {
  bg: "#000000", bgCard: "#050505", bgElevated: "#0a0a0a",
  accent: "#ffffff", secondary: "#888888", teal: "#00ffcc", danger: "#ff4444", warn: "#ffbb00",
  text: "#ffffff", muted: "#555555", border: "#1a1a1a", borderLight: "#262626",
  fontSerif: "'EB Garamond', serif", fontSans: "'Inter', sans-serif", fontMono: "'JetBrains Mono', monospace"
};

const STARTER = {
  python: "def solution(nums):\n    # Write your solution here\n    pass",
  c: "#include <stdio.h>\n\nint solution(int* nums, int n) {\n    return 0;\n}",
  java: "class Solution {\n    public int solution(int[] nums) {\n        return 0;\n    }\n}",
  javascript: "function solution(nums) {\n    return 0;\n}"
};

function QuestionPanel({ question, prefs, onGenerate, generating, className = "" }) {
  return (
    <div className={className} style={{ height: "100%", display: "flex", flexDirection: "column", background: S.bgCard, borderRight: `1px solid ${S.border}` }}>
      <div style={{ padding: "20px 24px", borderBottom: `1px solid ${S.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontFamily: S.fontSerif, fontSize: 18, fontWeight: 400, margin: 0 }}>The Challenge.</h3>
        <button 
          onClick={() => onGenerate()} 
          disabled={generating} 
          style={{ 
            background: generating ? 'rgba(0,255,204,0.06)' : 'transparent', 
            border: `1px solid ${generating ? S.teal : S.border}`, 
            color: generating ? S.teal : S.accent, 
            padding: "6px 12px", 
            fontSize: 10, 
            fontWeight: 700, 
            letterSpacing: '0.1em', 
            cursor: generating ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'all 0.2s',
            borderRadius: 2
          }}
          onMouseOver={(e) => { if (!generating) { e.currentTarget.style.borderColor = S.teal; e.currentTarget.style.color = S.teal; } }}
          onMouseOut={(e) => { if (!generating) { e.currentTarget.style.borderColor = S.border; e.currentTarget.style.color = S.accent; } }}
        >
          {generating ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          {generating ? "GENERATING..." : "REGENERATE"}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
        {!question ? (
          <div style={{ textAlign: "center", color: S.muted, paddingTop: 40, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <Loader2 size={24} className="animate-spin" style={{ color: S.teal }} />
            <span style={{ fontSize: 12, letterSpacing: '0.1em' }}>ARCHITECTING INTERVIEW CHALLENGE...</span>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
              <span style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: S.teal, border: `1px solid rgba(0,255,204,0.3)`, padding: '3px 8px', background: 'rgba(0,255,204,0.04)' }}>
                {prefs?.difficulty || "MEDIUM"}
              </span>
              {question.tags?.[0] && (
                <span style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: S.secondary, border: `1px solid ${S.border}`, padding: '3px 8px' }}>
                  {question.tags[0]}
                </span>
              )}
            </div>

            <h2 style={{ fontFamily: S.fontSerif, fontSize: 28, fontWeight: 400, color: S.text, marginBottom: 16, lineHeight: 1.2 }}>
              {question.title}
            </h2>
            <p style={{ fontSize: 13, color: S.secondary, lineHeight: 1.7, marginBottom: 28, fontWeight: 300 }}>
              {question.description}
            </p>

            {question.examples?.map((ex, i) => (
              <div key={i} style={{ marginBottom: 20, borderLeft: `2px solid ${S.teal}`, paddingLeft: 16, background: "rgba(255,255,255,0.01)", padding: "12px 16px" }}>
                <div style={{ fontSize: 9, color: S.muted, marginBottom: 6, letterSpacing: '0.1em', fontWeight: 700 }}>
                  EXAMPLE_{i + 1}
                </div>
                <div style={{ fontSize: 12, fontFamily: S.fontMono, color: S.secondary, marginBottom: 4 }}>
                  <span style={{ color: S.muted }}>Input: </span>{ex.input}
                </div>
                <div style={{ fontSize: 12, fontFamily: S.fontMono, color: S.teal }}>
                  <span style={{ color: S.muted }}>Output: </span>{ex.output}
                </div>
                {ex.explanation && (
                  <div style={{ fontSize: 11, color: S.muted, marginTop: 6, lineHeight: 1.4 }}>
                    {ex.explanation}
                  </div>
                )}
              </div>
            ))}

            {question.constraints && question.constraints.length > 0 && (
              <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${S.border}` }}>
                <div style={{ fontSize: 9, color: S.muted, letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 8, fontWeight: 700 }}>
                  CONSTRAINTS
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12, color: S.secondary, lineHeight: 1.6 }}>
                  {question.constraints.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function CodeBlock({ codeString, lang = "python", onInsert }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{
      margin: "10px 0",
      background: "#080808",
      border: `1px solid ${S.borderLight}`,
      borderRadius: 4,
      overflow: "hidden"
    }}>
      {/* Code Header Bar */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "6px 12px",
        background: "rgba(255,255,255,0.03)",
        borderBottom: `1px solid ${S.border}`,
        fontSize: 10,
        fontFamily: S.fontMono,
        color: S.muted,
        letterSpacing: "0.08em"
      }}>
        <span>{(lang || "CODE").toUpperCase()}</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {onInsert && (
            <button
              onClick={() => onInsert(codeString)}
              style={{
                background: "transparent",
                border: "none",
                color: S.teal,
                fontSize: 10,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "2px 6px",
                borderRadius: 2,
                transition: "all 0.2s"
              }}
              title="Apply directly into your code editor"
              onMouseOver={e => e.currentTarget.style.background = "rgba(0,255,204,0.1)"}
              onMouseOut={e => e.currentTarget.style.background = "transparent"}
            >
              <CornerDownLeft size={11} /> Apply to Editor
            </button>
          )}
          <button
            onClick={handleCopy}
            style={{
              background: copied ? "rgba(0,255,204,0.15)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${copied ? S.teal : S.border}`,
              color: copied ? S.teal : "#ffffff",
              fontSize: 10,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              padding: "3px 8px",
              borderRadius: 3,
              fontWeight: 500,
              transition: "all 0.2s"
            }}
          >
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? "Copied!" : "Copy Code"}
          </button>
        </div>
      </div>

      {/* Code Area */}
      <pre style={{
        margin: 0,
        padding: "12px 14px",
        fontFamily: S.fontMono,
        fontSize: 11.5,
        lineHeight: 1.55,
        color: "#e2e8f0",
        overflowX: "auto",
        maxHeight: "360px",
        overflowY: "auto",
        whiteSpace: "pre"
      }}>
        <code>{codeString}</code>
      </pre>
    </div>
  );
}

function renderInlineMarkdown(text) {
  const parts = [];
  let remaining = text;
  let key = 0;
  const inlineRegex = /(\*\*([^*]+)\*\*|`([^`]+)`)/;

  while (remaining) {
    const match = inlineRegex.exec(remaining);
    if (!match) {
      parts.push(remaining);
      break;
    }
    const before = remaining.slice(0, match.index);
    if (before) parts.push(before);

    if (match[0].startsWith("**")) {
      parts.push(
        <strong key={key++} style={{ color: "#ffffff", fontWeight: 600 }}>
          {match[2]}
        </strong>
      );
    } else if (match[0].startsWith("`")) {
      parts.push(
        <code 
          key={key++} 
          style={{ 
            background: "rgba(255,255,255,0.08)", 
            padding: "1px 5px", 
            borderRadius: 3, 
            fontFamily: S.fontMono, 
            fontSize: 11,
            color: S.teal 
          }}
        >
          {match[3]}
        </code>
      );
    }
    remaining = remaining.slice(match.index + match[0].length);
  }
  return parts;
}

function FormattedMessage({ text, onInsertCode }) {
  if (!text) return null;

  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  const elements = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(text)) !== null) {
    const textBefore = text.slice(lastIndex, match.index);
    if (textBefore) {
      elements.push({ type: "text", content: textBefore });
    }
    const lang = match[1] || "python";
    const codeContent = match[2];
    elements.push({ type: "code", lang, content: codeContent });
    lastIndex = match.index + match[0].length;
  }

  const textAfter = text.slice(lastIndex);
  if (textAfter) {
    elements.push({ type: "text", content: textAfter });
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {elements.map((el, i) => {
        if (el.type === "code") {
          return (
            <CodeBlock 
              key={i} 
              codeString={el.content.trim()} 
              lang={el.lang} 
              onInsert={onInsertCode} 
            />
          );
        }

        const lines = el.content.split("\n");
        return (
          <div key={i} style={{ lineHeight: 1.6, fontSize: 12.5 }}>
            {lines.map((line, lIdx) => (
              <span key={lIdx}>
                {renderInlineMarkdown(line)}
                {lIdx < lines.length - 1 && <br />}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function AIChatPanel({ question, code, setCode, language, results, className = "" }) {
  const [messages, setMessages] = useState([
    { 
      role: "bot", 
      text: "Systems online. I am synced with your live editor screen. How can I guide your implementation for this challenge?" 
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatBottomRef = useRef(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (question?.title) {
      setMessages([
        {
          role: "bot",
          text: `Systems online. I am synced with your live editor screen for **${question.title}**. How can I guide your implementation for this challenge?`
        }
      ]);
    }
  }, [question?.title]);

  const sendMessage = async (userText) => {
    const textToSend = userText || input;
    if (!textToSend.trim() || loading || !question) return;

    const newMessages = [...messages, { role: "user", text: textToSend }];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await axios.post(`${BACKEND}/api/codeforge/consultant/chat`, {
        problem_title: question.title,
        problem_description: question.description,
        user_code: code,
        user_message: textToSend,
        chat_history: newMessages.slice(-6),
        language,
        test_results: results,
        examples: question.examples || [],
        constraints: question.constraints || []
      });

      setMessages(prev => [...prev, { role: "bot", text: res.data.response }]);
    } catch (err) {
      console.error("Consultant chat error:", err);
      setMessages(prev => [
        ...prev, 
        { 
          role: "bot", 
          text: "I am viewing your editor. For this problem, focus on verifying your boundary checks and the current data structure logic. Click RUN to see where tests might fail." 
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    { label: "💡 Next line hint", prompt: "What is the exact next line of code or logic I should write based on my current code on screen?" },
    { label: "🔍 Review my code", prompt: "Can you review my current implementation on screen and tell me if I am on the right track?" },
    { label: "⚠️ Explain failing tests", prompt: "Looking at my code and the test results, why did my solution fail or what edge case am I missing?" }
  ];

  return (
    <div className={className} style={{ 
      height: "100%", 
      maxHeight: "100%",
      minHeight: 0,
      display: "flex", 
      flexDirection: "column", 
      background: S.bgCard, 
      borderLeft: `1px solid ${S.border}`,
      overflow: "hidden" 
    }}>
      {/* Consultant Header */}
      <div style={{ 
        padding: "16px 20px", 
        borderBottom: `1px solid ${S.border}`, 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        flexShrink: 0
      }}>
        <div>
          <div style={{ fontFamily: S.fontSerif, fontSize: 18, fontWeight: 400 }}>Consultant.</div>
          <div style={{ fontSize: 9, color: S.muted, letterSpacing: '0.1em' }}>PAIR PROGRAMMING AI</div>
        </div>
        <div style={{ 
          display: "flex", alignItems: "center", gap: 6, 
          padding: "4px 8px", background: "rgba(0,255,204,0.06)", 
          border: "1px solid rgba(0,255,204,0.2)", borderRadius: 3 
        }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: S.teal, boxShadow: "0 0 8px #00ffcc" }} />
          <span style={{ fontSize: 9, color: S.teal, letterSpacing: "0.1em", fontWeight: 700 }}>LIVE SCREEN SYNC</span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div 
        className="consultant-messages-container"
        style={{ 
          flex: 1, 
          overflowY: "auto", 
          minHeight: 0, 
          padding: "16px 18px", 
          display: "flex", 
          flexDirection: "column", 
          gap: 14 
        }}
      >
        {messages.map((m, i) => (
          <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: m.role === "user" ? "85%" : "98%", width: m.role === "user" ? "auto" : "100%" }}>
            <div style={{ 
              fontSize: 12.5, 
              color: m.role === "user" ? "#ffffff" : "#d8d8d8", 
              lineHeight: 1.6, 
              background: m.role === "user" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)", 
              padding: "10px 14px", 
              borderRadius: 4,
              border: `1px solid ${m.role === "user" ? "rgba(255,255,255,0.2)" : S.border}`,
              wordBreak: "break-word"
            }}>
              {m.role === "user" ? (
                <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
              ) : (
                <FormattedMessage text={m.text} onInsertCode={setCode} />
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 8, color: S.teal, fontSize: 12, padding: "8px 12px" }}>
            <Loader2 size={14} className="animate-spin" />
            <span>Consultant is inspecting your code...</span>
          </div>
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div style={{ 
        padding: "8px 14px", 
        display: "flex", 
        gap: 6, 
        overflowX: "auto", 
        borderTop: `1px solid ${S.border}`,
        flexShrink: 0
      }}>
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => sendMessage(qp.prompt)}
            disabled={loading}
            style={{
              background: "rgba(255,255,255,0.03)",
              border: `1px solid ${S.border}`,
              color: S.secondary,
              padding: "4px 8px",
              fontSize: 10,
              cursor: loading ? "not-allowed" : "pointer",
              borderRadius: 2,
              whiteSpace: "nowrap",
              transition: "all 0.2s"
            }}
            onMouseOver={(e) => { e.currentTarget.style.borderColor = S.teal; e.currentTarget.style.color = S.teal; }}
            onMouseOut={(e) => { e.currentTarget.style.borderColor = S.border; e.currentTarget.style.color = S.secondary; }}
          >
            {qp.label}
          </button>
        ))}
      </div>

      {/* Chat Input */}
      <div style={{ 
        padding: "14px 16px", 
        borderTop: `1px solid ${S.border}`, 
        display: "flex", 
        gap: 8, 
        alignItems: "center",
        flexShrink: 0
      }}>
        <input 
          value={input} 
          onChange={e => setInput(e.target.value)} 
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
          placeholder="Ask consultant about your code..." 
          disabled={loading}
          style={{ 
            flex: 1, 
            background: "rgba(255,255,255,0.03)", 
            border: `1px solid ${S.border}`, 
            borderRadius: 3,
            color: S.text, 
            outline: "none", 
            fontSize: 12,
            padding: "8px 12px",
            fontFamily: S.fontSans
          }} 
          onFocus={(e) => e.target.style.borderColor = S.teal}
          onBlur={(e) => e.target.style.borderColor = S.border}
        />
        <button 
          onClick={() => sendMessage()} 
          disabled={loading || !input.trim()}
          style={{ 
            background: input.trim() && !loading ? "#ffffff" : "transparent", 
            border: `1px solid ${input.trim() && !loading ? "#ffffff" : S.border}`, 
            color: input.trim() && !loading ? "#000000" : S.muted, 
            cursor: input.trim() && !loading ? "pointer" : "not-allowed",
            padding: "8px 12px",
            borderRadius: 3,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "all 0.2s"
          }}
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}

export default function PracticeView({ userState, onBack, onDashboard, onRoadmap }) {
  const { prefs } = userState;
  const [question, setQuestion] = useState(null);
  const [code, setCode] = useState(STARTER[prefs?.language || "python"]);
  const [language, setLanguage] = useState(prefs?.language || "python");
  const [generating, setGenerating] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState(null);
  const [activeTab, setActiveTab] = useState("tests"); // tests | stdout
  const [mobilePanel, setMobilePanel] = useState("editor"); // challenge | editor | consultant

  const handleGenerate = async (overrideTopic) => {
    setGenerating(true);
    setResults(null);
    try {
      const topicList = prefs?.topics && prefs.topics.length > 0 
        ? prefs.topics 
        : ["arrays", "trees", "strings", "stack", "dynamic-programming", "binary-search", "linked-lists"];
      const currentTopic = overrideTopic || topicList[Math.floor(Math.random() * topicList.length)];

      const res = await axios.post(`${BACKEND}/api/codeforge/questions/generate`, {
        language,
        difficulty: prefs?.difficulty || "medium",
        topic: currentTopic,
        company: prefs?.company || "amazon",
        exclude_title: question?.title || ""
      });
      setQuestion(res.data);
      setCode(res.data.starter_code?.[language] || STARTER[language] || "");
    } catch (err) {
      console.error("Question generate error:", err);
    } finally {
      setGenerating(false);
    }
  };

  useEffect(() => {
    handleGenerate();
  }, []);

  const handleRun = async () => {
    if (!code || executing) return;
    setExecuting(true);
    try {
      const res = await axios.post(`${BACKEND}/api/codeforge/execute/run`, {
        code,
        language,
        test_cases: question?.test_cases || []
      });
      setResults(res.data);
      setActiveTab("tests");
    } catch (err) {
      console.error("Execution error:", err);
      setResults({
        status: "error",
        overall: "Execution Failed",
        stderr: err.response?.data?.detail || err.message,
        results: []
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleSubmit = async () => {
    if (!code || submitting) return;
    setSubmitting(true);
    await handleRun();
    setSubmitting(false);
  };

  const allPassed = results?.results && results.results.length > 0 && results.results.every(r => r.passed);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: S.bg, color: S.text, fontFamily: S.fontSans, overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Inter:wght@300;400;500;700&family=JetBrains+Mono:wght@400;500&display=swap');
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .animate-spin { animation: spin 1s linear infinite; }
        
        .consultant-messages-container::-webkit-scrollbar {
          width: 5px;
          height: 5px;
        }
        .consultant-messages-container::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
        }
        .consultant-messages-container::-webkit-scrollbar-thumb {
          background: #252525;
          border-radius: 3px;
        }
        .consultant-messages-container::-webkit-scrollbar-thumb:hover {
          background: #00ffcc;
        }

        .practice-layout-container {
          flex: 1;
          display: grid;
          grid-template-columns: 330px 1fr 390px;
          overflow: hidden;
          min-height: 0;
        }

        .mobile-practice-nav {
          display: none;
        }

        @media (max-width: 1024px) {
          .practice-layout-container {
            display: flex !important;
            flex-direction: column !important;
            height: calc(100vh - 104px) !important;
            flex: 1 !important;
            overflow: hidden !important;
          }
          .mobile-practice-nav {
            display: flex !important;
          }
          .panel-challenge:not(.panel-active),
          .panel-editor:not(.panel-active),
          .panel-consultant:not(.panel-active) {
            display: none !important;
          }
          .panel-active {
            display: flex !important;
            flex-direction: column !important;
            width: 100% !important;
            height: 100% !important;
            flex: 1 !important;
            border-right: none !important;
            border-left: none !important;
            overflow: hidden !important;
          }
        }
      `}</style>
      
      {/* Header */}
      <nav style={{ height: 60, borderBottom: `1px solid ${S.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 clamp(16px, 4vw, 24px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <button 
            onClick={onBack} 
            style={{ background: "transparent", border: "none", color: S.muted, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600, letterSpacing: '0.1em' }}
            onMouseOver={(e) => e.currentTarget.style.color = "#fff"}
            onMouseOut={(e) => e.currentTarget.style.color = S.muted}
          >
            <ArrowLeft size={14} /> HUB
          </button>
          <span style={{ fontFamily: S.fontSerif, fontSize: 20, letterSpacing: "-0.02em" }}>CodeForge.</span>
        </div>

        <div style={{ display: "flex", gap: 16 }}>
          {["DASHBOARD", "ROADMAP"].map(t => (
            <button 
              key={t} 
              onClick={t === "DASHBOARD" ? onDashboard : onRoadmap} 
              style={{ background: "transparent", border: "none", color: S.muted, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', cursor: "pointer", transition: "color 0.2s" }}
              onMouseOver={(e) => e.currentTarget.style.color = S.teal}
              onMouseOut={(e) => e.currentTarget.style.color = S.muted}
            >
              {t}
            </button>
          ))}
        </div>
      </nav>

      {/* Mobile Tab Bar */}
      <div className="mobile-practice-nav" style={{
        height: 44,
        background: S.bgElevated,
        borderBottom: `1px solid ${S.border}`,
        display: "none",
        alignItems: "stretch"
      }}>
        <button
          onClick={() => setMobilePanel("challenge")}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            borderBottom: mobilePanel === "challenge" ? `2px solid ${S.teal}` : "2px solid transparent",
            color: mobilePanel === "challenge" ? "#fff" : S.muted,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.08em',
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6
          }}
        >
          <BookOpen size={12} color={mobilePanel === "challenge" ? S.teal : S.muted} /> CHALLENGE
        </button>
        <button
          onClick={() => setMobilePanel("editor")}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            borderBottom: mobilePanel === "editor" ? `2px solid ${S.teal}` : "2px solid transparent",
            color: mobilePanel === "editor" ? "#fff" : S.muted,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.08em',
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6
          }}
        >
          <Code2 size={12} color={mobilePanel === "editor" ? S.teal : S.muted} /> CODE
        </button>
        <button
          onClick={() => setMobilePanel("consultant")}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            borderBottom: mobilePanel === "consultant" ? `2px solid ${S.teal}` : "2px solid transparent",
            color: mobilePanel === "consultant" ? "#fff" : S.muted,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.08em',
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6
          }}
        >
          <Bot size={12} color={mobilePanel === "consultant" ? S.teal : S.muted} /> CONSULTANT
        </button>
      </div>

      {/* Main Layout */}
      <div className="practice-layout-container">
        {/* Left: Challenge */}
        <QuestionPanel 
          className={`panel-challenge ${mobilePanel === "challenge" ? "panel-active" : ""}`}
          question={question} 
          prefs={prefs} 
          onGenerate={handleGenerate} 
          generating={generating} 
        />
        
        {/* Center: Editor & Console Output */}
        <div className={`panel-editor ${mobilePanel === "editor" ? "panel-active" : ""}`} style={{ display: "flex", flexDirection: "column", overflow: "hidden", borderRight: `1px solid ${S.border}` }}>
          {/* Editor Header Bar */}
          <div style={{ padding: "10px clamp(12px, 3vw, 24px)", borderBottom: `1px solid ${S.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", background: S.bgCard }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 10, letterSpacing: '0.15em', color: S.muted, fontFamily: S.fontMono, fontWeight: 600 }}>
                {language.toUpperCase()}
              </span>
              {executing && (
                <span style={{ fontSize: 10, color: S.teal, display: "flex", alignItems: "center", gap: 6 }}>
                  <Loader2 size={12} className="animate-spin" /> RUNNING TESTS...
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button 
                onClick={handleRun}
                disabled={executing || !code}
                style={{ 
                  background: executing ? "#333" : "#ffffff", 
                  color: "#000000", 
                  border: "none", 
                  padding: "6px 18px", 
                  fontSize: 10, 
                  fontWeight: 700, 
                  letterSpacing: '0.1em', 
                  borderRadius: 2, 
                  cursor: executing ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  transition: "all 0.2s"
                }}
              >
                {executing ? <Loader2 size={12} className="animate-spin" /> : <Play size={10} fill="#000" />}
                {executing ? "RUNNING..." : "RUN"}
              </button>

              <button 
                onClick={handleSubmit}
                disabled={submitting || executing || !code}
                style={{ 
                  background: allPassed ? S.teal : "transparent", 
                  border: `1px solid ${allPassed ? S.teal : S.borderLight}`, 
                  color: allPassed ? "#000000" : "#ffffff", 
                  padding: "6px 18px", 
                  fontSize: 10, 
                  fontWeight: 700, 
                  letterSpacing: '0.1em', 
                  borderRadius: 2, 
                  cursor: submitting ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  transition: "all 0.2s"
                }}
              >
                {allPassed ? <Check size={12} /> : null}
                {submitting ? "SUBMITTING..." : "SUBMIT"}
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div style={{ flex: 1, minHeight: 0 }}>
            <Editor 
              height="100%" 
              language={language === "c" ? "c" : language === "java" ? "java" : "python"} 
              value={code} 
              onChange={v => setCode(v || "")} 
              theme="vs-dark" 
              options={{ 
                fontSize: 13.5, 
                fontFamily: "'JetBrains Mono', monospace", 
                minimap: { enabled: false }, 
                padding: { top: 16, bottom: 16 },
                scrollBeyondLastLine: false,
                lineNumbersMinChars: 3,
                automaticLayout: true
              }} 
            />
          </div>

          {/* Console Output Panel */}
          <div style={{ height: 230, background: S.bgCard, borderTop: `1px solid ${S.border}`, display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "8px 24px", borderBottom: `1px solid ${S.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <span style={{ fontSize: 10, color: S.muted, letterSpacing: '0.12em', fontWeight: 700 }}>
                  CONSOLE_OUTPUT
                </span>
                {results && (
                  <span style={{ 
                    fontSize: 10, 
                    fontWeight: 700, 
                    color: results.status === "error" ? S.danger : allPassed ? S.teal : S.warn,
                    display: "flex",
                    alignItems: "center",
                    gap: 6
                  }}>
                    {results.status === "error" ? (
                      <><AlertTriangle size={12} /> RUNTIME ERROR</>
                    ) : allPassed ? (
                      <><CheckCircle2 size={12} /> ALL TEST CASES PASSED</>
                    ) : (
                      <><XCircle size={12} /> {results.overall}</>
                    )}
                  </span>
                )}
              </div>

              {results?.stderr && (
                <div style={{ display: "flex", gap: 8 }}>
                  <button 
                    onClick={() => setActiveTab("tests")}
                    style={{ background: "transparent", border: "none", color: activeTab === "tests" ? S.teal : S.muted, fontSize: 10, cursor: "pointer", fontWeight: 600 }}
                  >
                    TESTS
                  </button>
                  <button 
                    onClick={() => setActiveTab("stdout")}
                    style={{ background: "transparent", border: "none", color: activeTab === "stdout" ? S.danger : S.muted, fontSize: 10, cursor: "pointer", fontWeight: 600 }}
                  >
                    STDERR / TRACE
                  </button>
                </div>
              )}
            </div>

            <div style={{ flex: 1, overflowY: "auto", padding: "16px 24px" }}>
              {!results && !executing && (
                <div style={{ fontSize: 12, color: S.muted, fontFamily: S.fontMono, paddingTop: 16 }}>
                  No execution data available. Click <strong style={{ color: "#fff" }}>RUN</strong> to evaluate your code against the challenge test cases.
                </div>
              )}

              {executing && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: S.teal, fontSize: 12, fontFamily: S.fontMono, paddingTop: 16 }}>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Executing code in secure sandbox...</span>
                </div>
              )}

              {results && activeTab === "tests" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {results.results && results.results.length > 0 ? (
                    results.results.map((r, idx) => (
                      <div 
                        key={idx} 
                        style={{ 
                          padding: "10px 14px", 
                          background: r.passed ? "rgba(0,255,204,0.02)" : "rgba(255,68,68,0.03)", 
                          border: `1px solid ${r.passed ? "rgba(0,255,204,0.2)" : "rgba(255,68,68,0.2)"}`, 
                          borderRadius: 3,
                          display: "flex",
                          flexDirection: "column",
                          gap: 6
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: r.passed ? S.teal : S.danger, display: "flex", alignItems: "center", gap: 6 }}>
                            {r.passed ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                            TEST CASE #{r.test_id}
                          </span>
                          <span style={{ fontSize: 10, color: S.muted, fontFamily: S.fontMono }}>
                            {r.execution_time_ms}ms
                          </span>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, fontSize: 11, fontFamily: S.fontMono }}>
                          <div>
                            <span style={{ color: S.muted }}>Input: </span>
                            <span style={{ color: S.secondary }}>{r.input}</span>
                          </div>
                          <div>
                            <span style={{ color: S.muted }}>Expected: </span>
                            <span style={{ color: S.teal }}>{r.expected}</span>
                          </div>
                          <div>
                            <span style={{ color: S.muted }}>Actual: </span>
                            <span style={{ color: r.passed ? S.teal : S.danger }}>{r.got}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: S.danger, fontSize: 12, fontFamily: S.fontMono }}>
                      {results.stderr || "No test cases returned."}
                    </div>
                  )}

                  {results.stdout && (
                    <div style={{ marginTop: 10, borderTop: `1px solid ${S.border}`, paddingTop: 8 }}>
                      <div style={{ fontSize: 10, color: S.muted, letterSpacing: '0.1em', marginBottom: 4 }}>STDOUT:</div>
                      <pre style={{ margin: 0, fontSize: 11, color: S.secondary, fontFamily: S.fontMono }}>{results.stdout}</pre>
                    </div>
                  )}
                </div>
              )}

              {results && activeTab === "stdout" && (
                <pre style={{ margin: 0, fontSize: 12, color: S.danger, fontFamily: S.fontMono, whiteSpace: "pre-wrap" }}>
                  {results.stderr || results.stdout || "No output recorded."}
                </pre>
              )}
            </div>
          </div>
        </div>

        {/* Right: Consultant AI with Live Screen Sync */}
        <AIChatPanel 
          className={`panel-consultant ${mobilePanel === "consultant" ? "panel-active" : ""}`}
          question={question} 
          code={code} 
          setCode={setCode} 
          language={language} 
          results={results} 
        />
      </div>
    </div>
  );
}
