import { useState, useEffect } from "react";
import { ArrowLeft, CheckCircle, Circle, ChevronRight, Zap } from "lucide-react";
import axios from "axios";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
const S = {
  bg: "#000000", bgCard: "#050505", bgElevated: "#0a0a0a",
  accent: "#ffffff", secondary: "#888888", teal: "#00ffcc",
  text: "#ffffff", muted: "#444444", border: "#1a1a1a",
  fontSerif: "'EB Garamond', serif", fontSans: "'Inter', sans-serif"
};

export default function RoadmapView({ userState, onBack, onPractice }) {
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const generate = async () => {
      try {
        const res = await axios.post(`${BACKEND}/api/codeforge/roadmap/generate`, {
          skills: userState?.profile?.skills || ["Python"],
          weak_areas: userState?.profile?.weak_areas || ["DP"],
          target_company: userState?.prefs?.company || "amazon"
        });
        setRoadmap(res.data);
      } catch {
        setRoadmap({
          weeks: [{ week: 1, theme: "Core Data Structures", days: [{ day: 1, topics: ["Two Sum"] }, { day: 2, topics: ["Anagrams"] }] }]
        });
      } finally { setLoading(false); }
    };
    generate();
  }, []);

  if (loading) return <div style={{ minHeight: "100vh", background: S.bg, display: "flex", alignItems: "center", justifyContent: "center", color: S.muted }}>GENERATING_TIMELINE...</div>;

  return (
    <div style={{ minHeight: "100vh", background: S.bg, color: S.text, fontFamily: S.fontSans, padding: "clamp(32px, 6vh, 80px) clamp(16px, 4vw, 48px)" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Inter:wght@300;400;700&display=swap');`}</style>

      <button onClick={onBack} style={{ background: "transparent", border: "none", color: S.muted, cursor: "pointer", fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', display: "flex", alignItems: "center", gap: 8, marginBottom: 32 }}>
        <ArrowLeft size={14} /> BACK
      </button>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 40 }}>
        <div>
          <h1 style={{ fontFamily: S.fontSerif, fontSize: "clamp(28px, 6vw, 48px)", fontWeight: 400, margin: "0 0 12px" }}>The Master Plan.</h1>
          <p style={{ color: S.muted, fontSize: 15, fontWeight: 300 }}>A custom architectural guide for your technical growth.</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {roadmap?.weeks?.map((week, wi) => (
          <div key={wi} style={{ border: `1px solid ${S.border}`, background: S.bgCard, borderRadius: 2 }}>
            <div style={{ padding: "16px clamp(16px, 4vw, 32px)", borderBottom: `1px solid ${S.border}`, background: S.bgElevated, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <h3 style={{ fontFamily: S.fontSerif, fontSize: "clamp(16px, 3vw, 20px)", fontWeight: 400, margin: 0 }}>Week {week.week}: {week.theme}</h3>
              <span style={{ fontSize: 9, letterSpacing: '0.2em', color: S.muted }}>TIMELINE_SEC_{week.week}</span>
            </div>
            <div style={{ padding: "12px clamp(16px, 4vw, 32px)" }}>
              {week.days.map((day, di) => (
                <div key={di} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, padding: "16px 0", borderBottom: di < week.days.length - 1 ? `1px solid #111` : "none" }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: S.border }} />
                  <div style={{ flex: 1, minWidth: 180 }}>
                    <div style={{ fontSize: 10, color: S.muted, letterSpacing: '0.1em', marginBottom: 4 }}>DAY_{day.day}</div>
                    <div style={{ fontSize: 14, fontWeight: 400 }}>{day.topics.join(", ")}</div>
                  </div>
                  <button onClick={onPractice} style={{ background: 'transparent', border: `1px solid ${S.border}`, color: S.accent, padding: "6px 16px", fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', borderRadius: 2, cursor: 'pointer' }}>PRACTICE</button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
