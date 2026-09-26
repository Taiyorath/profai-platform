import React from "react";
import { ArrowRight, BookOpen, Clock, Target } from "lucide-react";

export default function RoadmapTimeline({ roadmap = [] }) {
  if (roadmap.length === 0) return null;

  return (
    <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid #222', padding: 'clamp(18px, 4vw, 32px)', borderRadius: 4, width: '100%', boxSizing: 'border-box' }}>
      <h3 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'clamp(20px, 4vw, 24px)', fontWeight: 300, color: '#fff', margin: '0 0 24px 0', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        Personalized Roadmap <span style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', background: '#fff', color: '#000', padding: '2px 8px', borderRadius: 2, fontFamily: "'Inter', sans-serif", fontWeight: 600 }}>AI Generated</span>
      </h3>
      
      <div style={{ position: 'relative' }}>
        {/* Timeline line */}
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 15, width: 2, background: '#222' }} />
        
        {roadmap.map((week, index) => (
          <div key={index} style={{ position: 'relative', paddingLeft: 'clamp(34px, 8vw, 48px)', marginBottom: 28 }}>
            {/* Timeline dot */}
            <div style={{ position: 'absolute', left: 11, top: 4, width: 10, height: 10, borderRadius: '50%', background: '#fff', border: '2px solid #000' }} />
            
            <h4 style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#fff', marginBottom: 8, wordBreak: 'break-word', lineHeight: 1.4 }}>
              Week {week.week}: {week.focus}
            </h4>
            
            <div style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid #111', padding: 16, borderRadius: 4 }}>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {week.tasks.map((task, i) => (
                  <li key={i} style={{ fontSize: 13, color: '#aaa', marginBottom: i !== week.tasks.length - 1 ? 12 : 0, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <Target size={14} style={{ color: '#444', marginTop: 3, flexShrink: 0 }} />
                    <span style={{ lineHeight: 1.5 }}>{task}</span>
                  </li>
                ))}
              </ul>
              
              {week.resource && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px dashed #222', display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: '#888' }}>
                  <BookOpen size={12} /> Resource: <a href="#" style={{ color: '#00F0FF', textDecoration: 'none' }}>{week.resource}</a>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      <div style={{ marginTop: 16, padding: 16, background: 'rgba(0,240,255,0.05)', border: '1px solid rgba(0,240,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, color: '#00F0FF', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        <Clock size={14} /> Estimated Readiness: {roadmap.length} Weeks
      </div>
    </div>
  );
}
