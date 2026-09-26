import React, { useState } from "react";
import { ArrowLeft, MessageSquare, Code, Users, Building, ChevronDown, ChevronUp, Sparkles, Sliders, Target, Zap, RefreshCcw } from "lucide-react";
import InterviewChat from "./InterviewChat";
import axios from "axios";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";

// Question Card Component
const QuestionCard = ({ question, suggestion, index, type, expandedIndex, onToggle }) => {
  const cardId = `${type}-${index}`;
  const isExpanded = expandedIndex === cardId;

  return (
    <div 
      style={{ 
        background: 'rgba(255,255,255,0.02)', 
        border: '1px solid #222', 
        borderRadius: 8, 
        marginBottom: 14,
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        width: '100%',
        boxSizing: 'border-box'
      }}
    >
      <div 
        onClick={() => onToggle(isExpanded ? null : cardId)}
        style={{ 
          padding: 'clamp(14px, 3vw, 20px) clamp(12px, 3vw, 20px)', 
          cursor: 'pointer', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          gap: 12,
          background: isExpanded ? 'rgba(255,255,255,0.03)' : 'transparent',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
          <span style={{ color: '#555', fontSize: 12, fontWeight: 700, marginTop: 2, flexShrink: 0 }}>
            {String(index + 1).padStart(2, '0')}
          </span>
          <span style={{ fontSize: 'clamp(13px, 2vw, 14px)', color: '#fff', lineHeight: 1.5, fontWeight: 500, wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
            {question}
          </span>
        </div>
        <div style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
          {isExpanded ? <ChevronUp size={18} color="#888" /> : <ChevronDown size={18} color="#888" />}
        </div>
      </div>
      
      {isExpanded && (
        <div style={{ 
          padding: '16px clamp(12px, 3vw, 24px) 20px clamp(12px, 3vw, 24px)', 
          borderTop: '1px solid #111', 
          background: 'rgba(0,0,0,0.25)',
          boxSizing: 'border-box'
        }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#00F0FF', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              <Sparkles size={12} /> Pro-Tip & Strategy
            </div>
            <p style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6, margin: 0, wordBreak: 'break-word' }}>
              {suggestion || "Practice your answer to this question with a focus on specific architectural decisions and measurable impact."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Config Chip Component
const ConfigChip = ({ label, value, options, onChange, icon: Icon }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
    <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#666', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon size={12} /> {label}
    </div>
    <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.02)', padding: 4, borderRadius: 6, border: '1px solid #222', flexWrap: 'wrap' }}>
      {options.map(opt => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          style={{
            padding: '6px 12px',
            fontSize: 10,
            fontWeight: 600,
            background: value === opt ? '#fff' : 'transparent',
            color: value === opt ? '#000' : '#888',
            border: 'none',
            borderRadius: 4,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            whiteSpace: 'nowrap'
          }}
        >
          {opt}
        </button>
      ))}
    </div>
  </div>
);

export default function InterviewPrepView({ prep, onBack }) {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [activeTab, setActiveTab] = useState("technical");
  const [difficulty, setDifficulty] = useState(prep?.config_defaults?.difficulty || "Medium");
  const [qCount, setQCount] = useState(prep?.config_defaults?.question_count || 5);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [currentQuestions, setCurrentQuestions] = useState({
    technical: prep?.pools?.[difficulty] || prep?.pools?.["Medium"] || prep?.pools?.["Easy"] || [],
    hr: prep?.hr || [],
    company: prep?.company_specific || []
  });

  const handleGenerate = async () => {
    setIsGenerating(true);
    setExpandedIndex(null);
    
    try {
      const res = await axios.post(`${BACKEND_URL}/api/skillgap/generate`, {
        difficulty,
        count: qCount
      });
      
      setCurrentQuestions({
        ...currentQuestions,
        technical: res.data.technical || [],
        hr: res.data.hr || currentQuestions.hr
      });
    } catch (err) {
      console.error("Generation failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  if (!prep || !prep.pools) {
    return (
      <div style={{ animation: 'fadeIn 0.5s ease', textAlign: 'center', padding: '80px 16px' }}>
        <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'clamp(24px, 5vw, 32px)', fontWeight: 300, color: '#fff', marginBottom: 16 }}>
          Generation Engine Outdated
        </h2>
        <p style={{ color: '#888', marginBottom: 32, fontSize: 14 }}>Your current analysis session is using an old data format. Please re-run the analysis to enable dynamic question generation.</p>
        <button
          onClick={onBack}
          style={{ 
            background: 'transparent', border: '1px solid #444', color: '#fff', 
            padding: '12px 24px', fontSize: 11, fontWeight: 600, 
            letterSpacing: '0.15em', textTransform: 'uppercase', 
            cursor: 'pointer', borderRadius: 4
          }}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div style={{ animation: 'fadeIn 0.5s ease', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
      <div className="interview-prep-grid">
        
        {/* Main Column */}
        <div className="interview-prep-main">
          <button
            onClick={onBack}
            style={{ 
              background: 'transparent', border: 'none', color: '#666',
              fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
              marginBottom: 24, padding: 0
            }}
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </button>

          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'clamp(28px, 5vw, 44px)', fontWeight: 300, color: '#fff', margin: '0 0 10px 0', lineHeight: 1.15 }}>
              Mock Interview Simulator
            </h2>
            <p style={{ color: '#888', fontSize: 'clamp(13px, 2.5vw, 14px)', maxWidth: '100%', lineHeight: 1.6, margin: 0 }}>
              Tailored preparation based on your <span style={{ color: '#fff' }}>specific resume projects</span> and target company focus.
            </p>
          </div>

          {/* Config Bar */}
          <div className="interview-config-bar">
            <div className="interview-config-chips">
              <ConfigChip 
                label="Difficulty" 
                value={difficulty} 
                options={["Easy", "Medium", "Hard"]} 
                onChange={setDifficulty}
                icon={Zap}
              />
              <ConfigChip 
                label="Questions" 
                value={qCount} 
                options={[5, 10, 15]} 
                onChange={setQCount}
                icon={Sliders}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#666', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Target size={12} /> Target Focus
                </div>
                <div style={{ padding: '7px 12px', fontSize: 10, color: '#aaa', background: 'rgba(255,255,255,0.02)', borderRadius: 6, border: '1px solid #222', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {prep.config_defaults?.company_focus || "Standard Tech"}
                </div>
              </div>
            </div>

            <button
              className="interview-generate-btn"
              onClick={handleGenerate}
              disabled={isGenerating}
            >
              {isGenerating ? <RefreshCcw className="spin" size={14} /> : <Zap size={14} />}
              {isGenerating ? "Generating..." : "Generate Questions"}
            </button>
          </div>

          <div style={{ position: 'relative', width: '100%' }}>
            {isGenerating && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, minHeight: 360,
                background: 'rgba(0,0,0,0.7)', zIndex: 10, backdropFilter: 'blur(4px)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                borderRadius: 8, animation: 'fadeIn 0.3s ease'
              }}>
                <Sparkles size={32} color="#00F0FF" className="pulse" />
                <p style={{ fontSize: 12, color: '#fff', marginTop: 16, letterSpacing: '0.15em', textTransform: 'uppercase' }}>Tailoring Questions...</p>
              </div>
            )}

            {/* Responsive Tabs */}
            <div className="interview-tabs">
              <button
                className={`interview-tab-btn ${activeTab === "technical" ? "active" : ""}`}
                onClick={() => setActiveTab("technical")}
              >
                <Code size={14} /> Technical
              </button>
              <button
                className={`interview-tab-btn ${activeTab === "hr" ? "active" : ""}`}
                onClick={() => setActiveTab("hr")}
              >
                <Users size={14} /> Behavioral / HR
              </button>
              {prep.company_specific && (
                <button
                  className={`interview-tab-btn ${activeTab === "company" ? "active" : ""}`}
                  onClick={() => setActiveTab("company")}
                >
                  <Building size={14} /> Company Specific
                </button>
              )}
            </div>

            {/* Questions List */}
            <div style={{ width: '100%', maxWidth: '100%' }}>
              {activeTab === "technical" && (
                <>
                  <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#666', marginBottom: 16, fontWeight: 700 }}>
                    Generated Technical Questions ({currentQuestions.technical?.length || 0})
                  </div>
                  {currentQuestions.technical?.length > 0 ? (
                    currentQuestions.technical.map((q, i) => (
                      <QuestionCard 
                        key={i} 
                        index={i} 
                        question={q.question} 
                        suggestion={q.suggestion}
                        type="tech"
                        expandedIndex={expandedIndex}
                        onToggle={setExpandedIndex}
                      />
                    ))
                  ) : (
                    <p style={{ color: '#666', fontSize: 13 }}>No questions generated yet. Click "Generate Questions" above.</p>
                  )}
                </>
              )}

              {activeTab === "hr" && (
                <>
                  <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#666', marginBottom: 16, fontWeight: 700 }}>
                    Behavioral & HR Questions ({currentQuestions.hr?.length || 0})
                  </div>
                  {currentQuestions.hr?.length > 0 ? (
                    currentQuestions.hr.map((q, i) => (
                      <QuestionCard 
                        key={i} 
                        index={i} 
                        question={q.question} 
                        suggestion={q.suggestion}
                        type="hr"
                        expandedIndex={expandedIndex}
                        onToggle={setExpandedIndex}
                      />
                    ))
                  ) : (
                    <p style={{ color: '#666', fontSize: 13 }}>No questions yet.</p>
                  )}
                </>
              )}

              {activeTab === "company" && prep.company_specific && (
                <>
                  <div style={{ 
                    padding: 'clamp(14px, 3vw, 20px)', background: 'rgba(0, 240, 255, 0.03)', border: '1px solid rgba(0, 240, 255, 0.1)', borderRadius: 8, marginBottom: 20
                  }}>
                    <div style={{ fontSize: 10, color: '#00F0FF', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Target size={12} /> Insider Intel
                    </div>
                    <p style={{ color: '#ccc', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
                      {prep.company_focus_meta?.strategy || "Target company specific alignment questions and expectations."}
                    </p>
                  </div>
                  {currentQuestions.company?.length > 0 ? (
                    currentQuestions.company.map((q, i) => (
                      <QuestionCard 
                        key={i} 
                        index={i} 
                        question={q.question} 
                        suggestion={q.suggestion}
                        type="company"
                        expandedIndex={expandedIndex}
                        onToggle={setExpandedIndex}
                      />
                    ))
                  ) : (
                    <p style={{ color: '#666', fontSize: 13 }}>No company-specific questions yet.</p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar / Chat Panel */}
        <div className="interview-chat-sidebar">
          <InterviewChat />
        </div>
      </div>
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .pulse { animation: pulse 2s ease-in-out infinite; }
        @keyframes pulse { 0% { transform: scale(1); opacity: 0.8; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); opacity: 0.8; } }

        .interview-prep-grid {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 380px;
          gap: 40px;
          align-items: start;
          width: 100%;
          max-width: 100%;
          box-sizing: border-box;
        }

        .interview-prep-main {
          min-width: 0;
          max-width: 100%;
          width: 100%;
          box-sizing: border-box;
        }

        .interview-chat-sidebar {
          position: sticky;
          top: 32px;
          min-width: 0;
          width: 100%;
          box-sizing: border-box;
        }

        .interview-config-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          align-items: flex-end;
          justify-content: space-between;
          padding: 16px 0;
          border-top: 1px solid #222;
          border-bottom: 1px solid #222;
          margin-bottom: 32px;
          width: 100%;
          box-sizing: border-box;
        }

        .interview-config-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          align-items: flex-end;
          flex: 1 1 auto;
          min-width: 0;
        }

        .interview-generate-btn {
          background: #fff;
          color: #000;
          border: none;
          padding: 0 20px;
          height: 42px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-width: 160px;
          box-sizing: border-box;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .interview-generate-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 14px rgba(255,255,255,0.15);
        }

        .interview-generate-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .interview-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 24px;
          width: 100%;
          box-sizing: border-box;
        }

        .interview-tab-btn {
          flex: 1 1 auto;
          min-width: 120px;
          padding: 10px 16px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          cursor: pointer;
          border-radius: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border: 1px solid #222;
          background: transparent;
          color: #888;
          transition: all 0.2s ease;
          box-sizing: border-box;
        }

        .interview-tab-btn:hover {
          color: #fff;
          border-color: #444;
        }

        .interview-tab-btn.active {
          background: #fff;
          color: #000;
          border-color: #fff;
        }

        @media (max-width: 1024px) {
          .interview-prep-grid {
            grid-template-columns: minmax(0, 1fr) !important;
            gap: 28px !important;
          }
          .interview-chat-sidebar {
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin-top: 16px;
          }
        }

        @media (max-width: 680px) {
          .interview-config-bar {
            flex-direction: column;
            align-items: stretch;
            gap: 16px;
          }
          .interview-config-chips {
            width: 100%;
            gap: 12px;
          }
          .interview-generate-btn {
            width: 100% !important;
            min-width: 100% !important;
            height: 44px !important;
          }
        }

        @media (max-width: 520px) {
          .interview-tabs {
            gap: 6px;
          }
          .interview-tab-btn {
            flex: 1 1 calc(50% - 6px);
            padding: 9px 10px;
            font-size: 10px;
          }
        }

        @media (max-width: 360px) {
          .interview-tab-btn {
            flex: 1 1 100%;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
