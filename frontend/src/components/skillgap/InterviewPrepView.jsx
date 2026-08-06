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
        marginBottom: 16,
        overflow: 'hidden',
        transition: 'all 0.3s ease'
      }}
    >
      <div 
        onClick={() => onToggle(isExpanded ? null : cardId)}
        style={{ 
          padding: '20px 24px', 
          cursor: 'pointer', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          background: isExpanded ? 'rgba(255,255,255,0.03)' : 'transparent'
        }}
      >
        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <span style={{ color: '#444', fontSize: 12, fontWeight: 700, marginTop: 2 }}>
            {String(index + 1).padStart(2, '0')}
          </span>
          <span style={{ fontSize: 14, color: '#fff', lineHeight: 1.5, fontWeight: 500 }}>
            {question}
          </span>
        </div>
        {isExpanded ? <ChevronUp size={18} color="#666" /> : <ChevronDown size={18} color="#666" />}
      </div>
      
      {isExpanded && (
        <div style={{ padding: '0 24px 24px 52px', borderTop: '1px solid #111', background: 'rgba(0,0,0,0.2)' }}>
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 10, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#00F0FF', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={12} /> Pro-Tip & Suggestion
            </div>
            <p style={{ fontSize: 13, color: '#aaa', lineHeight: 1.6, margin: 0 }}>
              {suggestion || "Practice your answer to this question with a focus on specific examples."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// Config Chip Component
const ConfigChip = ({ label, value, options, onChange, icon: Icon }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#555', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon size={12} /> {label}
    </div>
    <div style={{ display: 'flex', gap: 4, background: 'rgba(255,255,255,0.02)', padding: 4, borderRadius: 6, border: '1px solid #222' }}>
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
            transition: 'all 0.2s ease'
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
    technical: prep?.pools?.[difficulty] || [],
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
      <div style={{ animation: 'fadeIn 0.5s ease', textAlign: 'center', padding: '100px 0' }}>
        <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 32, fontWeight: 300, color: '#fff', marginBottom: 16 }}>
          Generation Engine Outdated
        </h2>
        <p style={{ color: '#888', marginBottom: 32 }}>Your current analysis session is using an old data format. Please re-run the analysis to enable dynamic question generation.</p>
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
    <div style={{ animation: 'fadeIn 0.5s ease' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 48, alignItems: 'start' }}>
        
        {/* Main Column */}
        <div>
          <button
            onClick={onBack}
            style={{ 
              background: 'transparent', border: 'none', color: '#666',
              fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
              marginBottom: 32, padding: 0
            }}
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </button>

          <div style={{ marginBottom: 40 }}>
            <h2 style={{ fontFamily: "'EB Garamond', serif", fontSize: 48, fontWeight: 300, color: '#fff', margin: '0 0 12px 0' }}>
              Mock Interview Simulator
            </h2>
            <p style={{ color: '#888', fontSize: 15, maxWidth: 650, lineHeight: 1.6 }}>
              Tailored preparation based on your <span style={{ color: '#fff' }}>specific resume projects</span> and target company focus.
            </p>
          </div>

          {/* Config Bar */}
          <div style={{ 
            display: 'flex', gap: 32, padding: '24px 0', borderTop: '1px solid #222', borderBottom: '1px solid #222', marginBottom: 40 
          }}>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 9, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#555', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Target size={12} /> Target Focus
              </div>
              <div style={{ padding: '8px 12px', fontSize: 10, color: '#aaa', background: 'rgba(255,255,255,0.02)', borderRadius: 6, border: '1px solid #222', fontWeight: 600 }}>
                {prep.config_defaults?.company_focus || "Standard Tech"}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              style={{
                marginLeft: 'auto',
                background: '#fff',
                color: '#000',
                border: 'none',
                padding: '0 24px',
                height: 42,
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                cursor: isGenerating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                opacity: isGenerating ? 0.5 : 1,
                alignSelf: 'flex-end'
              }}
            >
              {isGenerating ? <RefreshCcw className="spin" size={14} /> : <Zap size={14} />}
              {isGenerating ? "Generating..." : "Generate Questions"}
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            {isGenerating && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, minHeight: 400,
                background: 'rgba(0,0,0,0.6)', zIndex: 10, backdropFilter: 'blur(4px)',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                borderRadius: 8, animation: 'fadeIn 0.3s ease'
              }}>
                <Sparkles size={32} color="#00F0FF" className="pulse" />
                <p style={{ fontSize: 12, color: '#fff', marginTop: 16, letterSpacing: '0.2em', textTransform: 'uppercase' }}>Tailoring Questions...</p>
              </div>
            )}

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
              <button
                onClick={() => setActiveTab("technical")}
                style={{
                  background: activeTab === "technical" ? '#fff' : 'transparent',
                  color: activeTab === "technical" ? '#000' : '#888',
                  border: '1px solid #222', padding: '10px 20px', fontSize: 11, fontWeight: 600,
                  letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8
                }}
              >
                <Code size={14} /> Technical
              </button>
              <button
                onClick={() => setActiveTab("hr")}
                style={{
                  background: activeTab === "hr" ? '#fff' : 'transparent',
                  color: activeTab === "hr" ? '#000' : '#888',
                  border: '1px solid #222', padding: '10px 20px', fontSize: 11, fontWeight: 600,
                  letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8
                }}
              >
                <Users size={14} /> Behavioral / HR
              </button>
              {prep.company_specific && (
                <button
                  onClick={() => setActiveTab("company")}
                  style={{
                    background: activeTab === "company" ? '#fff' : 'transparent',
                    color: activeTab === "company" ? '#000' : '#888',
                    border: '1px solid #222', padding: '10px 20px', fontSize: 11, fontWeight: 600,
                    letterSpacing: '0.1em', textTransform: 'uppercase', cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center', gap: 8
                  }}
                >
                  <Building size={14} /> Company Specific
                </button>
              )}
            </div>

            {/* Questions List */}
            <div style={{ maxWidth: 800 }}>
              {activeTab === "technical" && (
                <>
                  <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#444', marginBottom: 16, fontWeight: 700 }}>
                    Generated Technical Questions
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
                    <p style={{ color: '#666', fontSize: 13 }}>No questions yet. Click "Generate Questions" to create some.</p>
                  )}
                </>
              )}

              {activeTab === "hr" && (
                <>
                  <div style={{ fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#444', marginBottom: 16, fontWeight: 700 }}>
                    Behavioral & HR Questions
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
                    padding: 20, background: 'rgba(0, 240, 255, 0.03)', border: '1px solid rgba(0, 240, 255, 0.1)', borderRadius: 8, marginBottom: 24
                  }}>
                    <div style={{ fontSize: 10, color: '#00F0FF', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Target size={12} /> Insider Intel
                    </div>
                    <p style={{ color: '#ccc', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
                      {prep.company_focus_meta?.strategy || "Company-specific insights"}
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
        <div style={{ position: 'sticky', top: 40 }}>
          <InterviewChat />
        </div>
      </div>
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .pulse { animation: pulse 2s ease-in-out infinite; }
        @keyframes pulse { 0% { transform: scale(1); opacity: 0.8; } 50% { transform: scale(1.1); opacity: 1; } 100% { transform: scale(1); opacity: 0.8; } }
      `}</style>
    </div>
  );
}
