import { useState, useEffect } from "react";
import { ArrowLeft, Code, Zap, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import axios from "axios";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
const S = {
  bg: "#000000", bgCard: "#050505", bgElevated: "#0a0a0a",
  accent: "#ffffff", secondary: "#888888", teal: "#00ffcc", danger: "#ff3333",
  text: "#ffffff", muted: "#444444", border: "#1a1a1a",
  fontSerif: "'EB Garamond', serif", fontSans: "'Inter', sans-serif"
};

const StatCard = ({ label, value, color = S.accent }) => (
  <div style={{ background: S.bgCard, border: `1px solid ${S.border}`, borderRadius: 2, padding: "32px", borderLeft: `2px solid ${color}` }}>
    <div style={{ fontSize: 32, fontWeight: 400, color: S.text, fontFamily: S.fontSerif, marginBottom: 8 }}>{value}</div>
    <div style={{ fontSize: 10, color: S.muted, letterSpacing: '0.15em', textTransform: 'uppercase' }}>{label}</div>
  </div>
);

export default function DashboardView({ onBack, onPractice }) {
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    axios.get(`${BACKEND}/api/codeforge/analytics`).then(r => setAnalytics(r.data)).catch(() => {
      setAnalytics({
        total_solved: 12, accuracy: 78.5, streak: 3, average_difficulty: "medium",
        topics: { Arrays: { solved: 5, accuracy: 90 }, DP: { solved: 2, accuracy: 42 }, Trees: { solved: 2, accuracy: 55 } },
        recent_submissions: [
          { problem: "Two Sum Variant", language: "Python", result: "passed", time: "12ms", date: "Today" },
          { problem: "Fibonacci DP", language: "Python", result: "failed", time: "45ms", date: "Yesterday" },
        ],
        daily_progress: [{ date: "Apr 23", solved: 2 }, { date: "Apr 24", solved: 3 }, { date: "Apr 25", solved: 1 }, { date: "Apr 26", solved: 4 }]
      });
    });
  }, []);

  if (!analytics) return <div style={{ minHeight: "100vh", background: S.bg, display: "flex", alignItems: "center", justifyContent: "center", color: S.muted }}>LOADING_ANALYTICS...</div>;

  const radarData = Object.entries(analytics.topics).map(([name, data]) => ({ subject: name, A: data.accuracy, fullMark: 100 }));

  return (
    <div style={{ minHeight: "100vh", background: S.bg, color: S.text, fontFamily: S.fontSans, padding: "clamp(32px, 6vh, 80px) clamp(16px, 4vw, 48px)" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Inter:wght@300;400;700&display=swap');`}</style>

      <div style={{ marginBottom: "clamp(32px, 6vh, 60px)" }}>
        <button onClick={onBack} style={{ background: "transparent", border: "none", color: S.muted, cursor: "pointer", fontSize: 10, fontWeight: 700, letterSpacing: '0.15em', display: "flex", alignItems: "center", gap: 8, marginBottom: 32 }}>
          <ArrowLeft size={14} /> BACK
        </button>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <h1 style={{ fontFamily: S.fontSerif, fontSize: "clamp(28px, 6vw, 48px)", fontWeight: 400, margin: "0 0 12px" }}>Performance Metrics.</h1>
            <p style={{ color: S.muted, fontSize: 15, fontWeight: 300 }}>Strategic breakdown of your technical proficiency.</p>
          </div>
          <button onClick={onPractice} style={{ background: '#fff', color: '#000', border: 'none', padding: '12px 28px', fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', borderRadius: 2, cursor: 'pointer' }}>
            RESUME TRAINING
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 20, marginBottom: 40 }}>
        <StatCard label="Total Solved" value={analytics.total_solved} />
        <StatCard label="Accuracy" value={`${analytics.accuracy}%`} color={S.teal} />
        <StatCard label="Current Streak" value={analytics.streak} />
        <StatCard label="Avg Difficulty" value={analytics.average_difficulty.toUpperCase()} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24, marginBottom: 40 }}>
        <div style={{ background: S.bgCard, border: `1px solid ${S.border}`, borderRadius: 2, padding: "clamp(20px, 4vw, 40px)" }}>
          <h3 style={{ fontFamily: S.fontSerif, fontSize: 20, fontWeight: 400, marginBottom: 24 }}>Topic Proficiency.</h3>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#222" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: S.muted, fontSize: 10, letterSpacing: '0.1em' }} />
              <Radar name="Accuracy" dataKey="A" stroke="#fff" fill="#fff" fillOpacity={0.1} strokeWidth={1} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ background: S.bgCard, border: `1px solid ${S.border}`, borderRadius: 2, padding: "clamp(20px, 4vw, 40px)" }}>
          <h3 style={{ fontFamily: S.fontSerif, fontSize: 20, fontWeight: 400, marginBottom: 24 }}>Growth Velocity.</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={analytics.daily_progress}>
              <CartesianGrid strokeDasharray="3 3" stroke="#111" />
              <XAxis dataKey="date" tick={{ fill: S.muted, fontSize: 10 }} />
              <YAxis tick={{ fill: S.muted, fontSize: 10 }} />
              <Line type="monotone" dataKey="solved" stroke="#fff" strokeWidth={1} dot={{ fill: "#fff", r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ background: S.bgCard, border: `1px solid ${S.border}`, borderRadius: 2, padding: "clamp(20px, 4vw, 40px)", overflow: "hidden" }}>
        <h3 style={{ fontFamily: S.fontSerif, fontSize: 20, fontWeight: 400, marginBottom: 24 }}>Recent Engagements.</h3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 480, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {["Problem", "Language", "Result", "Time"].map(h => (
                  <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 10, letterSpacing: "0.15em", color: S.muted, borderBottom: `1px solid ${S.border}` }}>{h.toUpperCase()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {analytics.recent_submissions.map((s, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${S.border}` }}>
                  <td style={{ padding: "16px", fontSize: 14 }}>{s.problem}</td>
                  <td style={{ padding: "16px", fontSize: 12, color: S.secondary, fontFamily: "'JetBrains Mono', monospace" }}>{s.language}</td>
                  <td style={{ padding: "16px", fontSize: 12, color: s.result === "passed" ? S.teal : S.danger, fontWeight: 600 }}>{s.result.toUpperCase()}</td>
                  <td style={{ padding: "16px", fontSize: 12, color: S.muted }}>{s.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
