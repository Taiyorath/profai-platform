import { useState } from "react";
import { ArrowLeft, Terminal } from "lucide-react";
import axios from "axios";

import UploadZone from "../components/skillgap/UploadZone";
import ResultsDashboard from "../components/skillgap/ResultsDashboard";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

export default function SkillGapAnalyzer({ onBack }) {
  const [stage, setStage] = useState("upload"); // upload | analyzing | results
  const [sessionData, setSessionData] = useState(null);
  const [error, setError] = useState("");

  const handleAnalyze = async (resumeFile, jdFile) => {
    if (!resumeFile) {
      setError("Please upload a resume.");
      return;
    }

    setStage("analyzing");
    setError("");

    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      if (jdFile) formData.append("jd", jdFile);

      // We will create this mock endpoint in backend
      const res = await axios.post(`${BACKEND_URL}/api/skillgap/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      
      setSessionData(res.data);
      setStage("results");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || "Analysis failed. Please try again.");
      setStage("upload");
    }
  };

  const reset = () => {
    setSessionData(null);
    setError("");
    setStage("upload");
  };

  return (
    <div style={{ minHeight: '100vh', background: '#000000', color: '#fff', fontFamily: "'Inter', sans-serif", position: 'relative', overflowX: 'hidden' }}>
      {/* Background Glow */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%', width: '80vw', height: '80vw',
        transform: 'translate(-50%, -50%)', zIndex: 0,
        background: 'radial-gradient(circle, rgba(255,255,255,0.02) 0%, rgba(0,0,0,0) 60%)',
        filter: 'blur(60px)', pointerEvents: 'none'
      }} />

      {/* Header */}
      <header style={{ position: 'relative', zIndex: 10, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '16px clamp(16px, 4vw, 32px)', maxWidth: 1200, margin: '0 auto' }}>
        <button
          onClick={onBack}
          style={{ 
            background: 'transparent', border: '1px solid #444', color: '#888',
            padding: '8px 16px', fontSize: 11, fontWeight: 500, letterSpacing: '0.15em',
            textTransform: 'uppercase', borderRadius: '4px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.3s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#ffffff'; e.currentTarget.style.color = '#ffffff'; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#444'; e.currentTarget.style.color = '#888'; }}
        >
          <ArrowLeft size={14} /> MAIN TERMINAL
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Terminal style={{ color: '#fff', width: 20, height: 20 }} />
          <span style={{ fontSize: 13, letterSpacing: '0.2em', color: '#888' }}>CAREER INTELLIGENCE</span>
        </div>
      </header>

      {/* Main Content */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(20px, 4vh, 40px) clamp(16px, 4vw, 24px)', position: 'relative', zIndex: 10 }}>
        {stage === "upload" && (
          <UploadZone onAnalyze={handleAnalyze} error={error} />
        )}

        {stage === "analyzing" && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '50vh' }}>
            <div style={{ width: 40, height: 40, border: '2px solid rgba(255,255,255,0.2)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 32, fontWeight: 300, marginTop: 24, letterSpacing: '-0.02em' }}>
              Analyzing Candidate Profile
            </h2>
            <p style={{ color: '#888', fontSize: 12, letterSpacing: '0.1em', marginTop: 8, textTransform: 'uppercase' }}>
              Extracting skills • Parsing JD • Building neural match map...
            </p>
          </div>
        )}

        {stage === "results" && sessionData && (
          <ResultsDashboard data={sessionData} onReset={reset} />
        )}
      </div>
    </div>
  );
}
