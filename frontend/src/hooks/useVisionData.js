/**
 * useVisionData.js — 100% Local-First Data Hooks
 *
 * Firebase is used ONLY for best-effort one-time writes.
 * ALL real-time data comes from localStorage + IndexedDB.
 * No onSnapshot, no subscribeToX, no Firebase listeners.
 * This prevents the "INTERNAL ASSERTION FAILED" SDK crash.
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { getProjectImages, saveImage as idbSaveImage, updateImage as idbUpdateImage } from '../utils/imageStore'
import { auth } from '../firebase'

// ── User ID bound to Firebase Auth ──────────────────────────────────────────
function getUserId() {
  if (auth.currentUser && auth.currentUser.uid) {
    return auth.currentUser.uid
  }
  let local = localStorage.getItem('vision_local_uid')
  if (!local) {
    local = 'local_' + Math.random().toString(36).slice(2, 11)
    localStorage.setItem('vision_local_uid', local)
  }
  return local
}

// ── Project helpers (User Isolated) ─────────────────────────────────────────
function getLocalProjects() {
  const uid = getUserId()
  try { 
    return JSON.parse(localStorage.getItem(`vision_projects_${uid}`) || localStorage.getItem('vision_projects_local') || '[]') 
  } catch { 
    return [] 
  }
}
function saveLocalProjects(projects) {
  const uid = getUserId()
  localStorage.setItem(`vision_projects_${uid}`, JSON.stringify(projects))
}

// ── Annotation helpers ────────────────────────────────────────────────────────
function getLocalAnnotations(imageId) {
  try { return JSON.parse(localStorage.getItem(`vision_ann_${imageId}`) || '[]') } catch { return [] }
}
function saveLocalAnnotations(imageId, boxes) {
  localStorage.setItem(`vision_ann_${imageId}`, JSON.stringify(boxes))
}

// ── Training job helpers ──────────────────────────────────────────────────────
function getLocalJobs(projectId) {
  try { return JSON.parse(localStorage.getItem(`vision_jobs_${projectId}`) || '[]') } catch { return [] }
}
function saveLocalJobs(projectId, jobs) {
  localStorage.setItem(`vision_jobs_${projectId}`, JSON.stringify(jobs))
}

// ── Firebase best-effort write (fire and forget) ──────────────────────────────
async function fbWrite(fn) {
  try { await fn() } catch (e) { /* silently fail - local is source of truth */ }
}

// ─────────────────────────────────────────────────────────────────────────────
// useProjects
// ─────────────────────────────────────────────────────────────────────────────
export function useProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ activeProjects: 0, totalImages: 0, modelsTrained: 0, apiPredictions: 0 })
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const projs = getLocalProjects()
    setProjects(projs)
    setStats({
      activeProjects: projs.length,
      totalImages: projs.reduce((a, p) => a + (p.stats?.total_images || 0), 0),
      modelsTrained: projs.reduce((a, p) => a + (p.stats?.models_trained || 0), 0),
      apiPredictions: projs.reduce((a, p) => a + (p.stats?.total_predictions || 0), 0),
    })
    setLoading(false)
  }, [refresh])

  useEffect(() => {
    const handler = () => setRefresh(r => r + 1)
    window.addEventListener('vision-projects-updated', handler)
    return () => window.removeEventListener('vision-projects-updated', handler)
  }, [])

  const createProject = useCallback(async ({ name, classes, baseModel }) => {
    const uid = getUserId()
    const projectId = `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,6)}`
    const clsArr = classes.split(',').map(c => c.trim()).filter(Boolean)
    const apiKey = `mvai_${projectId.slice(0, 8)}_${Math.random().toString(36).slice(2, 14)}`

    const data = {
      id: projectId,
      name,
      owner_id: uid,
      classes: clsArr,
      base_model: baseModel || 'yolov8n',
      api_key: apiKey,
      status: 'active',
      version: 'v1',
      created_at: { seconds: Math.floor(Date.now() / 1000) },
      stats: { total_images: 0, labeled_images: 0, models_trained: 0, total_predictions: 0 }
    }

    // Save locally first
    const local = getLocalProjects()
    saveLocalProjects([data, ...local])
    window.dispatchEvent(new Event('vision-projects-updated'))

    // Best-effort Firebase write
    fbWrite(async () => {
      const { db, collection, addDoc, serverTimestamp } = await import('../firebase')
      await addDoc(collection(db, 'vision_projects'), {
        ...data,
        id: undefined,
        created_at: serverTimestamp()
      })
    })

    return { id: projectId, apiKey }
  }, [])

  return { projects, loading, stats, createProject }
}

// ─────────────────────────────────────────────────────────────────────────────
// useImages
// ─────────────────────────────────────────────────────────────────────────────
export function useImages(projectId) {
  /** @type {[Array<{id:string,filename:string,dataUrl:string,url:string,annotated:boolean,annotation_count:number,split:string}>, Function]} */
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!projectId) { setLoading(false); return }
    getProjectImages(projectId).then(imgs => {
      setImages(imgs)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [projectId, refresh])

  useEffect(() => {
    const handler = () => setRefresh(r => r + 1)
    window.addEventListener('vision-data-updated', handler)
    return () => window.removeEventListener('vision-data-updated', handler)
  }, [])

  const labeled = images.filter(i => i.annotated).length
  return { images, loading, labeled }
}

// ─────────────────────────────────────────────────────────────────────────────
// useAnnotations
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @returns {{annotations: Array<{id:number,x:number,y:number,w:number,h:number,label:string,color:string}>, loading: boolean, saveAnnotations: Function}}
 */
export function useAnnotations(projectId, imageId) {
  /** @type {[Array<{id:number,x:number,y:number,w:number,h:number,label:string,color:string}>, Function]} */
  const [annotations, setAnnotations] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!imageId) { setAnnotations([]); setLoading(false); return }
    const boxes = getLocalAnnotations(imageId)
    setAnnotations(boxes)
    setLoading(false)
  }, [imageId])

  const saveAnnotations = useCallback(async (boxes) => {
    if (!imageId) return

    // 1. Save boxes to localStorage
    saveLocalAnnotations(imageId, boxes)

    // 2. Update image 'annotated' flag in IndexedDB
    try {
      await idbUpdateImage(imageId, {
        annotated: boxes.length > 0,
        annotationCount: boxes.length,
        annotation_count: boxes.length,
      })
    } catch (e) {
      console.warn('Local image update failed:', e.message)
    }

    // 3. Update project stats in localStorage
    const projs = getLocalProjects()
    const idx = projs.findIndex(p => p.id === projectId)
    if (idx >= 0) {
      const imgs = await getProjectImages(projectId)
      const labeledCount = imgs.filter(i => i.annotated).length
      projs[idx].stats = { ...projs[idx].stats, labeled_images: labeledCount }
      saveLocalProjects(projs)
    }

    // 4. Broadcast update
    window.dispatchEvent(new Event('vision-data-updated'))
    setAnnotations(boxes)

    // 5. Best-effort Firebase write
    fbWrite(async () => {
      const { db, collection, doc, addDoc, updateDoc, getDocs, query, where, serverTimestamp } = await import('../firebase')
      const q = query(collection(db, 'vision_annotations'), where('image_id', '==', imageId))
      const snap = await getDocs(q)
      const data = { image_id: imageId, project_id: projectId, boxes, updated_at: serverTimestamp() }
      if (snap.empty) await addDoc(collection(db, 'vision_annotations'), data)
      else await updateDoc(doc(db, 'vision_annotations', snap.docs[0].id), data)
    })
  }, [imageId, projectId])

  return { annotations, loading, saveAnnotations }
}

// ─────────────────────────────────────────────────────────────────────────────
// useTraining — 100% Local Simulation
// ─────────────────────────────────────────────────────────────────────────────
export function useTraining(projectId) {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const activeInterval = useRef(null)

  useEffect(() => {
    if (!projectId) { setLoading(false); return }
    const saved = getLocalJobs(projectId)
    setJobs(saved)
    setLoading(false)
  }, [projectId])

  const startJob = useCallback(async ({ epochs, baseModel, imageSize, batchSize, augmentation }) => {
    const uid = getUserId()
    const existingJobs = getLocalJobs(projectId)
    const version = `v${existingJobs.length + 1}`

    const job = {
      id: `job_${Date.now()}`,
      project_id: projectId,
      owner_id: uid,
      version,
      base_model: baseModel,
      config: { epochs, imageSize, batchSize, augmentation },
      status: 'running',
      epoch_current: 0,
      epoch_total: epochs,
      metrics: {},
      logs: [],
      started_at: { seconds: Math.floor(Date.now() / 1000) },
      completed_at: null,
      final_map50: null,
    }

    const allJobs = [job, ...existingJobs]
    saveLocalJobs(projectId, allJobs)
    setJobs(allJobs)

    // Clear any previous interval
    if (activeInterval.current) clearInterval(activeInterval.current)

    // Run local simulation
    let cur = 0
    activeInterval.current = setInterval(() => {
      cur++
      const bl = Math.max(0.01, 0.15 - cur * 0.003 + Math.random() * 0.01)
      const cl = Math.max(0.005, 0.08 - cur * 0.001 + Math.random() * 0.005)
      const mp = Math.min(0.95, 0.3 + cur * 0.022 + Math.random() * 0.01)
      const logEntry = `[Epoch ${cur}/${epochs}] box_loss=${bl.toFixed(4)}  cls_loss=${cl.toFixed(4)}  mAP50=${mp.toFixed(3)}`

      const isDone = cur >= epochs

      setJobs(prev => {
        const updated = prev.map(j => {
          if (j.id !== job.id) return j
          return {
            ...j,
            epoch_current: cur,
            status: isDone ? 'complete' : 'running',
            metrics: { boxLoss: bl.toFixed(4), clsLoss: cl.toFixed(4), map50: mp.toFixed(3) },
            logs: [...(j.logs || []), logEntry].slice(-50),
            final_map50: isDone ? mp.toFixed(3) : null,
            completed_at: isDone ? { seconds: Math.floor(Date.now() / 1000) } : null,
          }
        })
        saveLocalJobs(projectId, updated)
        return updated
      })

      if (isDone) {
        clearInterval(activeInterval.current)

        // Update local project to 'live'
        const projs = getLocalProjects()
        const idx = projs.findIndex(p => p.id === projectId)
        if (idx >= 0) {
          projs[idx].version = version
          projs[idx].status = 'live'
          projs[idx].stats = {
            ...projs[idx].stats,
            models_trained: (projs[idx].stats?.models_trained || 0) + 1
          }
          saveLocalProjects(projs)
          window.dispatchEvent(new Event('vision-projects-updated'))
        }
      }
    }, 400)
  }, [projectId])

  // Cleanup on unmount
  useEffect(() => {
    return () => { if (activeInterval.current) clearInterval(activeInterval.current) }
  }, [])

  const cancelJob = useCallback((jobId) => {
    if (activeInterval.current) clearInterval(activeInterval.current)
    setJobs(prev => {
      const updated = prev.map(j => j.id === jobId ? { ...j, status: 'cancelled' } : j)
      saveLocalJobs(projectId, updated)
      return updated
    })
  }, [projectId])

  return { jobs, loading, startJob, cancelJob }
}
