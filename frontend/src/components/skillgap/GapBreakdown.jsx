import React from "react";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

export default function GapBreakdown({ gaps = [], matched = [], weak = [] }) {
  const Section = ({ title, items, icon: Icon, color, bg }) => (
    <div style={{ marginBottom: 24 }}>
      <h4 style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#888', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon size={14} style={{ color }} /> {title} ({items.length})
      </h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {items.length === 0 ? (
          <span style={{ fontSize: 13, color: '#555' }}>None detected</span>
        ) : (
          items.map((item, i) => (
            <span key={i} style={{ background: bg, border: `1px solid ${color}33`, color: '#fff', padding: '4px 12px', fontSize: 12, borderRadius: 4 }}>
              {item}
            </span>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid #222', padding: 'clamp(18px, 4vw, 32px)', borderRadius: 4, width: '100%', boxSizing: 'border-box' }}>
      <h3 style={{ fontFamily: "'EB Garamond', serif", fontSize: 'clamp(20px, 4vw, 24px)', fontWeight: 300, color: '#fff', margin: '0 0 20px 0' }}>
        Skill Map
      </h3>
      
      <Section title="Missing Critical Skills" items={gaps} icon={XCircle} color="#ff3333" bg="rgba(255,51,51,0.05)" />
      <Section title="Weak / Partial Exposure" items={weak} icon={AlertTriangle} color="#ffcc00" bg="rgba(255,204,0,0.05)" />
      <Section title="Matched & Verified" items={matched} icon={CheckCircle2} color="#00ff00" bg="rgba(0,255,0,0.05)" />
    </div>
  );
}
