import { useState, useEffect } from "react"
import { Brain, Terminal, Code2, ArrowRight, Sparkles, LogOut, User as UserIcon } from "lucide-react"
import ProfessorScene from "../components/ProfessorScene"
import { auth, signInWithGoogle, logoutFirebase } from "../firebase"
import { onAuthStateChanged } from "firebase/auth"

export default function Landing({ onEnterPlatform }) {
  const [hoveredBtn, setHoveredBtn] = useState(false)
  const [hoveredNavBtn, setHoveredNavBtn] = useState(false)
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
    })
    return () => unsubscribe()
  }, [])

  const handleGoogleSignIn = async () => {
    try {
      setAuthLoading(true)
      await signInWithGoogle()
      onEnterPlatform()
    } catch (err) {
      console.error("Google Sign-In failed", err)
    } finally {
      setAuthLoading(false)
    }
  }

  const handleSignOut = async (e) => {
    e.stopPropagation()
    await logoutFirebase()
  }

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

        .landing-nav-inner {
          max-width: 1200px;
          margin: 0 auto;
          padding: 16px 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .landing-hero-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
          min-height: 100vh;
        }
        .landing-hero-left {
          padding: 18vh 48px 10vh;
          border-right: 1px solid rgba(255,255,255,0.05);
        }
        .landing-hero-right {
          min-height: 420px;
        }

        @media (max-width: 900px) {
          .landing-nav-inner {
            padding: 10px 14px !important;
          }
          .landing-logo-sub {
            display: none !important;
          }
          .landing-user-name {
            display: none !important;
          }
          .landing-user-badge {
            padding: 4px 6px !important;
          }
          .landing-btn-extra {
            display: none !important;
          }
          .landing-enter-btn {
            padding: 7px 12px !important;
            font-size: 10px !important;
          }
          .landing-hero-grid {
            grid-template-columns: 1fr !important;
            min-height: auto !important;
          }
          .landing-hero-left {
            padding: 95px 16px 36px !important;
            border-right: none !important;
            border-bottom: 1px solid rgba(255,255,255,0.05) !important;
          }
          .landing-hero-badge {
            margin-top: 8px !important;
            margin-bottom: 18px !important;
          }
          .landing-hero-h2 {
            font-size: clamp(34px, 8.5vw, 52px) !important;
            line-height: 1.05 !important;
            margin-bottom: 16px !important;
          }
          .landing-hero-p {
            font-size: 14px !important;
            margin-bottom: 28px !important;
            line-height: 1.5 !important;
          }
          .landing-hero-right {
            height: 360px !important;
            min-height: 300px !important;
          }
          .landing-hud {
            display: none !important;
          }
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
        borderBottom: "1px solid rgba(255,255,255,0.08)",
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(12px)"
      }}>
        <div className="landing-nav-inner">
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <Brain style={{ color: "#00F0FF", width: 22, height: 22, flexShrink: 0 }} />
            <span style={{
              fontFamily: "'EB Garamond', serif",
              fontSize: 22,
              fontWeight: 400,
              letterSpacing: "-0.02em",
              whiteSpace: "nowrap"
            }}>
              ProfAI<span className="landing-logo-sub"> Platform</span>
            </span>
          </div>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="landing-user-badge" style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(255,255,255,0.05)", padding: "5px 12px", borderRadius: 20, border: "1px solid rgba(255,255,255,0.1)" }}>
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Profile" style={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0 }} />
                ) : (
                  <UserIcon size={16} style={{ color: "#00F0FF", flexShrink: 0 }} />
                )}
                <span className="landing-user-name" style={{ fontSize: 12, color: "#fff", fontWeight: 500, whiteSpace: "nowrap" }}>
                  {user.displayName || user.email}
                </span>
              </div>
              <button
                onClick={onEnterPlatform}
                className="landing-enter-btn"
                style={{
                  background: "#00F0FF",
                  border: "none",
                  color: "#000",
                  padding: "9px 18px",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                  borderRadius: 4,
                  whiteSpace: "nowrap"
                }}
              >
                ENTER <span className="landing-btn-extra">PLATFORM</span>
              </button>
              <button
                onClick={handleSignOut}
                title="Sign Out"
                style={{
                  background: "transparent",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#888",
                  padding: "8px 10px",
                  cursor: "pointer",
                  borderRadius: 4,
                  display: "flex",
                  alignItems: "center",
                  flexShrink: 0
                }}
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              onMouseEnter={() => setHoveredNavBtn(true)}
              onMouseLeave={() => setHoveredNavBtn(false)}
              style={{
                background: "transparent",
                border: `1px solid ${hoveredNavBtn ? "#00F0FF" : "#444"}`,
                color: hoveredNavBtn ? "#00F0FF" : "#fff",
                padding: "8px 16px",
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                cursor: "pointer",
                transition: "all 0.3s ease",
                fontFamily: "'Inter', sans-serif",
                display: "flex",
                alignItems: "center",
                gap: 8,
                whiteSpace: "nowrap"
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              {authLoading ? "SIGNING IN..." : "SIGN IN"}
            </button>
          )}
        </div>
      </nav>

      <div className="landing-hero-grid" style={{ 
        position: "relative", 
        zIndex: 1, 
        maxWidth: 1400, 
        margin: "0 auto"
      }}>
        <section className="landing-hero-left" style={{ 
          textAlign: "left",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center"
        }}>
          <div className="landing-hero-badge" style={{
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

          <h2 className="landing-hero-h2" style={{
            fontSize: "clamp(40px, 8vw, 84px)",
            fontWeight: 300,
            margin: "0 0 24px 0",
            letterSpacing: "-0.04em",
            fontFamily: "'EB Garamond', serif",
            lineHeight: 0.98
          }}>
            ProfAI <br />
            <span style={{ color: "rgba(255,255,255,0.4)" }}>Unified</span> Platform
          </h2>
          
          <p className="landing-hero-p" style={{
            color: "#888",
            fontSize: "clamp(14px, 2vw, 16px)",
            letterSpacing: "0.02em",
            maxWidth: 500,
            margin: "0 0 40px 0",
            lineHeight: 1.6
          }}>
            Autonomous teacher assistance, career intelligence, and code practice. <br />
            Process databanks, bridge career skill gaps, and master algorithms via state-of-the-art AI.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            <button
              onClick={user ? onEnterPlatform : handleGoogleSignIn}
              disabled={authLoading}
              onMouseEnter={() => setHoveredBtn(true)}
              onMouseLeave={() => setHoveredBtn(false)}
              style={{
                background: hoveredBtn ? "#00F0FF" : "transparent",
                border: `1px solid ${hoveredBtn ? "#00F0FF" : "#fff"}`,
                color: hoveredBtn ? "#000" : "#fff",
                padding: "16px 32px",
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
              {user ? (
                <>ENTER PLATFORM <ArrowRight size={14} /></>
              ) : (
                <>INITIALIZE WITH GOOGLE <ArrowRight size={14} /></>
              )}
            </button>
          </div>
        </section>

        <section className="landing-hero-right" style={{ 
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at center, rgba(0,240,255,0.02) 0%, transparent 70%)"
        }}>
          <div style={{ width: "100%", height: "85%", opacity: 0.9 }}>
            <ProfessorScene 
              currentGesture="explaining" 
              currentEmotion="neutral" 
              isPlaying={true} 
              teacherModel="robo" 
            />
          </div>
          
          {/* HUD Overlay Elements */}
          <div className="landing-hud" style={{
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

        <section style={{ padding: "8vh clamp(16px, 4vw, 24px)", borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <h3 style={{
              fontFamily: "'EB Garamond', serif",
              fontSize: "clamp(28px, 5vw, 40px)",
              fontWeight: 300,
              margin: "0 0 16px 0"
            }}>
              Project Overview
            </h3>
            <p style={{ color: "#666", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase" }}>
              Main systems integrated
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 }}>
            <div className="module-card" style={{ padding: "clamp(20px, 4vw, 32px)" }}>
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
              <Terminal size={26} style={{ color: "#00F0FF", marginBottom: 20 }} />
              <div style={{ color: "#00F0FF", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>
                Module 02
              </div>
              <h4 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "0.1em", margin: "0 0 12px 0" }}>
                AI Skill Gap Analyzer
              </h4>
              <p style={{ color: "#888", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                Data-driven job readiness scoring. Compare resumes to target job descriptions and generate personal skill roadmaps.
              </p>
            </div>
            <div className="module-card" style={{ padding: 32 }}>
              <Code2 size={26} style={{ color: "#6c63ff", marginBottom: 20 }} />
              <div style={{ color: "#6c63ff", fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 8 }}>
                Module 03
              </div>
              <h4 style={{ fontSize: 16, fontWeight: 600, letterSpacing: "0.1em", margin: "0 0 12px 0" }}>
                CodeForge AI
              </h4>
              <p style={{ color: "#888", fontSize: 13, lineHeight: 1.6, margin: 0 }}>
                Resume-aware AI coding problems, live execution sandbox, Socratic hint coach, and 30-day practice roadmap.
              </p>
            </div>
          </div>
        </section>
      </div>
    )
  }
