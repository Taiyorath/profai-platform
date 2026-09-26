import React from "react";
import { Building2, Target, Zap, Clock, Briefcase } from "lucide-react";

export default function CompanyIntelligenceCard({ intel }) {
  if (!intel) return null;

  const Row = ({ icon: Icon, label, value }) => (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, paddingBottom: 14, borderBottom: '1px solid #111', marginBottom: 14 }}>
      <Icon size={16} style={{ color: '#888', marginTop: 2, flexShrink: 0 }} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#666', marginBottom: 4 }}>{label}</div>
        <div style={{ fontSize: 13, color: '#fff', lineHeight: 1.4, wordBreak: 'break-word' }}>{value}</div>
      </div>
    </div>
  );

  return (
    <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid #222', padding: 'clamp(18px, 4vw, 32px)', borderRadius: 4, width: '100%', boxSizing: 'border-box' }}>
      <h3 style={{ fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#888', margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Building2 size={14} /> {intel.company_name} Intelligence
      </h3>
      
      <div style={{ marginBottom: 24 }}>
        <h4 style={{ fontFamily: "'EB Garamond', serif", fontSize: 24, fontWeight: 300, color: '#fff', margin: '0 0 4px 0' }}>{intel.role}</h4>
        <div style={{ display: 'inline-block', background: 'rgba(0,240,255,0.05)', color: '#00F0FF', padding: '2px 8px', fontSize: 10, letterSpacing: '0.1em', borderRadius: 2 }}>
          {intel.hiring_difficulty} Difficulty
        </div>
      </div>

      <Row icon={Zap} label="Tech Focus" value={intel.tech_focus} />
      <Row icon={Target} label="Hiring Priority" value={intel.hiring_priority} />
      <Row icon={Clock} label="Experience Expected" value={intel.experience_expected} />
      <Row icon={Briefcase} label="Culture Signal" value={intel.culture_signal} />
    </div>
  );
}
