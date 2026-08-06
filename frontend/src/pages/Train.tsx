import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useImages } from '../hooks/useVisionData'
import './Train.css'

const BACKEND = import.meta.env.VITE_BACKEND_URL || 'https://profai-platform.onrender.com'

function getActiveProject() { return localStorage.getItem('vision_selected_project') || null }
function getProjectMeta() {
  try { return JSON.parse(localStorage.getItem('vision_project_meta') || '{}') }
  catch { return {} }
}

export default function Train() {
  const navigate = useNavigate()
  const projectId = getActiveProject()
  const projectMeta = getProjectMeta()
  const { images, labeled } = useImages(projectId)

  const [epochs, setEpochs]       = useState(30)
  const [baseModel, setBaseModel] = useState('yolov8n')
  const [imageSize, setImageSize] = useState(416)
  const [batchSize, setBatchSize] = useState(4)
  const [starting, setStarting]   = useState(false)
  const [toast, setToast]         = useState('')
  const [logs, setLogs]           = useState<string[]>([])
  const [isTraining, setIsTraining] = useState(false)
  const [trainError, setTrainError] = useState('')
  const [metrics, setMetrics]     = useState<any>(null)
  const [trainComplete, setTrainComplete] = useState(false)
  const [syncStatus, setSyncStatus] = useState('') // 'syncing' | 'done' | 'error'
  const logRef = useRef<HTMLDivElement>(null)

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 4000) }

  // Auto-scroll logs
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [logs])

  // Check if backend already has images for this project
  const [backendImages, setBackendImages] = useState(0)
  const [backendLabeled, setBackendLabeled] = useState(0)

  useEffect(() => {
    if (!projectId) return
    fetch(`${BACKEND}/api/vision/train/status/${projectId}`)
      .then(r => r.json())
      .then(d => {
        setBackendImages(d.images || 0)
        setBackendLabeled(d.labeled || 0)
        if (d.trained) {
          setMetrics(d.metrics)
          setTrainComplete(true)
        }
      })
      .catch(() => {})
  }, [projectId])

  // ── Step 1: Sync images to backend ────────────────────────────────────────
  const syncToBackend = async () => {
    if (!projectId) return 0
    setSyncStatus('syncing')
    setLogs(['📤 Syncing images and annotations to backend...'])

    let classes: string[] = projectMeta.classes || []

    // Get all images from IndexedDB
    const db = await openIndexedDB()
    const allImages = await getAllImages(db, projectId)

    let uploaded = 0
    let annotated = 0

    for (const img of allImages) {
      try {
        // Upload image bytes
        const blob = new Blob([img.data], { type: img.mimeType || 'image/jpeg' })
        const formData = new FormData()
        formData.append('file', blob, img.id + '.' + (img.ext || 'jpg'))
        await fetch(`${BACKEND}/api/vision/images/${projectId}`, {
          method: 'POST',
          body: formData
        })
        uploaded++

        // Read annotations from localStorage
        const annRaw = localStorage.getItem(`vision_ann_${img.id}`)
        const boxes = annRaw ? JSON.parse(annRaw) : (img.annotations || [])

        if (boxes && boxes.length > 0) {
          // Collect classes dynamically
          boxes.forEach((b: any) => {
            if (b.label && !classes.includes(b.label)) {
              classes.push(b.label)
            }
          })

          const normalizedBoxes = boxes.map((b: any) => ({
            label: b.label || classes[0] || 'object',
            x_center: b.bbox_normalized?.x_center ?? (b.x && b.w ? (b.x + b.w / 2) / 640 : 0.5),
            y_center: b.bbox_normalized?.y_center ?? (b.y && b.h ? (b.y + b.h / 2) / 640 : 0.5),
            width: b.bbox_normalized?.width ?? (b.w ? Math.abs(b.w) / 640 : 0.2),
            height: b.bbox_normalized?.height ?? (b.h ? Math.abs(b.h) / 640 : 0.2),
          }))

          await fetch(`${BACKEND}/api/vision/annotations/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              image_id: img.id,
              classes,
              boxes: normalizedBoxes
            })
          })
          annotated++
          setLogs(prev => [...prev, `✅ Synced image ${img.id} (${boxes.length} box(es): ${boxes.map((b: any) => b.label).join(', ')})`])
        } else {
          setLogs(prev => [...prev, `ℹ️ Image ${img.id} uploaded (no annotations found)`])
        }
      } catch (e: any) {
        setLogs(prev => [...prev, `⚠️ Failed to sync ${img.id}: ${e.message}`])
      }
    }

    // Save updated classes to meta
    projectMeta.classes = classes
    localStorage.setItem('vision_project_meta', JSON.stringify(projectMeta))

    setBackendImages(uploaded)
    setBackendLabeled(annotated)
    setSyncStatus('done')
    setLogs(prev => [...prev, `✅ Sync complete: ${uploaded} images uploaded, ${annotated} labeled in MongoDB Atlas`])
    return annotated
  }

  // ── Step 2: Start Real Training ───────────────────────────────────────────
  const handleStartTraining = async () => {
    if (!projectId) { showToast('No project selected'); return }
    
    setIsTraining(true)
    setTrainComplete(false)
    setTrainError('')
    setLogs([])
    setMetrics(null)

    try {
      // Sync images to backend first
      const labeledCount = await syncToBackend()
      
      if (!labeledCount || labeledCount < 1) {
        setTrainError('No labeled images were synced. Please annotate at least 1 image first.')
        setIsTraining(false)
        return
      }

      const classes: string[] = projectMeta.classes || []
      const apiKey: string = projectMeta.api_key || ''

      setLogs(prev => [...prev, `🚀 Starting real YOLOv8 training: ${labeledCount} labeled images, ${classes.length} classes, ${epochs} epochs...`])

      // Call real training SSE endpoint
      const res = await fetch(`${BACKEND}/api/vision/train/start/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classes,
          epochs,
          imgsz: imageSize,
          batch: batchSize,
          api_key: apiKey,
          project_name: projectMeta.name || projectId,
          base_model: baseModel
        })
      })

      if (!res.ok) {
        const err = await res.text()
        throw new Error(err)
      }

      // Stream SSE events
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value)
        const lines = text.split('\n').filter(l => l.startsWith('data: '))
        for (const line of lines) {
          try {
            const event = JSON.parse(line.slice(6))
            handleTrainingEvent(event)
          } catch {}
        }
      }
    } catch (e: any) {
      setTrainError(e.message)
      setLogs(prev => [...prev, `❌ Error: ${e.message}`])
    } finally {
      setIsTraining(false)
    }
  }

  const handleTrainingEvent = (event: any) => {
    if (event.event === 'start') {
      setLogs(prev => [...prev, `⚙️ ${event.message}`])
    } else if (event.event === 'progress') {
      setLogs(prev => [...prev, `[${event.step}] ${event.message}`])
    } else if (event.event === 'complete') {
      setMetrics(event.metrics)
      setTrainComplete(true)
      setLogs(prev => [...prev,
        `✅ Training complete in ${event.training_time_s}s!`,
        `📊 mAP@50: ${(event.metrics?.map50 * 100).toFixed(1)}%`,
        `📊 Precision: ${(event.metrics?.precision * 100).toFixed(1)}%`,
        `📊 Recall: ${(event.metrics?.recall * 100).toFixed(1)}%`,
        `💾 Model saved as ${event.version}`,
      ])
      // Store version in localStorage for Deploy page
      const meta = getProjectMeta()
      meta.version = event.version
      meta.trained = true
      meta.metrics = event.metrics
      localStorage.setItem('vision_project_meta', JSON.stringify(meta))
      showToast(`🎉 Training complete! Model ${event.version} is ready.`)
    } else if (event.event === 'error') {
      setTrainError(event.message)
      setLogs(prev => [...prev, `❌ ${event.message}`])
    }
  }

  // ── IndexedDB helpers ──────────────────────────────────────────────────────
  const openIndexedDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('VisionAI_DB', 1)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
  }

  const getAllImages = (db: IDBDatabase, pid: string): Promise<any[]> => {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(['images'], 'readonly')
        const store = tx.objectStore('images')
        const req = store.getAll()
        req.onsuccess = () => {
          const all = req.result || []
          resolve(all.filter((img: any) => img.projectId === pid))
        }
        req.onerror = () => resolve([])
      } catch { resolve([]) }
    })
  }

  if (!projectId) {
    return (
      <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '1rem' }}>
        <div style={{ color: 'var(--text2)' }}>No project selected</div>
        <button className="btn-primary" onClick={() => navigate('/')}>← Go to Dashboard</button>
      </div>
    )
  }

  const hasEnoughLocal   = labeled >= 1
  const hasEnoughBackend = backendLabeled >= 1
  const canTrain = hasEnoughLocal || hasEnoughBackend

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="breadcrumb" onClick={() => navigate('/')}>← BACK TO DASHBOARD</div>
          <h1>Model Training</h1>
          <p className="subtitle">
            Local: {images.length} images · {labeled} labeled &nbsp;|&nbsp;
            Backend: {backendImages} images · {backendLabeled} labeled
            {!canTrain && <span style={{ color: '#ff8888', marginLeft: 8 }}>⚠ Upload and annotate at least 1 image first</span>}
          </p>
        </div>
      </div>

      <div className="train-layout">
        {/* Config Panel */}
        <div className="train-config">
          <div className="section-label">TRAINING CONFIGURATION</div>

          {/* Real training notice */}
          <div style={{ marginBottom: '1rem', padding: '.8rem 1rem', background: 'rgba(0,255,136,.05)', border: '1px solid rgba(0,255,136,.2)', borderRadius: 6, fontSize: '.78rem', color: '#00ff88' }}>
            🧠 <strong>Real YOLOv8 Training</strong> — Your annotated images will be synced to the backend and trained with ultralytics YOLOv8.
          </div>

          <div className="config-grid">
            <div className="config-item">
              <label>Base Model</label>
              <select value={baseModel} onChange={e => setBaseModel(e.target.value)} disabled={isTraining}>
                <option value="yolov8n">YOLOv8n (Nano — Fast, CPU)</option>
                <option value="yolov8s">YOLOv8s (Small — Balanced)</option>
              </select>
            </div>
            <div className="config-item">
              <label>Epochs</label>
              <input
                type="number" value={epochs} min={5} max={100}
                disabled={isTraining}
                onChange={e => setEpochs(parseInt(e.target.value) || 30)}
              />
            </div>
            <div className="config-item">
              <label>Image Size</label>
              <select value={imageSize} onChange={e => setImageSize(parseInt(e.target.value))} disabled={isTraining}>
                <option value={416}>416×416 (Recommended)</option>
                <option value={320}>320×320 (Fast)</option>
                <option value={640}>640×640 (Slow on CPU)</option>
              </select>
            </div>
            <div className="config-item">
              <label>Batch Size</label>
              <input type="number" value={batchSize} min={1} max={16} disabled={isTraining}
                onChange={e => setBatchSize(parseInt(e.target.value) || 4)} />
            </div>
          </div>

          {/* Dataset summary */}
          <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg1)', border: '1px solid var(--border)', borderRadius: 6, fontSize: '.8rem' }}>
            <div style={{ color: 'var(--text3)', marginBottom: '.5rem', fontSize: '.7rem', letterSpacing: '.1em' }}>DATASET SUMMARY</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.5rem' }}>
              <div><span style={{ color: 'var(--text3)' }}>Local images:</span> <strong>{images.length}</strong></div>
              <div><span style={{ color: 'var(--text3)' }}>Local labeled:</span> <strong style={{ color: labeled >= 1 ? '#00ff88' : '#ff8888' }}>{labeled}</strong></div>
              <div><span style={{ color: 'var(--text3)' }}>Backend images:</span> <strong>{backendImages}</strong></div>
              <div><span style={{ color: 'var(--text3)' }}>Backend labeled:</span> <strong style={{ color: backendLabeled >= 1 ? '#00ff88' : '#aaa' }}>{backendLabeled}</strong></div>
              <div style={{ gridColumn: '1/-1' }}><span style={{ color: 'var(--text3)' }}>Classes:</span> <strong>{(projectMeta.classes || []).join(', ') || '—'}</strong></div>
            </div>
          </div>

          <button
            className="btn-primary large"
            onClick={handleStartTraining}
            disabled={isTraining || !canTrain}
            style={{ opacity: (isTraining || !canTrain) ? .5 : 1, cursor: isTraining ? 'not-allowed' : 'pointer' }}
          >
            {isTraining ? '⚙ Training in progress...' : '⚙ Start Real Training'}
          </button>
        </div>

        {/* Monitor Panel */}
        <div className="train-monitor">
          <div className="section-label">TRAINING MONITOR</div>

          {!isTraining && !trainComplete && logs.length === 0 && (
            <div className="train-idle">
              <div className="idle-icon">⚙</div>
              <div className="idle-text">No active training job</div>
              <div className="idle-sub">Configure settings and click Start Real Training</div>
            </div>
          )}

          {(isTraining || logs.length > 0) && (
            <div className="train-active">
              <div className="train-status-bar">
                <span className="train-badge">{isTraining ? '⚙ TRAINING IN PROGRESS' : trainComplete ? '✅ TRAINING COMPLETE' : '📋 LOGS'}</span>
              </div>

              {isTraining && (
                <div style={{ padding: '.75rem', marginBottom: '.5rem', background: 'rgba(124,92,255,.08)', borderRadius: 6, fontSize: '.8rem', color: '#a590ff' }}>
                  ⏳ Real training is running on the server. This may take 3–15 minutes depending on dataset size. Do not close the page.
                </div>
              )}

              {syncStatus === 'syncing' && (
                <div style={{ marginBottom: '.5rem', color: '#a590ff', fontSize: '.8rem' }}>📤 Syncing your images to the cloud...</div>
              )}

              {metrics && (
                <div className="metrics-grid" style={{ marginBottom: '.75rem' }}>
                  {[
                    { label: 'mAP@50', val: metrics.map50 ? (metrics.map50 * 100).toFixed(1) + '%' : '—', hi: true },
                    { label: 'Precision', val: metrics.precision ? (metrics.precision * 100).toFixed(1) + '%' : '—' },
                    { label: 'Recall', val: metrics.recall ? (metrics.recall * 100).toFixed(1) + '%' : '—' },
                    { label: 'mAP@50-95', val: metrics.map50_95 ? (metrics.map50_95 * 100).toFixed(1) + '%' : '—' },
                  ].map(m => (
                    <div key={m.label} className={`metric-box${m.hi ? ' highlight' : ''}`}>
                      <div className="metric-label">{m.label}</div>
                      <div className="metric-value">{m.val}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="log-box" ref={logRef}>
                {logs.map((l, i) => <div key={i} style={{ color: l.startsWith('❌') ? '#ff8888' : l.startsWith('✅') ? '#00ff88' : 'inherit' }}>{l}</div>)}
                {isTraining && <div style={{ color: '#7c5cff', fontStyle: 'italic', animation: 'pulse 1.5s infinite' }}>▌ Training...</div>}
              </div>

              {trainError && (
                <div style={{ marginTop: '.5rem', padding: '.75rem', background: 'rgba(255,80,80,.08)', border: '1px solid rgba(255,80,80,.3)', borderRadius: 6, color: '#ff8888', fontSize: '.8rem' }}>
                  ❌ {trainError}
                </div>
              )}
            </div>
          )}

          {trainComplete && !isTraining && (
            <div className="train-complete" style={{ marginTop: '1rem' }}>
              <div className="complete-icon">✓</div>
              <div className="complete-title">Model Ready!</div>
              <div className="complete-sub">
                {projectMeta.version} · mAP@50: {metrics?.map50 ? (metrics.map50 * 100).toFixed(1) + '%' : '—'} · {baseModel}
              </div>
              <button className="btn-primary" onClick={() => navigate('/deploy')}>Go to Deploy →</button>
            </div>
          )}
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
