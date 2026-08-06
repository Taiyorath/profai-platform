import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Background3D from "./Background3D";

const CloudLogo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: 22, height: 22 }}>
    <path d="M17.5 19c2.5 0 4.5-2 4.5-4.5 0-2-1.3-3.7-3.2-4.2-.3-3.1-2.9-5.3-5.8-5.3-2.3 0-4.3 1.4-5.1 3.4C5.1 8.1 3 10.1 3 12.5c0 2.5 2 4.5 4.5 4.5h10"/>
    <path d="M12 13v-4"/>
    <path d="m9 12 3-3 3 3"/>
  </svg>
);

export default function LandingPage() {
  const features = [
    {
      title: "90s Average Deploy Time",
      desc: "Fastest deployment pipeline for scikit-learn models.",
      icon: "⚡"
    },
    {
      title: "Zero DevOps Knowledge",
      desc: "Auto-generated Dockerfiles and API wrappers.",
      icon: "📦"
    },
    {
      title: "HTTPS Live Endpoints",
      desc: "Production-ready URLs on Google Cloud Run.",
      icon: "🌐"
    },
    {
      title: "AI Auto-Scaling",
      desc: "Smart prediction-based scaling for heavy loads.",
      icon: "🧠"
    }
  ];

  return (
    <div className="landing-container">
      <Background3D />
      
      <nav className="landing-nav">
        <div className="header-logo">
          <div className="header-logo-icon">
            <CloudLogo />
          </div>
          SwiftML
        </div>
        <div className="nav-auth">
          <Link to="/auth?mode=login" className="btn-ghost">Sign In</Link>
          <Link to="/auth?mode=signup" className="neon-button-sm">Sign Up</Link>
        </div>
      </nav>

      <main className="landing-hero">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="hero-content"
        >
          <div className="hero-badge">AI-POWERED DEPLOYMENT</div>
          <h1 className="hero-title">
            Deploy ML models <br />
            <span className="accent-text">in 90 seconds</span>
          </h1>
          <p className="hero-subtitle">
            Upload your .pkl or .joblib file — we handle the Dockerization, 
            API wrapping, and hosting on Google Cloud Run.
          </p>
          <div className="hero-cta">
            <Link to="/auth?mode=signup" className="neon-button-lg">
              Get Started for Free
            </Link>
          </div>
        </motion.div>

        <div className="hero-grid">
          {features.map((f, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card feature-card"
            >
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </main>

      <section className="project-details glass-panel">
        <h2>How It Works</h2>
        <div className="step-list">
          <div className="step-item">
            <span className="step-num">01</span>
            <div>
              <h4>Upload Model</h4>
              <p>Simply drag and drop your scikit-learn model parameters.</p>
            </div>
          </div>
          <div className="step-item">
            <span className="step-num">02</span>
            <div>
              <h4>Neural Verification</h4>
              <p>AI scans the model to generate the perfect API wrapper schema.</p>
            </div>
          </div>
          <div className="step-item">
            <span className="step-num">03</span>
            <div>
              <h4>Cloud Propagation</h4>
              <p>Automatic containerization and deployment to edge nodes.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <p>© 2026 SwiftML · Advanced Cloud Infrastructure</p>
      </footer>
    </div>
  );
}
