import { useState } from "react"
import { Brain, Cloud, Terminal, Code2, ArrowRight, ArrowLeft, Camera } from "lucide-react"

export default function Dashboard({ onSelect, onBack }) {
  const [hoveredCard, setHoveredCard] = useState(null)

  const modules = [
    {
      id: "profai",
      title: "AI Teacher Assistance",
      subtitle: "ProfAI Engine",
      icon: Brain,
      description: "Autonomous 3D lecture system that processes PDF databanks into live, emotional, interactive lessons.",
      status: "ACTIVE",
      color: "#00F0FF"
    },
    {
      id: "cloudapi",
      title: "Cloud API Point",
      subtitle: "Integration Hub",
      icon: Cloud,
      description: "Unified cloud orchestration and machine learning deployment endpoints. Architecture pending user input.",
      status: "STANDBY",
      color: "#00F0FF"
    },
    {
      id: "skillgap",
      title: "AI Skill Gap Analyzer",
      subtitle: "Career Intelligence",
      icon: Terminal,
      description: "Data-driven job readiness scoring. Upload resumes and JDs to generate a personalized timeline roadmap.",
      status: "STANDBY",
      color: "#00F0FF"
    },
    {
      id: "codeforge",
      title: "CodeForge AI",
      subtitle: "Coding Practice Engine",
      icon: Code2,
      description: "Resume-aware AI coding problems, live execution sandbox, Socratic hint coach, and 30-day practice roadmap.",
      status: "ACTIVE",
      color: "#6c63ff"
    },
    {
      id: "minivision",
      title: "Vision AI Builder",
      subtitle: "Computer Vision Engine",
      icon: Camera,
      description: "Roboflow-inspired student platform. Upload images, annotate data, train YOLOv8 models, and deploy vision endpoints.",
      status: "ACTIVE",
      color: "#00FF88"
    }
  ]

  return (
    <div style={{
      minHeight: '100vh', 
      background: '#000000', 
      color: '#ffffff', 
      fontFamily: "'Inter', sans-serif",
      overflowX: 'hidden',
      position: 'relative',
      padding: '24px'
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;700;800&display=swap');
      `}</style>
      
      {/* Background Glow */}
      <div style={{
        position: 'fixed', top: '50%', left: '50%', width: '80vw', height: '80vw',
        transform: 'translate(-50%, -50%)', zIndex: 0,
        background: 'radial-gradient(circle, rgba(0,240,255,0.03) 0%, rgba(0,0,0,0) 60%)',
        filter: 'blur(60px)', pointerEvents: 'none'
      }} />

      {/* Header */}
      <header style={{ position: 'relative', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 1200, margin: '0 auto', marginBottom: '8vh' }}>
        <button
          onClick={onBack}
          style={{
            background: 'transparent', border: '1px solid #444', color: '#888',
            padding: '8px 16px', fontSize: 11, fontWeight: 500, letterSpacing: '0.15em',
            textTransform: 'uppercase', cursor: 'pointer', transition: 'all 0.3s ease',
            display: 'flex', alignItems: 'center', gap: 8
          }}
          onMouseOver={(e) => { e.currentTarget.style.borderColor = '#00F0FF'; e.currentTarget.style.color = '#00F0FF'; }}
          onMouseOut={(e) => { e.currentTarget.style.borderColor = '#444'; e.currentTarget.style.color = '#888'; }}
        >
          <ArrowLeft size={14} /> MAIN TERMINAL
        </button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Terminal style={{ color: '#00F0FF', width: 20, height: 20 }} />
          <span style={{ fontSize: 14, letterSpacing: '0.2em', color: '#888' }}>SYSTEM SELECTION</span>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ position: 'relative', zIndex: 1, maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '8vh' }}>
          <h2 style={{ 
            fontSize: 'min(56px, 8vw)', fontWeight: 300, margin: '0 0 16px 0', 
            letterSpacing: '-0.02em', fontFamily: "'EB Garamond', serif"
          }}>
            Select Module
          </h2>
          <p style={{ color: '#888', fontSize: 14, letterSpacing: '0.1em', maxWidth: 600, margin: '0 auto' }}>
            Awaiting user direction to initialize desired sub-system subsystem architecture.
          </p>
        </div>

        {/* Modules Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 32, maxWidth: 900, margin: '0 auto' }}>
          {modules.map((mod, idx) => {
            const Icon = mod.icon
            const isHovered = hoveredCard === idx

            return (
              <div
                key={idx}
                onClick={() => onSelect(mod.id)}
                onMouseEnter={() => setHoveredCard(idx)}
                onMouseLeave={() => setHoveredCard(null)}
                style={{
                  border: `1px solid ${isHovered ? mod.color : 'rgba(255,255,255,0.1)'}`,
                  background: isHovered ? `rgba(0,240,255,0.03)` : 'rgba(255,255,255,0.01)',
                  padding: '48px 32px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Status Indicator */}
                <div style={{ 
                  position: 'absolute', top: 24, right: 24, 
                  fontSize: 9, letterSpacing: '0.2em', 
                  color: isHovered ? mod.color : '#666',
                  display: 'flex', alignItems: 'center', gap: 6,
                  transition: 'color 0.3s ease'
                }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: mod.status === 'ACTIVE' ? mod.color : '#666', transition: 'background 0.3s ease' }} />
                  {mod.status}
                </div>

                <Icon size={32} style={{ color: isHovered ? mod.color : '#666', marginBottom: 24, transition: 'color 0.3s ease' }} />
                
                <div style={{ color: mod.color, fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: 8 }}>
                  {mod.subtitle}
                </div>
                
                <h3 style={{ 
                  fontFamily: "'EB Garamond', serif", fontSize: 28, fontWeight: 300, 
                  color: isHovered ? '#fff' : '#ccc', margin: '0 0 16px 0',
                  transition: 'color 0.3s ease'
                }}>
                  {mod.title}
                </h3>
                
                <p style={{ color: '#888', fontSize: 13, lineHeight: 1.6, margin: '0 0 32px 0' }}>
                  {mod.description}
                </p>

                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  color: isHovered ? mod.color : '#888',
                  fontSize: 11, fontWeight: 600, letterSpacing: '0.15em',
                  transition: 'all 0.3s ease',
                  transform: isHovered ? 'translateX(5px)' : 'translateX(0)'
                }}>
                  INITIALIZE <ArrowRight size={14} />
                </div>
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
