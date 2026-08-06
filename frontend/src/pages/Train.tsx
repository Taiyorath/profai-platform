import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTraining, useImages } from '../hooks/useVisionData'
import { auth } from '../firebase'
import { signInAnonymously } from 'firebase/auth'
import './Train.css'

function getActiveProject() { return localStorage.getItem('vision_selected_project') || null }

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

export default function Train() {
  const navigate = useNavigate()
  const projectId = getActiveProject()
  const { jobs, loading: jobsLoading, startJob, cancelJob } = useTraining(projectId)
  const { images, labeled } = useImages(projectId)

  const [epochs, setEpochs] = useState(30)
  const [baseModel, setBaseModel] = useState('yolov8n')
  const [imageSize, setImageSize] = useState(640)
  const [batchSize, setBatchSize] = useState(8)
  const [augmentation, setAugmentation] = useState(true)
  const [starting, setStarting] = useState(false)
  const [toast, setToast] = useState('')
  const logRef = useRef(null)

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000) }

  // Auto-scroll logs
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [jobs])

  const activeJob = jobs.find(j => j.status === 'running' || j.status === 'queued')
  const completedJobs = jobs.filter(j => j.status === 'complete' || j.status === 'cancelled')

  const handleStartTraining = async () => {
    if (!projectId) { showToast('No project selected'); return }
    if (labeled < 5) { showToast(`Need at least 5 labeled images (you have ${labeled})`); return }
    setStarting(true)
    try {
      await ensureAuth()
      await startJob({ epochs, baseModel, imageSize, batchSize, augmentation })
      showToast('⚙ Training job started!')
    } catch (e) {
      showToast('Failed to start: ' + e.message)
    } finally {
      setStarting(false)
    }
  }

  const handleCancelJob = async (jobId) => {
    try {
      await cancelJob(jobId)
      showToast('Training cancelled')
    } catch (e) {
      showToast('Cancel failed: ' + e.message)
    }
  }

  const pct = activeJob
    ? Math.round((activeJob.epoch_current / activeJob.epoch_total) * 100)
    : 0

  if (!projectId) {
    return (
      <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '1rem' }}>
        <div style={{ color: 'var(--text2)' }}>No project selected</div>
        <button className="btn-primary" onClick={() => navigate('/')}>← Go to Dashboard</button>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="breadcrumb" onClick={() => navigate('/')}>← BACK TO DASHBOARD</div>
          <h1>Model Training</h1>
          <p className="subtitle">
            {images.length} images · {labeled} labeled
            {labeled < 5 && <span style={{ color: '#ff8888', marginLeft: 8 }}>⚠ Need at least 5 labeled images</span>}
          </p>
        </div>
      </div>

      <div className="train-layout">
        {/* Config Panel */}
        <div className="train-config">
          <div className="section-label">TRAINING CONFIGURATION</div>
          <div className="config-grid">
            <div className="config-item">
              <label>Base Model</label>
              <select value={baseModel} onChange={e => setBaseModel(e.target.value)} disabled={!!activeJob}>
                <option value="yolov8n">YOLOv8n (Nano — Fast)</option>
                <option value="yolov8s">YOLOv8s (Small — Balanced)</option>
                <option value="yolov8m">YOLOv8m (Medium — Accurate)</option>
              </select>
            </div>
            <div className="config-item">
              <label>Epochs</label>
              <input
                type="number" value={epochs} min={5} max={200}
                disabled={!!activeJob}
                onChange={e => setEpochs(parseInt(e.target.value) || 30)}
              />
            </div>
            <div className="config-item">
              <label>Image Size</label>
              <select value={imageSize} onChange={e => setImageSize(parseInt(e.target.value))} disabled={!!activeJob}>
                <option value={640}>640×640</option>
                <option value={416}>416×416</option>
                <option value={320}>320×320</option>
              </select>
            </div>
            <div className="config-item">
              <label>Batch Size</label>
              <input type="number" value={batchSize} min={1} max={32} disabled={!!activeJob}
                onChange={e => setBatchSize(parseInt(e.target.value) || 8)} />
            </div>
            <div className="config-item full">
              <label>Data Augmentation</label>
              <div className="toggle-row">
                <label className="toggle">
                  <input type="checkbox" checked={augmentation} onChange={e => setAugmentation(e.target.checked)} disabled={!!activeJob} />
                  <span className="toggle-slider" />
                </label>
                <span>Flip · HSV Shift · Rotation · GaussNoise</span>
              </div>
            </div>
          </div>

          {/* Dataset summary */}
          <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 6, fontSize: '.8rem' }}>
            <div style={{ color: 'var(--text3)', marginBottom: '.5rem', fontSize: '.7rem', letterSpacing: '.1em' }}>DATASET SUMMARY</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.5rem' }}>
              <div><span style={{ color: 'var(--text3)' }}>Total images:</span> <strong>{images.length}</strong></div>
              <div><span style={{ color: 'var(--text3)' }}>Labeled:</span> <strong style={{ color: labeled >= 5 ? '#00ff88' : '#ff8888' }}>{labeled}</strong></div>
              <div><span style={{ color: 'var(--text3)' }}>Train split:</span> <strong>{images.filter(i => i.split === 'train').length}</strong></div>
              <div><span style={{ color: 'var(--text3)' }}>Val split:</span> <strong>{images.filter(i => i.split === 'val').length}</strong></div>
            </div>
          </div>

          <button
            className="btn-primary large"
            onClick={handleStartTraining}
            disabled={!!activeJob || starting || labeled < 5}
            style={{ opacity: (!!activeJob || starting || labeled < 5) ? .5 : 1, cursor: (!!activeJob || starting) ? 'not-allowed' : 'pointer' }}
          >
            {starting ? 'Starting...' : activeJob ? 'Training in progress...' : '⚙ Start Training'}
          </button>
        </div>

        {/* Monitor Panel */}
        <div className="train-monitor">
          <div className="section-label">TRAINING MONITOR</div>

          {!activeJob && !jobsLoading && jobs.length === 0 && (
            <div className="train-idle">
              <div className="idle-icon">⚙</div>
              <div className="idle-text">No active training job</div>
              <div className="idle-sub">Configure settings and click Start Training</div>
            </div>
          )}

          {activeJob && (
            <div className="train-active">
              <div className="train-status-bar">
                <span className="train-badge">⚙ TRAINING {activeJob.version}</span>
                <button className="btn-ghost small danger" onClick={() => handleCancelJob(activeJob.id)}>Cancel</button>
              </div>
              <div className="epoch-row">
                <span>Epoch {activeJob.epoch_current} / {activeJob.epoch_total}</span>
                <span>{pct}%</span>
              </div>
              <div className="big-progress-track">
                <div className="big-progress-fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="metrics-grid">
                {[
                  { label: 'Box Loss', val: activeJob.metrics?.boxLoss || '—', trend: '↓' },
                  { label: 'Class Loss', val: activeJob.metrics?.clsLoss || '—', trend: '↓' },
                  { label: 'mAP@50', val: activeJob.metrics?.map50 || '—', trend: '↑', hi: true },
                  { label: 'Epoch', val: `${activeJob.epoch_current}/${activeJob.epoch_total}`, trend: '' },
                ].map(m => (
                  <div key={m.label} className={`metric-box${m.hi ? ' highlight' : ''}`}>
                    <div className="metric-label">{m.label}</div>
                    <div className="metric-value">{m.val}</div>
                    <div className="metric-trend">{m.trend}</div>
                  </div>
                ))}
              </div>
              <div className="log-box" ref={logRef}>
                {(activeJob.logs || []).map((l, i) => <div key={i}>{l}</div>)}
                {(!activeJob.logs || activeJob.logs.length === 0) && (
                  <div style={{ color: 'var(--text3)', fontStyle: 'italic' }}>Initializing training job...</div>
                )}
              </div>
            </div>
          )}

          {/* Most recent completed job */}
          {!activeJob && completedJobs.length > 0 && completedJobs[0].status === 'complete' && (
            <div className="train-complete">
              <div className="complete-icon">✓</div>
              <div className="complete-title">Model Ready!</div>
              <div className="complete-sub">
                {completedJobs[0].version} · mAP@50: {completedJobs[0].final_map50 || '—'} · {completedJobs[0].base_model}
              </div>
              <button className="btn-primary" onClick={() => navigate('/deploy')}>Go to Deploy →</button>
            </div>
          )}
        </div>
      </div>

      {/* Job History from Firestore */}
      {completedJobs.length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: '2rem' }}>JOB HISTORY (Firebase)</div>
          <div className="job-table">
            <div className="job-row header-row">
              <span>Version</span><span>Model</span><span>Epochs</span><span>mAP@50</span><span>Status</span><span>Started</span>
            </div>
            {completedJobs.map(j => (
              <div className="job-row" key={j.id}>
                <span>{j.version}</span>
                <span>{j.base_model}</span>
                <span>{j.config?.epochs || j.epoch_total}</span>
                <span>{j.final_map50 || '—'}</span>
                <span className={`pill ${j.status === 'complete' ? 'pill-green' : 'pill-red'}`}>
                  {j.status === 'complete' ? 'Complete' : 'Cancelled'}
                </span>
                <span style={{ fontSize: '.75rem', color: 'var(--text3)' }}>
                  {j.started_at?.toDate ? j.started_at.toDate().toLocaleDateString() : 'Just now'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
