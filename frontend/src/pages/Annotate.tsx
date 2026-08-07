import { useRef, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Stage, Layer, Rect, Text } from 'react-konva'
import { useImages, useAnnotations } from '../hooks/useVisionData'
import './Annotate.css'

function getActiveProject() { return localStorage.getItem('vision_selected_project') || null }
function getCurrentImageId() { return localStorage.getItem('vision_current_image') || null }

// ── Types ───────────────────────────────────────────────────────────────────
interface VisionClass {
  name: string
  color: string
}
interface BoundingBox {
  id: number
  x: number
  y: number
  w: number
  h: number
  label: string
  color: string
  bbox_normalized?: { x_center: number; y_center: number; width: number; height: number }
}
interface StageSize { w: number; h: number }
interface DrawPos { x: number; y: number }

export default function Annotate() {
  const navigate = useNavigate()
  const projectId = getActiveProject()
  const { images, loading: imagesLoading } = useImages(projectId)

  const [imgIndex, setImgIndex] = useState(0)
  const currentImage = images[imgIndex] || null
  const imageId = currentImage?.id || null

  const { annotations: savedAnnotations, loading: annLoading, saveAnnotations } = useAnnotations(projectId, imageId)

  const stageRef = useRef<any>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [boxes, setBoxes] = useState<BoundingBox[]>([])
  const [drawing, setDrawing] = useState(false)
  const [startPos, setStartPos] = useState<DrawPos>({ x: 0, y: 0 })
  const [currentBox, setCurrentBox] = useState<DrawPos & { w?: number; h?: number } | null>(null)
  const [selectedClass, setSelectedClass] = useState<VisionClass | null>(null)
  const [selectedBoxIdx, setSelectedBoxIdx] = useState(-1)
  const [stageSize, setStageSize] = useState<StageSize>({ w: 700, h: 480 })
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null)
  const [classes, setClasses] = useState<VisionClass[]>([
    { name: 'face', color: '#00FF88' },
    { name: 'focused', color: '#00F0FF' },
    { name: 'stressed', color: '#FF6B6B' },
    { name: 'confused', color: '#FFD700' },
  ])

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2500) }

  // Load saved annotations when image changes
  useEffect(() => {
    if (!annLoading) {
      setBoxes(savedAnnotations || [])
      setSelectedBoxIdx(-1)
    }
  }, [savedAnnotations, annLoading, imageId])

  // Load project classes from selected project
  useEffect(() => {
    const projData = localStorage.getItem('vision_project_classes')
    if (projData) {
      try {
        const cls = JSON.parse(projData)
        const colors = ['#00FF88', '#00F0FF', '#FF6B6B', '#FFD700', '#FF88CC', '#88AAFF']
        setClasses(cls.map((name: string, i: number) => ({ name, color: colors[i % colors.length] })))
      } catch (_) {}
    }
  }, [])

  useEffect(() => {
    if (classes.length) setSelectedClass(classes[0])
  }, [classes])

  // Jump to current image from upload
  useEffect(() => {
    const currentId = getCurrentImageId()
    if (currentId && images.length) {
      const idx = images.findIndex(i => i.id === currentId)
      if (idx >= 0) setImgIndex(idx)
    }
  }, [images])

  // Resize canvas
  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        setStageSize({ w: containerRef.current.clientWidth, h: containerRef.current.clientHeight })
      }
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  // Load image into canvas — use dataUrl (stored in Firestore, no CORS)
  useEffect(() => {
    const src = currentImage?.dataUrl || currentImage?.url
    if (!src) { setLoadedImage(null); return }
    const img = new window.Image()
    img.onload = () => setLoadedImage(img)
    img.onerror = () => setLoadedImage(null)
    img.src = src
  }, [currentImage])


  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'd' || e.key === 'D') goNext()
      if (e.key === 'a' || e.key === 'A') goPrev()
      if (e.key === 'Delete' && selectedBoxIdx >= 0) {
        setBoxes(prev => prev.filter((_, i) => i !== selectedBoxIdx))
        setSelectedBoxIdx(-1)
      }
      const idx = parseInt(e.key) - 1
      if (!isNaN(idx) && idx >= 0 && idx < classes.length) setSelectedClass(classes[idx])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedBoxIdx, classes, imgIndex, images.length])

  const goNext = () => { if (imgIndex < images.length - 1) { setImgIndex(i => i + 1); setSelectedBoxIdx(-1) } }
  const goPrev = () => { if (imgIndex > 0) { setImgIndex(i => i - 1); setSelectedBoxIdx(-1) } }

  const saveAndNext = async () => {
    if (!imageId) return
    setSaving(true)
    try {
      await saveAnnotations(boxes)

      // Also sync annotations to backend for real YOLO training
      try {
        const BACKEND = import.meta.env.VITE_BACKEND_URL || (typeof window !== 'undefined' && window.location.hostname === 'localhost' ? 'http://localhost:8000' : 'https://profai-platform.onrender.com')
        const classes: string[] = JSON.parse(localStorage.getItem('vision_project_meta') || '{}').classes || []
        // Convert pixel boxes to normalized coordinates
        const stageW = 640, stageH = 640
        const normalizedBoxes = boxes.map(b => ({
          label: b.label || classes[0] || 'object',
          x_center: ((b.x + b.w / 2) / stageW),
          y_center: ((b.y + b.h / 2) / stageH),
          width: Math.abs(b.w) / stageW,
          height: Math.abs(b.h) / stageH,
        }))
        await fetch(`${BACKEND}/api/vision/annotations/${projectId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_id: imageId,
            classes,
            boxes: normalizedBoxes
          })
        })
      } catch (beErr) {
        console.warn('Backend annotation sync failed (will retry at training time):', beErr)
      }

      showToast(`✓ Saved ${boxes.length} annotation(s)`)
      goNext()
    } catch (e) {
      showToast('Save failed: ' + (e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const onMouseDown = useCallback((e: any) => {
    const pos = e.target.getStage().getPointerPosition()
    setDrawing(true)
    setStartPos({ x: pos.x, y: pos.y })
    setCurrentBox({ x: pos.x, y: pos.y, w: 0, h: 0 })
    setSelectedBoxIdx(-1)
  }, [])

  const onMouseMove = useCallback((e: any) => {
    if (!drawing) return
    const pos = e.target.getStage().getPointerPosition()
    setCurrentBox({ x: startPos.x, y: startPos.y, w: pos.x - startPos.x, h: pos.y - startPos.y })
  }, [drawing, startPos])

  const onMouseUp = useCallback(() => {
    if (!drawing || !currentBox) return
    const w = currentBox.w ?? 0
    const h = currentBox.h ?? 0
    if (Math.abs(w) > 10 && Math.abs(h) > 10 && selectedClass) {
      // Normalize to [0,1] for YOLO export
      const xCenter = (currentBox.x + w / 2) / stageSize.w
      const yCenter = (currentBox.y + h / 2) / stageSize.h
      const normW = Math.abs(w) / stageSize.w
      const normH = Math.abs(h) / stageSize.h
      setBoxes(prev => [...prev, {
        id: Date.now(),
        x: currentBox.x, y: currentBox.y, w, h,
        label: selectedClass.name,
        color: selectedClass.color,
        bbox_normalized: { x_center: xCenter, y_center: yCenter, width: normW, height: normH }
      }])
    }
    setDrawing(false)
    setCurrentBox(null)
  }, [drawing, currentBox, selectedClass, stageSize])

  const addClass = () => {
    const name = prompt('New class name:')
    if (!name) return
    const colors = ['#00FF88', '#00F0FF', '#FF6B6B', '#FFD700', '#FF88CC', '#88AAFF']
    const newCls = { name: name.toLowerCase().trim(), color: colors[classes.length % colors.length] }
    setClasses(prev => [...prev, newCls])
    showToast(`Class "${name}" added`)
  }

  if (!projectId) {
    return (
      <div className="page" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '1rem' }}>
        <div style={{ color: 'var(--text2)' }}>No project selected</div>
        <button className="btn-primary" onClick={() => navigate('/')}>← Go to Dashboard</button>
      </div>
    )
  }

  const bgGray = 14

  return (
    <div className="page annotate-page">
      <div className="page-header compact">
        <div className="breadcrumb" onClick={() => navigate('/')}>← BACK TO DASHBOARD</div>
        <div className="annotate-nav">
          <button className="btn-ghost" onClick={goPrev} disabled={imgIndex === 0}>◀ Prev</button>
          <span className="ann-counter">
            {imagesLoading ? 'Loading...' : `Image ${images.length ? imgIndex + 1 : 0} / ${images.length}`}
          </span>
          <button className="btn-ghost" onClick={goNext} disabled={imgIndex >= images.length - 1}>Next ▶</button>
        </div>
        <button className="btn-primary" onClick={saveAndNext} disabled={saving || !imageId}>
          {saving ? 'Saving...' : '💾 Save & Next'}
        </button>
      </div>

      {images.length === 0 && !imagesLoading ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1rem', color: 'var(--text3)' }}>
          <div style={{ fontSize: '2rem' }}>📸</div>
          <div>No images in this project yet.</div>
          <button className="btn-primary" onClick={() => navigate('/upload')}>Upload Images →</button>
        </div>
      ) : (
        <div className="annotate-layout">
          {/* Canvas */}
          <div className="canvas-wrap" ref={containerRef}>
            <Stage
              width={stageSize.w}
              height={stageSize.h}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              ref={stageRef}
              style={{ cursor: 'crosshair' }}
            >
              <Layer>
                <Rect x={0} y={0} width={stageSize.w} height={stageSize.h} fill={`hsl(0,0%,${bgGray}%)`} />
                {loadedImage && (
                  // Render the actual uploaded image
                  <Rect
                    x={0} y={0}
                    width={stageSize.w} height={stageSize.h}
                    fillPatternImage={loadedImage}
                    fillPatternScaleX={stageSize.w / loadedImage.width}
                    fillPatternScaleY={stageSize.h / loadedImage.height}
                  />
                )}
                {!loadedImage && (
                  <Text
                    x={stageSize.w / 2 - 100}
                    y={stageSize.h / 2 - 10}
                    text={currentImage ? 'Loading image...' : 'No image selected'}
                    fill="#444" fontSize={14}
                  />
                )}
              </Layer>
              <Layer>
                {boxes.map((box, i) => (
                  <Rect
                    key={box.id}
                    x={box.x} y={box.y} width={box.w} height={box.h}
                    stroke={box.color}
                    strokeWidth={i === selectedBoxIdx ? 2.5 : 1.5}
                    fill={box.color + '18'}
                    dash={i === selectedBoxIdx ? [5, 3] : []}
                    onClick={() => setSelectedBoxIdx(i)}
                  />
                ))}
                {boxes.map(box => (
                  <Text key={`lbl-${box.id}`} x={box.x + 4} y={box.y - 16} text={box.label}
                    fontSize={11} fill={box.color} fontFamily="Inter"
                  />
                ))}
                {currentBox && (
                  <Rect
                    x={currentBox.x} y={currentBox.y}
                    width={currentBox.w} height={currentBox.h}
                    stroke={selectedClass?.color || '#fff'} strokeWidth={1.5}
                    fill={(selectedClass?.color || '#fff') + '12'}
                    dash={[5, 3]}
                  />
                )}
              </Layer>
            </Stage>
            <div className="shortcut-bar">
              <span>D → Next</span><span>A → Prev</span><span>Del → Remove box</span><span>1-9 → Select label</span>
            </div>
          </div>

          {/* Panel */}
          <div className="ann-panel">
            {/* Image info */}
            {currentImage && (
              <div className="panel-section">
                <div className="panel-title">CURRENT IMAGE</div>
                <div style={{ fontSize: '.75rem', color: 'var(--text2)', wordBreak: 'break-all', marginBottom: '.4rem' }}>{currentImage.filename}</div>
                <div style={{ fontSize: '.72rem', color: currentImage.annotated ? '#00ff88' : 'var(--text3)' }}>
                  {currentImage.annotated ? `✓ Annotated (${currentImage.annotation_count} boxes)` : '○ Not annotated'}
                </div>
                <div style={{ fontSize: '.72rem', color: 'var(--text3)', marginTop: '.2rem' }}>Split: {currentImage.split}</div>
              </div>
            )}

            <div className="panel-section">
              <div className="panel-title">CLASSES</div>
              <div className="class-list">
                {classes.map((cls, i) => (
                  <div
                    key={cls.name}
                    className={`class-item${selectedClass?.name === cls.name ? ' active' : ''}`}
                    onClick={() => setSelectedClass(cls)}
                  >
                    <span className="class-dot" style={{ background: cls.color }} />
                    {i + 1}. {cls.name}
                  </div>
                ))}
              </div>
              <button className="btn-ghost small" style={{ marginTop: '.4rem' }} onClick={addClass}>+ Add Class</button>
            </div>

            <div className="panel-section">
              <div className="panel-title">ANNOTATIONS ({boxes.length})</div>
              <div className="ann-box-list">
                {boxes.map((box, i) => (
                  <div
                    key={box.id}
                    className={`ann-box-item${i === selectedBoxIdx ? ' selected' : ''}`}
                    onClick={() => setSelectedBoxIdx(i)}
                  >
                    <span style={{ color: box.color }}>■</span>
                    <span style={{ flex: 1 }}>{box.label}</span>
                    <span style={{ fontSize: '.68rem', color: 'var(--text3)' }}>
                      {box.bbox_normalized ? `${(box.bbox_normalized.x_center).toFixed(2)} ${(box.bbox_normalized.y_center).toFixed(2)}` : ''}
                    </span>
                    <button
                      className="ann-box-del"
                      onClick={e => { e.stopPropagation(); setBoxes(prev => prev.filter((_, j) => j !== i)); setSelectedBoxIdx(-1) }}
                    >✕</button>
                  </div>
                ))}
                {boxes.length === 0 && (
                  <div style={{ fontSize: '.75rem', color: 'var(--text3)', textAlign: 'center', padding: '1rem 0' }}>
                    Click & drag on the image to draw bounding boxes
                  </div>
                )}
              </div>
            </div>

            <div className="panel-section">
              <button className="btn-ghost small danger" onClick={() => { setBoxes([]); setSelectedBoxIdx(-1) }}>
                🗑 Clear All Boxes
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
