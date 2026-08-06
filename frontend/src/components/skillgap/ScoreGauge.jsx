import React from "react";

export default function ScoreGauge({ score }) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  let color = "#ff3333"; // Red for < 50
  if (score >= 50 && score < 80) color = "#ffcc00"; // Yellow for 50-79
  if (score >= 80) color = "#00ff00"; // Green for >= 80

  return (
    <div style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid #222', padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <h3 style={{ fontSize: 11, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#888', margin: '0 0 24px 0' }}>Match Score</h3>
      
      <div style={{ position: 'relative', width: 160, height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="160" height="160" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="12"
          />
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s ease-in-out" }}
          />
        </svg>
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontFamily: "'EB Garamond', serif", fontSize: 48, fontWeight: 300, color: '#fff', lineHeight: 1 }}>{score}</span>
          <span style={{ fontSize: 24, color: '#888' }}>%</span>
        </div>
      </div>
      
      <p style={{ marginTop: 24, fontSize: 12, color: '#888', textAlign: 'center', maxWidth: 200 }}>
        {score >= 80 ? "Highly competitive candidate." : score >= 50 ? "Moderate gaps identified." : "Significant skill gaps present."}
      </p>
    </div>
  );
}
