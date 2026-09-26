import React, { useState } from "react";
import { RefreshCcw, Sparkles, LayoutDashboard, MessageSquare } from "lucide-react";
import ScoreGauge from "./ScoreGauge";
import CompanyIntelligenceCard from "./CompanyIntelligenceCard";
import GapBreakdown from "./GapBreakdown";
import RoadmapTimeline from "./RoadmapTimeline";
import InterviewPrepView from "./InterviewPrepView";

export default function ResultsDashboard({ data, onReset }) {
  const [view, setView] = useState("dashboard"); // dashboard | interview

  if (view === "interview") {
    return <InterviewPrepView prep={data.interview_prep} onBack={() => setView("dashboard")} />;
  }

  return (
    <div style={{ animation: 'fadeIn 0.5s ease', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 32 }}>
        <div style={{ minWidth: 0, flex: '1 1 260px' }}>
          <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 300, color: '#fff', margin: '0 0 8px 0', lineHeight: 1.15 }}>
            Analysis Complete.
          </h2>
          <p style={{ color: '#888', fontSize: 13, letterSpacing: '0.05em', margin: 0, wordBreak: 'break-word' }}>
            CANDIDATE: {data.user?.name || "System Explorer"} • {new Date().toLocaleDateString()}
          </p>
        </div>
        <div className="results-action-buttons">
          <button
            onClick={() => setView("interview")}
            style={{ 
              background: '#fff', color: '#000', border: 'none', 
              padding: '12px 20px', fontSize: 11, fontWeight: 700, 
              letterSpacing: '0.12em', textTransform: 'uppercase', 
              cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              boxShadow: '0 0 20px rgba(255,255,255,0.1)',
              transition: 'all 0.3s ease',
              flex: '1 1 auto',
              whiteSpace: 'nowrap'
            }}
            onMouseOver={(e) => { e.currentTarget.style.boxShadow = '0 0 30px rgba(255,255,255,0.2)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
            onMouseOut={(e) => { e.currentTarget.style.boxShadow = '0 0 20px rgba(255,255,255,0.1)'; e.currentTarget.style.transform = 'translateY(0)'; }}
          >
            <MessageSquare size={14} /> Prepare for Interview
          </button>
          <button
            onClick={onReset}
            style={{ 
              background: 'transparent', border: '1px solid #444', color: '#fff', 
              padding: '12px 20px', fontSize: 11, fontWeight: 600, 
              letterSpacing: '0.12em', textTransform: 'uppercase', 
              cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              flex: '1 1 auto',
              whiteSpace: 'nowrap'
            }}
          >
            <RefreshCcw size={14} /> Analyze Another
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: 20, marginBottom: 28, width: '100%', boxSizing: 'border-box' }}>
        <ScoreGauge score={data.match_score} />
        {data.company_intel && <CompanyIntelligenceCard intel={data.company_intel} />}
      </div>

      {/* Resume Optimization Section */}
      <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid #222', padding: 'clamp(18px, 4vw, 32px)', marginBottom: 28, borderRadius: 4, width: '100%', boxSizing: 'border-box' }}>
        <h3 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'clamp(20px, 4vw, 24px)', fontWeight: 300, color: '#fff', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
          Resume Optimization <Sparkles size={18} color="#00F0FF" />
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: 16 }}>
          {data.resume_suggestions?.map((suggestion, i) => (
            <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ minWidth: 6, height: 6, borderRadius: '50%', background: '#00F0FF', marginTop: 7, flexShrink: 0 }} />
              <p style={{ fontSize: 13, color: '#aaa', margin: 0, lineHeight: 1.55, wordBreak: 'break-word' }}>{suggestion}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 28, width: '100%', boxSizing: 'border-box' }}>
        <GapBreakdown 
          gaps={data.skill_gaps} 
          matched={data.matched_skills} 
          weak={data.weak_skills} 
        />
        <RoadmapTimeline roadmap={data.roadmap} />
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .results-action-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }
        @media (max-width: 600px) {
          .results-action-buttons {
            width: 100%;
          }
          .results-action-buttons button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
