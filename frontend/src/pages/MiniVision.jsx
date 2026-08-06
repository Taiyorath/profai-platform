import { Routes, Route, NavLink, MemoryRouter } from 'react-router-dom'
import './Dashboard.css'
import './Annotate.css'
import './Deploy.css'
import './Train.css'
import './Upload.css'

import VisionDashboard from './VisionDashboard'
import Upload from './Upload'
import Annotate from './Annotate'
import Train from './Train'
import Deploy from './Deploy'

function Sidebar({ onExit }) {
  return (
    <nav style={{
      width: '260px',
      background: '#0a0a0a',
      borderRight: '1px solid #222',
      display: 'flex',
      flexDirection: 'column',
      padding: '1.5rem',
      height: '100%'
    }}>
      <button 
        onClick={onExit}
        style={{
          marginBottom: '1.5rem',
          padding: '0.6rem 0.8rem',
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid #333',
          color: '#aaa',
          borderRadius: '6px',
          cursor: 'pointer',
          textAlign: 'left',
          transition: 'all 0.2s',
          fontSize: '0.8rem',
          letterSpacing: '0.05em',
          textTransform: 'uppercase',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.borderColor = '#00F0FF';
          e.currentTarget.style.color = '#00F0FF';
          e.currentTarget.style.background = 'rgba(0,240,255,0.05)';
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.borderColor = '#333';
          e.currentTarget.style.color = '#aaa';
          e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
        }}
      >
        ← Back to Main Terminal
      </button>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.8rem',
        marginBottom: '2rem',
        color: '#fff',
        fontWeight: 'bold',
        fontSize: '1.2rem'
      }}>
        <span style={{ color: '#00ff88' }}>⬡</span>
        <span>VisionAI</span>
      </div>
      
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
        flex: 1
      }}>
        {[
          { path: '/', label: 'Dashboard', icon: '▣' },
          { path: '/upload', label: 'Upload', icon: '↑' },
          { path: '/annotate', label: 'Annotate', icon: '⬚' },
          { path: '/train', label: 'Train', icon: '⚙' },
          { path: '/deploy', label: 'Deploy', icon: '⟡' }
        ].map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            style={({ isActive }) => ({
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              padding: '0.8rem 1rem',
              borderRadius: '6px',
              textDecoration: 'none',
              color: isActive ? '#fff' : '#888',
              background: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              transition: 'all 0.2s ease',
              fontWeight: isActive ? 600 : 400
            })}
          >
            <span style={{ width: '20px', textAlign: 'center' }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        {/* Demo page — static HTML, opens in new tab */}
        <a
          href="/vision_demo.html"
          target="_blank"
          rel="noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            padding: '0.8rem 1rem',
            borderRadius: '6px',
            textDecoration: 'none',
            color: '#00ff88',
            background: 'rgba(0,255,136,.06)',
            border: '1px solid rgba(0,255,136,.2)',
            transition: 'all 0.2s ease',
            fontWeight: 500,
            fontSize: '.9rem',
            marginTop: '.5rem'
          }}
        >
          <span style={{ width: '20px', textAlign: 'center' }}>🚀</span>
          Live Demo
        </a>
      </div>
    </nav>
  )
}

export default function MiniVision({ onBack }) {
  return (
    <MemoryRouter>
      <div style={{
        display: 'flex',
        height: '100vh',
        width: '100vw',
        background: '#000',
        color: '#fff',
        fontFamily: "'Inter', sans-serif"
      }}>
        <Sidebar onExit={onBack} />
        <main style={{
          flex: 1,
          overflowY: 'auto',
          background: '#000',
          position: 'relative'
        }}>
          <Routes>
            <Route path="/" element={<VisionDashboard />} />
            <Route path="/upload" element={<Upload />} />
            <Route path="/annotate" element={<Annotate />} />
            <Route path="/train" element={<Train />} />
            <Route path="/deploy" element={<Deploy />} />
          </Routes>
        </main>
      </div>
    </MemoryRouter>
  )
}
