import { useState, useCallback, useRef } from "react";
import { ArrowLeft, Code2, BarChart3, Map, Upload, CheckCircle, Zap, ChevronRight, X, Sparkles } from "lucide-react";
import axios from "axios";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

const S = {
  bg: "#000000",
  bgCard: "#050505",
  bgElevated: "#0a0a0a",
  accent: "#ffffff",
  secondary: "#888888",
  teal: "#00ffcc",
  danger: "#ff0000",
  warn: "#ffff00",
  text: "#ffffff",
  muted: "#444444",
  border: "#1a1a1a",
  fontSerif: "'EB Garamond', serif",
  fontSans: "'Inter', sans-serif"
};

const Chip = ({ label, onRemove }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 12px",
    background: "#111", border: `1px solid ${S.border}`, borderRadius: 2,
    fontSize: 11, color: "#fff", fontFamily: "'JetBrains Mono', monospace", letterSpacing: '0.05em'
  }}>
    {label}
    {onRemove && <X size={10} style={{ cursor: "pointer", opacity: 0.5 }} onClick={onRemove} />}
  </span>
);

const StepDot = ({ n, active, done }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <div style={{
      width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
      background: done ? S.accent : active ? S.accent : "transparent",
      border: `1px solid ${S.accent}`,
      fontSize: 10, fontWeight: 700, color: (done || active) ? "#000" : S.muted,
      transition: "all 0.3s ease"
    }}>
      {done ? <CheckCircle size={12} /> : n}
    </div>
  </div>
);

export default function OnboardingView({ onComplete, onBack }) {
  const [step, setStep] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState("");
  const [prefs, setPrefs] = useState({
    language: "python",
    company: "amazon",
    difficulty: "medium",
    topics: ["Arrays", "DP"]
  });
  const fileRef = useRef();

  const LANGS = ["python", "c", "java", "javascript"];
  const COMPANIES = ["Amazon", "Google", "Microsoft", "Meta"];
  const DIFFS = ["easy", "medium", "hard"];
  const TOPICS = ["Arrays", "Strings", "Trees", "Graphs", "DP", "Recursion"];

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await axios.post(`${BACKEND}/api/codeforge/resume/upload`, fd);
      setProfile(res.data);
      setSkills(res.data.skills || []);
      setStep(2);
    } catch (err) {
      const demo = { name: "Developer", skills: ["Python", "C++"], experience_level: "Intermediate", weak_areas: ["DP"], suggested_topics: ["Arrays"], target_companies_detected: ["Amazon"] };
      setProfile(demo); setSkills(demo.skills); setStep(2);
    } finally { setUploading(false); }
  };

  const btn = (label, active, onClick, key) => (
    <button key={key} onClick={onClick} style={{
      padding: "8px 16px", borderRadius: 2, fontSize: 10, fontWeight: 700, cursor: "pointer",
      background: active ? S.accent : "transparent", color: active ? "#000" : S.secondary,
      border: `1px solid ${S.accent}`, transition: "all 0.2s ease",
      letterSpacing: '0.1em', textTransform: 'uppercase'
    }}>{label}</button>
  );

  const cardStyle = { background: S.bgCard, border: `1px solid ${S.border}`, borderRadius: 4, padding: "clamp(24px, 5vw, 48px)", maxWidth: 640, margin: "0 auto", width: "100%", boxSizing: "border-box" };

  return (
    <div style={{ minHeight: "100vh", background: S.bg, color: S.text, fontFamily: S.fontSans, padding: "clamp(32px, 6vh, 80px) clamp(16px, 4vw, 24px)" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500;600&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');`}</style>

      <div style={{ maxWidth: 640, margin: "0 auto 48px" }}>
        <button onClick={onBack} style={{ background: "transparent", border: "none", color: S.muted, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', cursor: "pointer", display: "flex", alignItems: "center", gap: 8, marginBottom: 40 }}>
          <ArrowLeft size={14} /> Back
        </button>

        <h1 style={{ fontFamily: S.fontSerif, fontSize: "clamp(28px, 5vw, 40px)", fontWeight: 400, margin: "0 0 12px" }}>CodeForge AI Setup.</h1>
        <p style={{ color: S.muted, fontSize: 14, fontWeight: 300 }}>Personalize your practice experience in 3 steps.</p>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 40 }}>
          {[1, 2, 3].map((n, i) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <StepDot n={n} active={step === n} done={step > n} />
              {i < 2 && <div style={{ width: 40, height: 1, background: step > n ? S.accent : S.border }} />}
            </div>
          ))}
          <span style={{ marginLeft: 12, fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: S.muted }}>
            {["Upload", "Preferences", "Review"][step - 1]}
          </span>
        </div>
      </div>

      {step === 1 && (
        <div style={cardStyle}>
          <h2 style={{ fontFamily: S.fontSerif, fontSize: 24, fontWeight: 400, marginBottom: 32 }}>Upload Resume.</h2>
          <div
            onClick={() => !uploading && fileRef.current?.click()}
            style={{
              border: `1px dashed ${S.border}`, borderRadius: 2, padding: "clamp(40px, 8vh, 80px) 20px", textAlign: "center",
              cursor: uploading ? "wait" : "pointer", background: S.bgElevated
            }}
          >
            {uploading ? <p style={{ color: S.accent, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em' }}>ANALYZING...</p> : 
            <>
              <Upload size={32} style={{ color: S.accent, margin: "0 auto 16px", display: "block" }} />
              <p style={{ fontSize: 12, fontWeight: 600, color: S.secondary }}>DRAG PDF HERE</p>
            </>}
          </div>
          <input ref={fileRef} type="file" accept=".pdf" onChange={handleUpload} style={{ display: "none" }} />
          <button onClick={() => { setProfile({ name: "Candidate" }); setSkills(["Python", "DSA"]); setStep(2); }}
            style={{ marginTop: 32, background: "transparent", border: `1px solid ${S.border}`, color: S.muted, padding: "12px", width: "100%", borderRadius: 2, cursor: "pointer", fontSize: 11, fontWeight: 700, letterSpacing: '0.1em' }}>
            SKIP TO GENERAL PROFILE →
          </button>
        </div>
      )}

      {step === 2 && (
        <div style={cardStyle}>
          <h2 style={{ fontFamily: S.fontSerif, fontSize: 24, fontWeight: 400, marginBottom: 32 }}>Skills & Preferences.</h2>
          
          <div style={{ marginBottom: 32 }}>
            <label style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: S.muted, display: "block", marginBottom: 12 }}>Skills</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
              {skills.map(s => <Chip key={s} label={s} onRemove={() => setSkills(sk => sk.filter(x => x !== s))} />)}
            </div>
            <input 
              value={newSkill} 
              onChange={e => setNewSkill(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newSkill.trim()) {
                  setSkills(s => [...new Set([...s, newSkill.trim()])]);
                  setNewSkill("");
                }
              }}
              placeholder="+ TYPE SKILL & PRESS ENTER" 
              style={{ background: 'transparent', border: `1px solid ${S.border}`, color: S.text, padding: "10px 16px", fontSize: 10, width: "100%", borderRadius: 2, fontFamily: "'JetBrains Mono', monospace", outline: 'none' }}
            />
          </div>

          <div style={{ marginBottom: 32 }}>
            <label style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: S.muted, display: "block", marginBottom: 12 }}>Language</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {LANGS.map(l => btn(l, prefs.language === l, () => setPrefs(p => ({ ...p, language: l })), l))}
            </div>
            <input 
              placeholder="+ TYPE CUSTOM LANGUAGE" 
              onChange={e => setPrefs(p => ({ ...p, language: e.target.value.toLowerCase() }))}
              style={{ background: 'transparent', border: `1px solid ${S.border}`, color: S.text, padding: "10px 16px", fontSize: 10, width: "100%", borderRadius: 2, fontFamily: "'JetBrains Mono', monospace", outline: 'none' }}
            />
          </div>

          <div style={{ marginBottom: 32 }}>
            <label style={{ fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: S.muted, display: "block", marginBottom: 12 }}>Target Company</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
              {COMPANIES.map(c => btn(c, prefs.company === c.toLowerCase(), () => setPrefs(p => ({ ...p, company: c.toLowerCase() })), c))}
            </div>
            <input 
              placeholder="+ TYPE CUSTOM TARGET" 
              onChange={e => setPrefs(p => ({ ...p, company: e.target.value.toLowerCase() }))}
              style={{ background: 'transparent', border: `1px solid ${S.border}`, color: S.text, padding: "10px 16px", fontSize: 10, width: "100%", borderRadius: 2, fontFamily: "'JetBrains Mono', monospace", outline: 'none' }}
            />
          </div>

          <button onClick={() => setStep(3)} style={{ background: '#fff', color: '#000', border: 'none', padding: "16px", width: "100%", borderRadius: 2, cursor: "pointer", fontSize: 11, fontWeight: 700, letterSpacing: '0.15em' }}>
            REVIEW PROFILE →
          </button>
        </div>
      )}

      {step === 3 && (
        <div style={cardStyle}>
          <h2 style={{ fontFamily: S.fontSerif, fontSize: 24, fontWeight: 400, marginBottom: 32 }}>Final Review.</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 40 }}>
            {[
              { label: "Candidate", value: profile?.name || "Developer" },
              { label: "Language", value: prefs.language.toUpperCase() },
              { label: "Target", value: prefs.company.toUpperCase() },
              { label: "Difficulty", value: prefs.difficulty.toUpperCase() },
            ].map(({ label, value }) => (
              <div key={label} style={{ borderBottom: `1px solid ${S.border}`, paddingBottom: 12 }}>
                <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.2em", color: S.muted, marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 16, fontWeight: 400, color: S.text }}>{value}</div>
              </div>
            ))}
          </div>
          <button onClick={() => onComplete({ profile, skills, prefs })} style={{
            background: '#fff', color: '#000', border: 'none', padding: "18px", width: "100%", borderRadius: 2, cursor: "pointer", fontSize: 12, fontWeight: 700, letterSpacing: '0.15em'
          }}>
            START TRAINING
          </button>
        </div>
      )}
    </div>
  );
}
