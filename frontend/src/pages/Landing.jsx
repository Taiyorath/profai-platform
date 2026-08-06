import { useState } from "react"
import { Brain, Cloud, ArrowRight, Sparkles } from "lucide-react"
import ProfessorScene from "../components/ProfessorScene"

export default function Landing({ onEnterPlatform }) {
  const [hoveredBtn, setHoveredBtn] = useState(false)
  const [hoveredNavBtn, setHoveredNavBtn] = useState(false)

  return (
    <div style={{
      minHeight: "100vh",
      background: "#000000",
      color: "#ffffff",
      fontFamily: "'Inter', sans-serif",
      overflowX: "hidden",
      position: "relative"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400;500;700;800&display=swap');

        .module-card {
          border: 1px solid rgba(255,255,255,0.08);
          background: rgba(255,255,255,0.01);
          transition: all 0.3s ease;
        }
        .module-card:hover {
          border-color: #00F0FF;
          background: rgba(0,240,255,0.03);
        }
      `}</style>

      <div style={{
        position: "fixed",
        top: "50%",
        left: "50%",
        width: "60vw",
        height: "60vw",
        transform: "translate(-50%, -50%)",
        zIndex: 0,
        background: "radial-gradient(circle, rgba(0,240,255,0.03) 0%, rgba(0,0,0,0) 60%)",
        filter: "blur(60px)",
        pointerEvents: "none"
      }} />

      <nav style={{
        position: "fixed",
        top: 0,
        width: "100%",
        zIndex: 50,
        borderBottom: "1px solid rgba(255,255,255,0.05)",
        background: "rgba(0,0,0,0.8)",
        backdropFilter: "blur(10px)"
      }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Brain style={{ color: "#00F0FF", width: 24, height: 24 }} />
            <span style={{
              fontFamily: "'EB Garamond', serif",
              fontSize: 24,
              fontWeight: 400,
              letterSpacing: "-0.02em"
            }}>
              ProfAI Platform
            </span>
          </div>
          <button
            onClick={onEnterPlatform}
            onMouseEnter={() => setHoveredNavBtn(true)}
            onMouseLeave={() => setHoveredNavBtn(false)}
            style={{
              background: "transparent",
              border: `1px solid ${hoveredNavBtn ? "#00F0FF" : "#444"}`,
              color: hoveredNavBtn ? "#00F0FF" : "#888",
              padding: "10px 20px",
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              cursor: "pointer",
              transition: "all 0.3s ease",
              fontFamily: "'Inter', sans-serif"
            }}
          >
            GET STARTED
          </button>
        </div>
      </nav>

      <div style={{ 
        position: "relative", 
        zIndex: 1, 
        maxWidth: 1400, 
        margin: "0 auto",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 0.8fr)",
        minHeight: "100vh"
      }}>
        <section style={{ 
          padding: "20vh 48px 10vh",
          textAlign: "left",
          borderRight: "1px solid rgba(255,255,255,0.05)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center"
        }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "6px 12px",
            background: "rgba(0, 240, 255, 0.05)",
            border: "1px solid rgba(0, 240, 255, 0.1)",
            borderRadius: 4,
            width: "fit-content",
            marginBottom: 24
          }}>
            <Sparkles size={12} style={{ color: "#00F0FF" }} />
            <span style={{ fontSize: 10, letterSpacing: "0.2em", color: "#00F0FF", fontWeight: 600 }}>SYSTEMS ONLINE</span>
          </div>

          <h2 style={{
            fontSize: "min(84px, 8vw)",
            fontWeight: 300,
            margin: "0 0 24px 0",
            letterSpacing: "-0.04em",
            fontFamily: "'EB Garamond', serif",
            lineHeight: 0.95
          }}>
            ProfAI <br />
            <span style={{ color: "rgba(255,255,255,0.4)" }}>Unified</span> Platform
          </h2>
          
          <p style={{
            color: "#888",
            fontSize: 16,
            letterSpacing: "0.02em",
            maxWidth: 500,
            margin: "0 0 48px 0",
            lineHeight: 1.6
          }}>
            Autonomous teacher assistance and cloud orchestration. <br />
            Process databanks, deploy ML models, and bridge career skill gaps via state-of-the-art AI.
          </p>

          <div style={{ display: "flex", gap: 16 }}>
            <button
              onClick={onEnterPlatform}
              onMouseEnter={() => setHoveredBtn(true)}
              onMouseLeave={() => setHoveredBtn(false)}
              style={{
                background: hoveredBtn ? "#00F0FF" : "transparent",
                border: `1px solid ${hoveredBtn ? "#00F0FF" : "#fff"}`,
                color: hoveredBtn ? "#000" : "#fff",
                padding: "18px 36px",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                cursor: "pointer",
                transition: "all 0.3s ease",
                fontFamily: "'Inter', sans-serif",
                display: "inline-flex",
                alignItems: "center",
                gap: 12
              }}
            >
              INITIALIZE <ArrowRight size={14} />
            </button>
          </div>
        </section>

        <section style={{ 
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at center, rgba(0,240,255,0.02) 0%, transparent 70%)"
        }}>
          <div style={{ width: "100%", height: "80%", opacity: 0.9 }}>
            <ProfessorScene 
              currentGesture="explaining" 
              currentEmotion="neutral" 
              isPlaying={true} 
              teacherModel="robo" 
            />
          </div>
          
          {/* HUD Overlay Elements */}
          <div style={{
            position: "absolute",
            bottom: "15%",
            right: "10%",
            borderLeft: "2px solid #00F0FF",
            padding: "12px 20px",
            background: "rgba(0,0,0,0.4)",
            backdropFilter: "blur(4px)"
          }}>
            <div style={{ fontSize: 9, letterSpacing: "0.3em", color: "#666", marginBottom: 4 }}>CORE_AI_BOT</div>
            <div style={{ fontSize: 14, fontWeight: 300, color: "#fff", fontFamily: "'JetBrains Mono', monospace" }}>v3.1.2_STABLE</div>
          </div>
        </section>
      </div>

        <section style={{ padding: "8vh 24px", borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <h3 style={{
              fontFamily: "'EB Garamond', serif",
              fontSize: 40,
              fontWeight: 300,
              margin: "0 0 16px 0"
            }}>
              Project Overview
            </h3>
            <p style={{ color: "#666", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase" }}>
              Main systems integrated
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 24 }}>
            <div className="module-card" style={{ padding: 32 }}>
              <Brain size={26} style={{ color: "#00F0FF", marginBottom: 20 }} />
              <div style={{ color: "#00F0FF", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>
                Module 01
              </div>
              <h4 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "0.1em", margin: "0 0 12px 0" }}>
                AI Teacher Assistance
              </h4>
              <p style={{ color: "#888", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                ProfAI generates structured lectures from PDF databanks with multi-style delivery and interactive insights.
              </p>
            </div>
            <div className="module-card" style={{ padding: 32 }}>
              <Cloud size={26} style={{ color: "#00F0FF", marginBottom: 20 }} />
              <div style={{ color: "#00F0FF", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>
                Module 02
              </div>
              <h4 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "0.1em", margin: "0 0 12px 0" }}>
                Cloud API Point
              </h4>
              <p style={{ color: "#888", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                Cloud Copy tools for autoscaling, ML deployment, and orchestration endpoints are centralized here.
              </p>
            </div>
          </div>
        </section>
      </div>
    )
  }
