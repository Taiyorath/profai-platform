import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  db, auth, generateApiKey,
  collection, doc, addDoc, deleteDoc, onSnapshot,
  query, where, serverTimestamp, getDoc, updateDoc
} from '../firebase'
import { signInAnonymously } from 'firebase/auth'
import './Dashboard.css'

async function ensureAuth() {
  if (auth.currentUser) return auth.currentUser
  return new Promise((resolve) => {
    const unsub = auth.onAuthStateChanged((user) => {
      if (user) { unsub(); resolve(user) }
      else {
        signInAnonymously(auth)
          .then((cred) => { unsub(); resolve(cred.user) })
          .catch(() => { unsub(); resolve(null) })
      }
    })
  })
}

// ─── local-only project storage (fallback when Firebase is unavailable) ───────
const LS_KEY = 'vision_projects_local'
function getLocalProjects(): any[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]') } catch { return [] }
}
function saveLocalProjects(projects: any[]): void {
  localStorage.setItem(LS_KEY, JSON.stringify(projects))
}

export default function VisionDashboard() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState(getLocalProjects)
  const [loading, setLoading] = useState(true)
  const [fbOk, setFbOk] = useState(false)         // is Firebase connected?
  const [showModal, setShowModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newClasses, setNewClasses] = useState('')
  const [baseModel, setBaseModel] = useState('yolov8n')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [selectedProject, setSelectedProject] = useState(
    () => localStorage.getItem('vision_selected_project') || null
  )
  const unsubRef = useRef<(() => void) | null>(null)

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  // ── Subscribe to Firestore once auth resolves ───────────────────────────────
  useEffect(() => {
    const unsubAuth = (auth as any).onAuthStateChanged((user: any) => {
      if (!user) {
        // Not signed in yet — show local data, still loading
        setLoading(false)
        return
      }
      const uid = user.uid

      // Unsubscribe any previous listener
      if (unsubRef.current) unsubRef.current()

      const q = query(
        collection(db, 'vision_projects'),
        where('owner_id', '==', uid)
      )

      unsubRef.current = onSnapshot(q,
        (snap) => {
          const fbProjects = snap.docs.map(d => ({ id: d.id, ...d.data() }))
          fbProjects.sort((a: any, b: any) => (b.created_at?.seconds || 0) - (a.created_at?.seconds || 0))

          // Merge with any local-only projects not yet pushed
          const localOnly = getLocalProjects().filter(lp => lp._local)
          const merged = [...fbProjects, ...localOnly]

          setProjects(merged)
          saveLocalProjects(merged)
          setFbOk(true)
          setLoading(false)
        },
        (err) => {
          console.warn('Firestore unavailable:', err.code)
          // Fall back to local storage
          setProjects(getLocalProjects())
          setFbOk(false)
          setLoading(false)
        }
      )
    })

    return () => {
      unsubAuth()
      if (unsubRef.current) unsubRef.current()
    }
  }, [])

  // ── Create Project ──────────────────────────────────────────────────────────
  const handleCreate = async () => {
    const name = newName.trim()
    const rawClasses = newClasses.trim()
    if (!name) { setError('Project name is required'); return }
    if (!rawClasses) { setError('At least one class is required'); return }

    setCreating(true)
    setError('')

    const classes = rawClasses.split(',').map(c => c.trim()).filter(Boolean)

    try {
      // ← KEY FIX: always ensure we have a valid auth session
      const user: any = await ensureAuth()

      if (user) {
        // ── Firebase path ────────────────────────────────────────────────────
        const projectId = `proj_${Date.now().toString(36)}`
        const apiKey = generateApiKey()

        const docRef = await addDoc(collection(db, 'vision_projects'), {
          name,
          owner_id: user.uid,
          classes,
          base_model: baseModel,
          api_key: apiKey,
          status: 'active',
          version: 'v1',
          created_at: serverTimestamp(),
          stats: { total_images: 0, labeled_images: 0, models_trained: 0, total_predictions: 0 }
        })

        localStorage.setItem('vision_selected_project', docRef.id)
        localStorage.setItem('vision_project_classes', JSON.stringify(classes))
        setSelectedProject(docRef.id)
        showToast(`✓ Project "${name}" saved to Firebase!`)
      } else {
        // ── Local fallback (no auth available) ──────────────────────────────
        const projectId = `local_${Date.now().toString(36)}`
        const apiKey = generateApiKey()
        const newProject = {
          id: projectId, name, owner_id: 'local', classes,
          base_model: baseModel, api_key: apiKey, status: 'active', version: 'v1',
          created_at: { seconds: Math.floor(Date.now() / 1000) },
          stats: { total_images: 0, labeled_images: 0, models_trained: 0, total_predictions: 0 },
          _local: true,
        }
        const updated = [newProject, ...getLocalProjects()]
        saveLocalProjects(updated)
        setProjects(updated)
        localStorage.setItem('vision_selected_project', projectId)
        localStorage.setItem('vision_project_classes', JSON.stringify(classes))
        setSelectedProject(projectId)
        showToast(`✓ Project "${name}" created (local mode)`)
      }

      setShowModal(false)
      setNewName('')
      setNewClasses('')
      setBaseModel('yolov8n')
      navigate('/upload')
    } catch (e) {
      setError('Failed: ' + (e as Error).message)
    } finally {
      setCreating(false)
    }
  }


  const selectProject = (id: string) => {
    localStorage.setItem('vision_selected_project', id)
    const p = projects.find(x => x.id === id)
    if (p?.classes) localStorage.setItem('vision_project_classes', JSON.stringify(p.classes))
    setSelectedProject(id)
    showToast('Project selected')
  }

  const deleteProject = async (id: string) => {
    if (!confirm('Delete this project?')) return
    try {
      if (fbOk) await deleteDoc(doc(db, 'vision_projects', id))
      const updated = projects.filter(p => p.id !== id)
      saveLocalProjects(updated)
      setProjects(updated)
      if (selectedProject === id) {
        localStorage.removeItem('vision_selected_project')
        setSelectedProject(null)
      }
      showToast('Project deleted')
    } catch (e) {
      showToast('Delete failed: ' + (e as Error).message)
    }
  }

  // ── Computed stats ───────────────────────────────────────────────────────────
  const stats = {
    activeProjects: projects.length,
    totalImages: projects.reduce((a, p) => a + (p.stats?.total_images || 0), 0),
    modelsTrained: projects.reduce((a, p) => a + (p.stats?.models_trained || 0), 0),
    apiPredictions: projects.reduce((a, p) => a + (p.stats?.total_predictions || 0), 0),
  }

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="breadcrumb">
            VISION AI BUILDER
            <span style={{ marginLeft: 8, fontSize: '.65rem', color: fbOk ? '#00ff88' : '#888' }}>
              {fbOk ? '● Firebase live' : '○ Local mode'}
            </span>
          </div>
          <h1>Vision Projects</h1>
          <p className="subtitle">Build, train, and deploy custom object detection models</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => { setShowModal(true); setError('') }}
          style={{ cursor: 'pointer' }}
        >
          + New Project
        </button>
      </div>

      {/* Stats */}
      <div className="stats-row">
        {[
          { value: stats.activeProjects, label: 'Active Projects' },
          { value: stats.totalImages, label: 'Total Images' },
          { value: stats.modelsTrained, label: 'Models Trained' },
          { value: stats.apiPredictions, label: 'API Predictions' },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-value">{loading ? '—' : s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Selected project banner */}
      {selectedProject && projects.find(p => p.id === selectedProject) && (
        <div style={{
          padding: '.6rem 1rem', background: 'rgba(0,255,136,0.06)',
          border: '1px solid rgba(0,255,136,0.25)', borderRadius: 6,
          fontSize: '.8rem', color: '#00ff88', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>
          <span>● Active: <strong>{projects.find(p => p.id === selectedProject)?.name}</strong></span>
          <span style={{ color: '#666', fontSize: '.72rem' }}>→ Navigate via sidebar</span>
        </div>
      )}

      <div className="section-label">YOUR PROJECTS</div>

      {/* Loading */}
      {loading && projects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text3)' }}>
          <div style={{ fontSize: '1.4rem', marginBottom: '.5rem', animation: 'spin 1s linear infinite' }}>⟳</div>
          Connecting to Firebase...
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map(p => {
            const labeled = p.stats?.labeled_images || 0
            const total = p.stats?.total_images || 0
            const pct = total > 0 ? Math.round((labeled / total) * 100) : 0
            const isSelected = selectedProject === p.id
            return (
              <div
                key={p.id}
                className="project-card"
                style={{
                  border: isSelected ? '1px solid rgba(0,255,136,0.6)' : undefined,
                  cursor: 'pointer',
                  position: 'relative'
                }}
                onClick={() => selectProject(p.id)}
              >
                {/* Delete */}
                <button
                  onClick={e => { e.stopPropagation(); deleteProject(p.id) }}
                  style={{
                    position: 'absolute', top: 8, right: 8,
                    background: 'none', border: 'none', color: '#555',
                    cursor: 'pointer', fontSize: '1rem', lineHeight: 1, padding: 2
                  }}
                  title="Delete project"
                >✕</button>

                <div className="project-header-row">
                  <span className="project-badge">{p.base_model || 'YOLOv8n'}</span>
                  <span className={`project-status ${p.status === 'live' ? 'active-status' : 'training-status'}`}>
                    {p.status === 'live' ? '● LIVE' : p.status === 'training' ? '⚙ TRAINING' : '○ ACTIVE'}
                  </span>
                </div>
                <div className="project-name">{p.name}</div>
                <div className="project-meta">
                  {(p.classes || []).length} classes · {total} images · {p.version || 'v1'}
                  {p._local && <span style={{ color: '#666', marginLeft: 6 }}>(local)</span>}
                </div>
                <div className="progress-bar-wrap">
                  <div className="progress-bar-label">
                    <span>Labeled</span><span>{labeled} / {total}</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="project-actions" onClick={e => e.stopPropagation()}>
                  <button className="btn-ghost" onClick={() => { selectProject(p.id); navigate('/upload') }}>Upload</button>
                  <button className="btn-ghost" onClick={() => { selectProject(p.id); navigate('/annotate') }}>Annotate</button>
                  <button className="btn-ghost" onClick={() => { selectProject(p.id); navigate('/train') }}>Train</button>
                  <button
                    className={`btn-outline${p.status !== 'live' ? ' disabled' : ''}`}
                    onClick={() => { if (p.status === 'live') { selectProject(p.id); navigate('/deploy') } }}
                  >Deploy →</button>
                </div>
              </div>
            )
          })}

          {/* Empty state */}
          {projects.length === 0 && !loading && (
            <div
              className="project-card new-project-card"
              onClick={() => { setShowModal(true); setError('') }}
              style={{ cursor: 'pointer' }}
            >
              <div className="new-project-inner">
                <div className="new-project-icon">+</div>
                <div className="new-project-text">Create Your First Project</div>
                <div className="new-project-sub">Upload → Annotate → Train → Deploy</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── New Project Modal ───────────────────────────────────────────────── */}
      {showModal && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem'
        }}>
          {/* Backdrop */}
          <div
            onClick={() => setShowModal(false)}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)' }}
          />

          {/* Box */}
          <div style={{
            position: 'relative', width: '100%', maxWidth: 480,
            background: '#111', border: '1px solid #333', borderRadius: 12,
            padding: '1.5rem', boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
            animation: 'modalIn .25s ease'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <span style={{ fontWeight: 600, fontSize: '1rem', color: '#fff' }}>New Vision Project</span>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: '1.2rem' }}
              >✕</button>
            </div>

            {error && (
              <div style={{
                marginBottom: '1rem', padding: '.7rem', borderRadius: 6,
                background: 'rgba(255,60,60,0.1)', border: '1px solid rgba(255,60,60,0.3)',
                color: '#ff9999', fontSize: '.82rem'
              }}>{error}</div>
            )}

            {/* Project Name */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '.72rem', color: '#888', letterSpacing: '.06em', marginBottom: '.4rem', textTransform: 'uppercase' }}>
                Project Name *
              </label>
              <input
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                placeholder="e.g. Student Focus Detector"
                style={{
                  width: '100%', padding: '.75rem', background: '#1a1a1a',
                  border: '1px solid #333', borderRadius: 6, color: '#fff',
                  outline: 'none', fontFamily: 'inherit', fontSize: '.9rem',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Classes */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '.72rem', color: '#888', letterSpacing: '.06em', marginBottom: '.4rem', textTransform: 'uppercase' }}>
                Classes (comma-separated) *
              </label>
              <input
                value={newClasses}
                onChange={e => setNewClasses(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                placeholder="face, focused, stressed, confused"
                style={{
                  width: '100%', padding: '.75rem', background: '#1a1a1a',
                  border: '1px solid #333', borderRadius: 6, color: '#fff',
                  outline: 'none', fontFamily: 'inherit', fontSize: '.9rem',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Base Model */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '.72rem', color: '#888', letterSpacing: '.06em', marginBottom: '.4rem', textTransform: 'uppercase' }}>
                Base Model
              </label>
              <select
                value={baseModel}
                onChange={e => setBaseModel(e.target.value)}
                style={{
                  width: '100%', padding: '.75rem', background: '#1a1a1a',
                  border: '1px solid #333', borderRadius: 6, color: '#fff',
                  outline: 'none', fontFamily: 'inherit', fontSize: '.9rem',
                  boxSizing: 'border-box', cursor: 'pointer'
                }}
              >
                <option value="yolov8n">YOLOv8n — Nano (Fastest, recommended)</option>
                <option value="yolov8s">YOLOv8s — Small (More accurate)</option>
                <option value="yolov8m">YOLOv8m — Medium (Best accuracy)</option>
              </select>
            </div>

            {/* Submit */}
            <button
              onClick={handleCreate}
              disabled={creating}
              style={{
                width: '100%', padding: '.85rem',
                background: creating ? '#333' : '#fff', color: '#000',
                border: 'none', borderRadius: 8,
                fontWeight: 700, fontSize: '.9rem',
                cursor: creating ? 'not-allowed' : 'pointer',
                transition: 'all .15s'
              }}
            >
              {creating ? 'Creating project...' : 'Create Project →'}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: '#111', border: '1px solid #333', color: '#fff',
          padding: '.6rem 1.4rem', borderRadius: 8, fontSize: '.82rem', zIndex: 9999
        }}>{toast}</div>
      )}

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: scale(.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1)   translateY(0); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  )
}
