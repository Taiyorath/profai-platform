import { useState, useRef } from "react";
import { Upload } from "lucide-react";

export default function UploadZone({ onAnalyze, error }) {
  const [resumeFile, setResumeFile] = useState(null);
  const [jdFile, setJdFile] = useState(null);
  const resumeRef = useRef(null);
  const jdRef = useRef(null);

  return (
    <div style={{ textAlign: 'center', maxWidth: 800, margin: '0 auto' }}>
      <h1 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'min(56px, 8vw)', fontWeight: 300, letterSpacing: '-0.02em', margin: '0 0 16px 0', lineHeight: 1.1 }}>
        Am I ready for this job?
      </h1>
      <p style={{ color: '#888', fontSize: 14, letterSpacing: '0.1em', maxWidth: 600, margin: '0 auto 48px' }}>
        Upload your resume and the company's job description. We'll parse the data, find your skill gaps, and generate a personalized learning roadmap.
      </p>

      {error && (
        <div style={{ marginBottom: 24, padding: 16, borderLeft: '2px solid #ff3333', background: 'rgba(255,0,0,0.05)', color: '#ff8888', fontSize: 11, letterSpacing: '0.05em' }}>
          SYSTEM ERROR: {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24, marginBottom: 32 }}>
        {/* Resume Upload */}
        <div 
          onClick={() => resumeRef.current?.click()}
          style={{
            border: `1px solid ${resumeFile ? '#fff' : 'rgba(255,255,255,0.1)'}`, 
            padding: 'clamp(24px, 5vw, 40px)', cursor: 'pointer', background: 'rgba(255,255,255,0.01)',
            transition: 'all 0.3s ease', position: 'relative'
          }}
          onMouseOver={(e) => { e.currentTarget.style.borderColor = '#ffffff'; }}
          onMouseOut={(e) => { e.currentTarget.style.borderColor = resumeFile ? '#fff' : 'rgba(255,255,255,0.1)'; }}
        >
          <input type="file" ref={resumeRef} onChange={(e) => setResumeFile(e.target.files[0])} accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style={{ display: 'none' }} />
          <Upload size={32} style={{ color: resumeFile ? '#fff' : '#666', margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.05em', color: '#fff', marginBottom: 8, wordBreak: 'break-word' }}>
            {resumeFile ? resumeFile.name : "UPLOAD RESUME (PDF / DOC)"}
          </h3>
          <p style={{ color: '#666', fontSize: 11, margin: 0 }}>Required</p>
        </div>

        {/* JD Upload */}
        <div 
          onClick={() => jdRef.current?.click()}
          style={{
            border: `1px solid ${jdFile ? '#fff' : 'rgba(255,255,255,0.1)'}`, 
            padding: 'clamp(24px, 5vw, 40px)', cursor: 'pointer', background: 'rgba(255,255,255,0.01)',
            transition: 'all 0.3s ease', position: 'relative'
          }}
          onMouseOver={(e) => { e.currentTarget.style.borderColor = '#ffffff'; }}
          onMouseOut={(e) => { e.currentTarget.style.borderColor = jdFile ? '#fff' : 'rgba(255,255,255,0.1)'; }}
        >
          <input type="file" ref={jdRef} onChange={(e) => setJdFile(e.target.files[0])} accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style={{ display: 'none' }} />
          <Upload size={32} style={{ color: jdFile ? '#fff' : '#666', margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.05em', color: '#fff', marginBottom: 8, wordBreak: 'break-word' }}>
            {jdFile ? jdFile.name : "UPLOAD JOB DESCRIPTION (PDF / DOC)"}
          </h3>
          <p style={{ color: '#666', fontSize: 11, margin: 0 }}>Optional (General Analysis if skipped)</p>
        </div>
      </div>

      <button
        onClick={() => onAnalyze(resumeFile, jdFile)}
        disabled={!resumeFile}
        style={{
          background: 'transparent',
          color: resumeFile ? '#fff' : '#666',
          border: `1px solid ${resumeFile ? '#fff' : '#444'}`,
          borderRadius: 4,
          padding: '14px 28px',
          fontSize: 12,
          fontWeight: 600,
          cursor: resumeFile ? 'pointer' : 'not-allowed',
          textTransform: 'uppercase',
          letterSpacing: '0.15em',
          transition: 'all 0.3s ease',
          maxWidth: '100%',
          boxSizing: 'border-box'
        }}
        onMouseOver={(e) => { if(resumeFile) e.currentTarget.style.background = 'rgba(255,255,255,0.05)' }}
        onMouseOut={(e) => { if(resumeFile) e.currentTarget.style.background = 'transparent' }}
      >
        INITIATE GAP ANALYSIS
      </button>
    </div>
  );
}
