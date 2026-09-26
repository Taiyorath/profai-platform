import { useState } from "react";
import { ArrowLeft, Code2, BarChart3, Map, Zap, Terminal, Sparkles, ChevronRight } from "lucide-react";
import OnboardingView from "../components/codeforge/OnboardingView";
import PracticeView from "../components/codeforge/PracticeView";
import DashboardView from "../components/codeforge/DashboardView";
import RoadmapView from "../components/codeforge/RoadmapView";

const S = {
  bg: "#000000",
  bgCard: "#050505",
  bgElevated: "#0a0a0a",
  accent: "#ffffff",
  secondary: "#888888",
  teal: "#00ffcc", // Subtle neon accent
  text: "#ffffff",
  muted: "#666666",
  border: "#1a1a1a",
  fontSerif: "'EB Garamond', serif",
  fontSans: "'Inter', sans-serif"
};

// Landing page shown before onboarding
function CodeForgeLanding({ onStart, onBack }) {
  const features = [
    { icon: <Terminal size={24} />, title: "Resume-Aware Questions", desc: "AI generates problems tailored to your skills and weak areas" },
    { icon: <Code2 size={24} />, title: "Company Mode", desc: "Practice Amazon, Google, Microsoft interview styles" },
    { icon: <Zap size={24} />, title: "Live Execution", desc: "Run Python, C, Java instantly with test cases" },
    { icon: <Sparkles size={24} />, title: "Socratic AI Coach", desc: "Hints that guide without giving away answers" },
    { icon: <BarChart3 size={24} />, title: "Topic Analytics", desc: "Radar charts showing your strengths per topic" },
    { icon: <Map size={24} />, title: "30-Day Roadmap", desc: "AI-generated practice plan based on your goals" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: S.bg, color: S.text, fontFamily: S.fontSans, overflowX: "hidden" }}>
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes subtleGlow { 0%, 100% { opacity: 0.3; } 50% { opacity: 0.5; } }
      `}</style>

      {/* Subtle Background Mesh */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: "10%", left: "50%", transform: "translateX(-50%)", width: "100vw", height: "100vh", background: "radial-gradient(circle at 50% 50%, #111 0%, transparent 70%)", opacity: 0.5 }} />
      </div>

      {/* Nav */}
      <nav style={{ position: "relative", zIndex: 10, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px clamp(16px, 4vw, 48px)", borderBottom: `1px solid ${S.border}` }}>
        <button onClick={onBack} style={{ background: "transparent", border: "none", color: S.muted, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          <ArrowLeft size={14} /> Back to Hub
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Code2 size={20} color={S.accent} />
          <span style={{ fontFamily: S.fontSerif, fontWeight: 500, fontSize: "clamp(20px, 3vw, 24px)", letterSpacing: "-0.02em" }}>
            CodeForge<span style={{ fontWeight: 400, opacity: 0.5 }}>AI</span>
          </span>
        </div>
        <button onClick={onStart} style={{ background: '#fff', color: '#000', border: 'none', padding: '10px 20px', fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2 }}>
          Initialize →
        </button>
      </nav>

      {/* Hero */}
      <div style={{ position: "relative", zIndex: 10, maxWidth: 1200, margin: "0 auto", padding: "clamp(80px, 12vh, 120px) clamp(16px, 4vw, 48px) 60px", animation: "fadeIn 0.8s ease" }}>
        <div style={{ marginBottom: 32 }}>
          <span style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: S.muted, border: `1px solid ${S.border}`, padding: '4px 12px', borderRadius: 2 }}>
            Next-Gen Technical Interview Prep
          </span>
        </div>
        
        <h1 style={{ fontFamily: S.fontSerif, fontSize: "clamp(40px, 8vw, 84px)", fontWeight: 400, lineHeight: 1.0, margin: "0 0 32px", maxWidth: 900 }}>
          Master the code.<br />
          <span style={{ color: S.muted }}>Own the interview.</span>
        </h1>
        
        <p style={{ fontSize: "clamp(15px, 2.5vw, 18px)", color: S.secondary, maxWidth: 540, lineHeight: 1.6, marginBottom: 48, fontWeight: 300 }}>
          CodeForge analyzes your unique professional profile to architect a personalized path to technical mastery.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <button onClick={onStart} style={{ background: '#fff', color: '#000', border: 'none', padding: '16px 36px', fontSize: 12, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2, boxShadow: '0 0 40px rgba(255,255,255,0.1)' }}>
            Start Training
          </button>
          <button style={{ background: 'transparent', border: `1px solid ${S.border}`, color: '#fff', padding: '16px 36px', fontSize: 12, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', cursor: 'pointer', borderRadius: 2 }}>
            View Demo
          </button>
        </div>

        {/* Code Mockup - Minimalist */}
        <div style={{ marginTop: "clamp(40px, 8vh, 80px)", border: `1px solid ${S.border}`, borderRadius: 4, background: S.bgCard, overflow: "hidden" }}>
          <div style={{ padding: "12px 20px", background: S.bgElevated, borderBottom: `1px solid ${S.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 10, letterSpacing: '0.1em', color: S.muted, fontFamily: "'JetBrains Mono', monospace" }}>SESSION_01 // PYTHON // AMAZON_STYLE</span>
            <div style={{ display: "flex", gap: 6 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#333" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#333" }} />
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#333" }} />
            </div>
          </div>
          <pre style={{ margin: 0, padding: "clamp(16px, 4vw, 32px)", fontFamily: "'JetBrains Mono', monospace", fontSize: 12, lineHeight: 1.8, color: "#ccc", overflowX: "auto" }}>{
`def solve(problems, user_profile):
    """Architecting a personalized practice session"""
    analysis = AI.analyze(user_profile)
    return problems.filter(topic=analysis.weak_areas)

# Result: 94% Match with Target Role`
          }</pre>
        </div>
      </div>

      {/* Features - High Contrast */}
      <div style={{ position: "relative", zIndex: 10, maxWidth: 1200, margin: "0 auto", padding: "clamp(40px, 8vh, 100px) clamp(16px, 4vw, 48px)", borderTop: `1px solid ${S.border}` }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 40 }}>
          {features.map((f, i) => (
            <div key={i} style={{ paddingBottom: 40, borderBottom: `1px solid ${S.border}` }}>
              <div style={{ color: S.muted, marginBottom: 20 }}>{f.icon}</div>
              <h3 style={{ fontFamily: S.fontSerif, fontSize: 24, fontWeight: 400, marginBottom: 12 }}>{f.title}</h3>
              <p style={{ color: S.muted, fontSize: 14, lineHeight: 1.6, margin: 0 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer style={{ padding: "clamp(40px, 6vh, 80px) clamp(16px, 4vw, 48px)", borderTop: `1px solid ${S.border}`, textAlign: "center" }}>
        <p style={{ fontSize: 11, color: S.muted, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          CodeForge AI • Stealth Mode • 2026
        </p>
      </footer>
    </div>
  );
}

// ── Main CodeForge module router ───────────────────────────────────────────────
export default function CodeForge({ onBack }) {
  const [view, setView] = useState("landing"); // landing | onboarding | practice | dashboard | roadmap
  const [userState, setUserState] = useState(null);

  const handleOnboardingComplete = (data) => {
    setUserState(data);
    setView("practice");
  };

  return (
    <div style={{ background: "#000", minHeight: "100vh" }}>
      {view === "landing" && <CodeForgeLanding onStart={() => setView("onboarding")} onBack={onBack} />}
      {view === "onboarding" && <OnboardingView onComplete={handleOnboardingComplete} onBack={() => setView("landing")} />}
      {view === "practice" && (
        <PracticeView
          userState={userState || { profile: { name: "Developer", skills: ["Python"], weak_areas: ["DP"] }, prefs: { language: "python", company: "amazon", difficulty: "medium", topics: ["Arrays"] } }}
          onBack={() => setView("landing")}
          onDashboard={() => setView("dashboard")}
          onRoadmap={() => setView("roadmap")}
        />
      )}
      {view === "dashboard" && <DashboardView onBack={() => setView("practice")} onPractice={() => setView("practice")} />}
      {view === "roadmap" && (
        <RoadmapView
          userState={userState || { profile: { skills: ["Python"], weak_areas: ["DP"] }, prefs: { company: "amazon" } }}
          onBack={() => setView("practice")}
          onPractice={() => setView("practice")}
        />
      )}
    </div>
  );
}
