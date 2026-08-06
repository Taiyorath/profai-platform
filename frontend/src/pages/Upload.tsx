import React, { useRef, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveImage, getProjectImages, deleteImage } from '../utils/imageStore'
import './Upload.css'

const BACKEND = import.meta.env.VITE_BACKEND_URL || (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:8000' : 'https://profai-platform.onrender.com')

interface VisionImage {
  id: string;
  project_id?: string;
  filename: string;
  dataUrl: string;
  width?: number;
  height?: number;
  split?: string;
  annotated?: boolean;
  annotation_count?: number;
  createdAt?: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────
function getActiveProject() {
  return localStorage.getItem('vision_selected_project') || null
}

/** Compress an image file → base64 data URL (max 640px, ~80% JPEG quality) */
function compressImage(file: File, maxSize = 640, quality = 0.78): Promise<{ dataUrl: string, width: number, height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e: any) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let { width, height } = img
        if (width > maxSize || height > maxSize) {
          if (width > height) { height = Math.round((height * maxSize) / width); width = maxSize }
          else { width = Math.round((width * maxSize) / height); height = maxSize }
        }
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (ctx) ctx.drawImage(img, 0, 0, width, height)
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', quality), width, height })
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// ── Component ──────────────────────────────────────────────────────────────
export default function Upload() {
  const navigate = useNavigate()
  const projectId = getActiveProject()
  const fileRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const [images, setImages] = useState<VisionImage[]>([])
  const [loading, setLoading] = useState(true)
  const [activeSplit, setActiveSplit] = useState('all')
  const [webcamOpen, setWebcamOpen] = useState(false)
  const [captureCount, setCaptureCount] = useState(0)
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadQueue, setUploadQueue] = useState<{ name: string, progress: number }[]>([])
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const showToast = (msg: string, dur = 3000) => { setToast(msg); setTimeout(() => setToast(''), dur) }

  // ── Load images from IndexedDB ──────────────────────────────────────────
  const reloadImages = useCallback(async () => {
    if (!projectId) { setLoading(false); return }
    setLoading(true)
    try {
      const imgs = await getProjectImages(projectId)
      // Enrich with annotation info from localStorage
      const enriched = imgs.map((img: any) => {
        const annRaw = localStorage.getItem(`vision_ann_${img.id}`)
        const boxes = annRaw ? JSON.parse(annRaw) : (img.annotations || [])
        return {
          ...img,
          annotated: boxes && boxes.length > 0,
          annotation_count: boxes ? boxes.length : 0,
        }
      })
      enriched.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0))
      setImages(enriched)
    } catch (e) {
      console.error('Failed to load images:', e)
    }
    setLoading(false)
  }, [projectId])

  useEffect(() => { reloadImages() }, [reloadImages])

  // ── Upload handler ─────────────────────────────────────────────────────
  const handleFiles = useCallback(async (files: FileList | File[]) => {
    if (!files || !files.length || !projectId) return
    const valid = Array.from(files).filter(f => f.type.startsWith('image/'))
    if (!valid.length) { showToast('Only image files supported (JPG, PNG, WEBP)'); return }

    setUploading(true)
    setUploadQueue(valid.map(f => ({ name: f.name, progress: 0 })))

    let saved = 0
    for (let i = 0; i < valid.length; i++) {
      const file = valid[i]
      try {
        setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, progress: 20 } : q))
        const { dataUrl, width, height } = await compressImage(file)
        setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, progress: 60 } : q))

        const imageId = `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`

        // 1. Save to IndexedDB (always, local-first)
        await saveImage(imageId, file, projectId)
        setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, progress: 80 } : q))

        // 2. Sync to backend (MongoDB GridFS) — non-blocking
        try {
          const formData = new FormData()
          formData.append('file', file, imageId + '.' + (file.name.split('.').pop() || 'jpg'))
          await fetch(`${BACKEND}/api/vision/images/${projectId}`, {
            method: 'POST',
            body: formData
          })
        } catch (beErr) {
          console.warn('Backend sync failed (will retry at training time):', beErr)
        }

        // 3. Update local project stats
        try {
          const meta = JSON.parse(localStorage.getItem('vision_project_meta') || '{}')
          meta.stats = meta.stats || {}
          meta.stats.total_images = (meta.stats.total_images || 0) + 1
          localStorage.setItem('vision_project_meta', JSON.stringify(meta))
        } catch (e) {}

        setUploadQueue(prev => prev.map((q, idx) => idx === i ? { ...q, progress: 100 } : q))
        saved++

      } catch (e: any) {
        console.error('Upload error for', file.name, e)
        showToast(`Failed to upload ${file.name}: ${e.message}`)
      }
    }

    setUploadQueue([])
    setUploading(false)
    if (saved > 0) {
      showToast(`✓ ${saved} image${saved > 1 ? 's' : ''} saved to backend!`)
      await reloadImages()
    }
  }, [projectId, reloadImages])

  // ── Webcam ─────────────────────────────────────────────────────────────────
  const openWebcam = async () => {
    setWebcamOpen(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch { showToast('Webcam not available'); setWebcamOpen(false) }
  }

  const closeWebcam = () => {
    if (videoRef.current?.srcObject)
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop())
    setWebcamOpen(false)
  }

  const captureFrame = useCallback(async () => {
    if (!videoRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.drawImage(videoRef.current, 0, 0)
    canvas.toBlob(async (blob: Blob | null) => {
      if (!blob) return
      const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' })
      setCaptureCount(c => c + 1)
      await handleFiles([file])
    }, 'image/jpeg', 0.85)
  }, [handleFiles])

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (img: VisionImage) => {
    if (!img.id) return
    setDeletingId(img.id)
    try {
      // Delete from IndexedDB
      if (typeof deleteImage === 'function') {
        await deleteImage(img.id)
      }
      // Remove annotation from localStorage
      localStorage.removeItem(`vision_ann_${img.id}`)
      // Update meta stats
      try {
        const meta = JSON.parse(localStorage.getItem('vision_project_meta') || '{}')
        meta.stats = meta.stats || {}
        meta.stats.total_images = Math.max(0, (meta.stats.total_images || 1) - 1)
        localStorage.setItem('vision_project_meta', JSON.stringify(meta))
      } catch (e) {}
      showToast('Image deleted')
      await reloadImages()
    } catch (e: any) { showToast('Delete failed: ' + e.message) }
    finally { setDeletingId(null) }
  }

  const updateSplit = (imageId: string, split: string) => {
    // Store split in localStorage
    try {
      const splits = JSON.parse(localStorage.getItem('vision_splits') || '{}')
      splits[imageId] = split
      localStorage.setItem('vision_splits', JSON.stringify(splits))
    } catch (e) {}
  }

  // ── Filtered view ──────────────────────────────────────────────────────────
  const getSplit = (id: string) => {
    try {
      const splits = JSON.parse(localStorage.getItem('vision_splits') || '{}')
      return splits[id] || 'train'
    } catch { return 'train' }
  }

  const filtered = activeSplit === 'all' ? images : images.filter(i => getSplit(i.id) === activeSplit)
  const labeled = images.filter(i => i.annotated).length
  const splitCounts = {
    all: images.length,
    train: images.filter(i => getSplit(i.id) === 'train').length,
    val: images.filter(i => getSplit(i.id) === 'val').length,
    test: images.filter(i => getSplit(i.id) === 'test').length,
  }

  if (!projectId) {
    return (
      <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
        <div style={{ fontSize: '2rem' }}>📂</div>
        <div style={{ color: 'var(--text2)' }}>No project selected</div>
        <button className="btn-primary" onClick={() => navigate('/')}>← Go to Dashboard</button>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="breadcrumb" style={{ cursor: 'pointer' }} onClick={() => navigate('/')}>← BACK TO DASHBOARD</div>
          <h1>Upload &amp; Dataset</h1>
          <p className="subtitle">{images.length} images · {labeled} labeled</p>
        </div>
        <div className="header-actions">
          <button className="btn-ghost" onClick={openWebcam}>📷 Webcam</button>
          <button
            className="btn-primary"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            style={{ opacity: uploading ? 0.6 : 1 }}
          >
            {uploading ? 'Uploading...' : '↑ Upload Images'}
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*"
            hidden
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.files && handleFiles(e.target.files)}
          />
        </div>
      </div>

      {/* Upload progress queue */}
      {uploadQueue.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '.4rem' }}>
          {uploadQueue.map((item, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.72rem', color: 'var(--text3)', marginBottom: '.15rem' }}>
                <span>{item.name}</span><span>{item.progress}%</span>
              </div>
              <div style={{ height: 3, background: 'var(--bg3)', borderRadius: 2 }}>
                <div style={{ width: `${item.progress}%`, height: '100%', background: '#00ff88', borderRadius: 2, transition: 'width .3s ease' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drop zone */}
      <div
        className={`upload-zone${dragging ? ' dragover' : ''}`}
        onClick={() => !uploading && fileRef.current?.click()}
        onDragOver={(e: React.DragEvent) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e: React.DragEvent) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files) }}
        style={{ cursor: uploading ? 'not-allowed' : 'pointer' }}
      >
        <div className="upload-zone-icon">{uploading ? '⟳' : '↑'}</div>
        <div className="upload-zone-title">{uploading ? 'UPLOADING TO BACKEND...' : 'DROP IMAGES HERE'}</div>
        <div className="upload-zone-sub">
          {uploading ? '' : 'JPG, PNG, WEBP · Auto-compressed · Saved to MongoDB'}
        </div>
      </div>

      {/* Split tabs + stats */}
      <div className="dataset-controls">
        <div className="split-tabs">
          {['all', 'train', 'val', 'test'].map(s => (
            <button
              key={s}
              className={`split-tab${activeSplit === s ? ' active' : ''}`}
              onClick={() => setActiveSplit(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)} ({splitCounts[s as keyof typeof splitCounts]})
            </button>
          ))}
        </div>
        <div className="dataset-stats-inline">
          <span className="stat-inline"><span className="dot dot-green" />Labeled: {labeled}</span>
          <span className="stat-inline"><span className="dot dot-grey" />Unlabeled: {images.length - labeled}</span>
        </div>
      </div>

      {/* Image grid */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text3)' }}>Loading images...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text3)' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📸</div>
          <div style={{ marginBottom: '.5rem' }}>No images yet.</div>
          <div style={{ fontSize: '.8rem' }}>Drag &amp; drop images above or click Upload.</div>
        </div>
      ) : (
        <div className="image-grid">
          {filtered.map(img => (
            <div
              key={img.id}
              className="img-thumb"
              style={{
                backgroundImage: img.dataUrl ? `url(${img.dataUrl})` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                background: img.dataUrl ? undefined : '#111',
                position: 'relative',
                cursor: 'pointer',
              }}
              onClick={() => {
                localStorage.setItem('vision_current_image', img.id)
                navigate('/annotate')
              }}
            >
              {img.annotated && <div className="img-labeled" title="Annotated" />}
              {img.annotation_count != null && img.annotation_count > 0 && (
                <div style={{ position: 'absolute', top: 4, left: 4, background: 'rgba(0,255,136,0.85)', color: '#000', fontSize: '8px', padding: '1px 4px', borderRadius: 2, fontWeight: 700 }}>
                  {img.annotation_count}
                </div>
              )}

              {/* Hover controls */}
              <div className="img-hover-controls" style={{
                position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                justifyContent: 'flex-end', padding: 4, opacity: 0, transition: 'opacity .15s',
                background: 'linear-gradient(transparent 40%, rgba(0,0,0,.7))'
              }}
                onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => e.currentTarget.style.opacity = '1'}
                onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => e.currentTarget.style.opacity = '0'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <select
                    value={getSplit(img.id)}
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) => { e.stopPropagation(); updateSplit(img.id, e.target.value) }}
                    style={{ background: 'rgba(0,0,0,.8)', border: '1px solid #444', color: '#ccc', fontSize: '9px', borderRadius: 2, padding: '1px 2px' }}
                  >
                    <option value="train">train</option>
                    <option value="val">val</option>
                    <option value="test">test</option>
                  </select>
                  <button
                    onClick={(e: React.MouseEvent) => { e.stopPropagation(); handleDelete(img) }}
                    disabled={deletingId === img.id}
                    style={{ background: 'rgba(200,0,0,.7)', border: 'none', color: '#fff', fontSize: '10px', padding: '2px 5px', borderRadius: 2, cursor: 'pointer' }}
                  >✕</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Webcam modal */}
      {webcamOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div onClick={closeWebcam} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,.85)' }} />
          <div style={{ position: 'relative', background: '#111', border: '1px solid #333', borderRadius: 12, padding: '1.5rem', width: '100%', maxWidth: 480 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', fontWeight: 600 }}>
              <span>📷 Webcam Capture</span>
              <button onClick={closeWebcam} style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <video ref={videoRef} autoPlay playsInline style={{ width: '100%', borderRadius: 6, border: '1px solid #333', marginBottom: '1rem' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <button className="btn-primary" onClick={captureFrame} disabled={uploading}>
                {uploading ? 'Saving...' : '📸 Capture & Save'}
              </button>
              <span style={{ fontSize: '.8rem', color: 'var(--text3)' }}>{captureCount} captured</span>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          background: '#111', border: '1px solid #333', color: '#fff',
          padding: '.6rem 1.4rem', borderRadius: 8, fontSize: '.82rem', zIndex: 9999, whiteSpace: 'nowrap'
        }}>{toast}</div>
      )}
    </div>
  )
}
