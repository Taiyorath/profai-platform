/**
 * localStore.js — localStorage-backed project, annotation, and training job storage
 * Works entirely locally with zero Firebase dependency.
 * This is the primary data layer; Firebase is an optional sync layer.
 */

// ── PROJECTS ─────────────────────────────────────────────────────────────────
const PROJECTS_KEY = 'vision_projects_v2'

export function getProjects() {
  try { return JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]') } catch { return [] }
}

export function saveProjects(projects) {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
}

export function getProject(id) {
  return getProjects().find(p => p.id === id) || null
}

export function createProject({ name, classes, baseModel }) {
  const id = `proj_${Date.now().toString(36)}`
  const project = {
    id,
    name,
    classes: typeof classes === 'string'
      ? classes.split(',').map(c => c.trim()).filter(Boolean)
      : classes,
    base_model: baseModel || 'yolov8n',
    api_key: `mvai_${id.slice(0, 8)}_${Math.random().toString(36).slice(2, 18)}`,
    status: 'active',
    version: 'v1',
    created_at: Date.now(),
    stats: { total_images: 0, labeled_images: 0, models_trained: 0, total_predictions: 0 },
  }
  const updated = [project, ...getProjects()]
  saveProjects(updated)
  return project
}

export function updateProject(id, updates) {
  const projects = getProjects()
  const idx = projects.findIndex(p => p.id === id)
  if (idx === -1) return null
  projects[idx] = { ...projects[idx], ...updates }
  saveProjects(projects)
  return projects[idx]
}

export function deleteProject(id) {
  saveProjects(getProjects().filter(p => p.id !== id))
}

export function incrementProjectStat(id, field, by = 1) {
  const p = getProject(id)
  if (!p) return
  const stats = p.stats || {}
  updateProject(id, { stats: { ...stats, [field]: (stats[field] || 0) + by } })
}

// ── ANNOTATIONS ──────────────────────────────────────────────────────────────
const ANN_KEY = 'vision_annotations_v2'

export function getAnnotations() {
  try { return JSON.parse(localStorage.getItem(ANN_KEY) || '{}') } catch { return {} }
}

export function getImageAnnotations(imageId) {
  return getAnnotations()[imageId] || []
}

export function saveImageAnnotations(imageId, projectId, boxes) {
  const all = getAnnotations()
  all[imageId] = boxes
  localStorage.setItem(ANN_KEY, JSON.stringify(all))

  // Recount labeled in project
  const projects = getProjects()
  const proj = projects.find(p => p.id === projectId)
  if (proj) {
    // We'll recalculate from imageStore asynchronously; for now just flag it
    // The Upload page will sync the count on next load
  }
}

// ── TRAINING JOBS ─────────────────────────────────────────────────────────────
const JOBS_KEY = 'vision_training_jobs_v2'

export function getJobs() {
  try { return JSON.parse(localStorage.getItem(JOBS_KEY) || '[]') } catch { return [] }
}

export function saveJobs(jobs) {
  localStorage.setItem(JOBS_KEY, JSON.stringify(jobs))
}

export function getProjectJobs(projectId) {
  return getJobs()
    .filter(j => j.project_id === projectId)
    .sort((a, b) => b.started_at - a.started_at)
}

export function createJob({ projectId, epochs, baseModel, imageSize, batchSize, augmentation }) {
  const jobs = getJobs()
  const projectJobs = jobs.filter(j => j.project_id === projectId)
  const version = `v${projectJobs.length + 2}` // v2, v3, ...
  const job = {
    id: `job_${Date.now().toString(36)}`,
    project_id: projectId,
    version,
    base_model: baseModel,
    config: { epochs, imageSize, batchSize, augmentation },
    status: 'queued',
    epoch_current: 0,
    epoch_total: epochs,
    metrics: {},
    logs: [],
    started_at: Date.now(),
    completed_at: null,
    final_map50: null,
  }
  saveJobs([job, ...jobs])
  return job
}

export function updateJob(jobId, updates) {
  const jobs = getJobs()
  const idx = jobs.findIndex(j => j.id === jobId)
  if (idx === -1) return null
  jobs[idx] = { ...jobs[idx], ...updates }
  saveJobs(jobs)
  return jobs[idx]
}

export function getJob(jobId) {
  return getJobs().find(j => j.id === jobId) || null
}

// ── SELECTED PROJECT (session helper) ────────────────────────────────────────
export function getSelectedProjectId() {
  return localStorage.getItem('vision_selected_project') || null
}

export function setSelectedProject(id) {
  localStorage.setItem('vision_selected_project', id)
}

export function clearSelectedProject() {
  localStorage.removeItem('vision_selected_project')
}
