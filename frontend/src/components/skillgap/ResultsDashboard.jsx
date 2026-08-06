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
    <div style={{ animation: 'fadeIn 0.5s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 48 }}>
        <div>
          <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 48, fontWeight: 300, color: '#fff', margin: '0 0 8px 0' }}>
            Analysis Complete.
          </h2>
          <p style={{ color: '#888', fontSize: 14, letterSpacing: '0.05em' }}>
            CANDIDATE: {data.user?.name || "System Explorer"} • {new Date().toLocaleDateString()}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={() => setView("interview")}
            style={{ 
              background: '#fff', color: '#000', border: 'none', 
              padding: '12px 24px', fontSize: 11, fontWeight: 700, 
              letterSpacing: '0.15em', textTransform: 'uppercase', 
              cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8,
              boxShadow: '0 0 20px rgba(255,255,255,0.1)',
              transition: 'all 0.3s ease'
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
              padding: '12px 24px', fontSize: 11, fontWeight: 600, 
              letterSpacing: '0.15em', textTransform: 'uppercase', 
              cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8 
            }}
          >
            <RefreshCcw size={14} /> Analyze Another
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, marginBottom: 32 }}>
        <ScoreGauge score={data.match_score} />
        {data.company_intel && <CompanyIntelligenceCard intel={data.company_intel} />}
      </div>

      {/* Resume Optimization Section */}
      <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid #222', padding: 32, marginBottom: 32 }}>
        <h3 style={{ fontFamily: "'EB Garamond', serif", fontSize: 24, fontWeight: 300, color: '#fff', margin: '0 0 24px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
          Resume Optimization <Sparkles size={18} color="#00F0FF" />
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          {data.resume_suggestions?.map((suggestion, i) => (
            <div key={i} style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div style={{ minWidth: 6, height: 6, borderRadius: '50%', background: '#00F0FF', marginTop: 7 }} />
              <p style={{ fontSize: 13, color: '#aaa', margin: 0, lineHeight: 1.5 }}>{suggestion}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 32 }}>
        <GapBreakdown 
          gaps={data.skill_gaps} 
          matched={data.matched_skills} 
          weak={data.weak_skills} 
        />
        <RoadmapTimeline roadmap={data.roadmap} />
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
