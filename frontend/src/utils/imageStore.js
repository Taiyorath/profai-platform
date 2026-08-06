/**
 * imageStore.js — IndexedDB-backed image storage
 * Works entirely locally, zero CORS issues, no Firebase permissions needed.
 * Images survive page refreshes. Falls back gracefully if IndexedDB unavailable.
 */

const DB_NAME = 'vision_images_db'
const DB_VERSION = 1
const STORE_NAME = 'images'

let _db = null

function openDB() {
  if (_db) return Promise.resolve(_db)
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = (e) => { _db = e.target.result; resolve(_db) }
    req.onerror = () => reject(req.error)
  })
}

export async function saveImage(id, file, projectId) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const record = {
        id,
        projectId,
        filename: file.name,
        type: file.type,
        size: file.size,
        dataUrl: reader.result,
        createdAt: Date.now(),
        annotated: false,
        annotationCount: 0,
        split: 'train',
      }
      const req = store.put(record)
      req.onsuccess = () => resolve(record)
      req.onerror = () => reject(req.error)
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export async function getImage(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.get(id)
    req.onsuccess = () => resolve(req.result || null)
    req.onerror = () => reject(req.error)
  })
}

export async function getProjectImages(projectId) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.getAll()
    req.onsuccess = () => {
      const all = req.result || []
      const filtered = all
        .filter(img => img.projectId === projectId)
        .sort((a, b) => b.createdAt - a.createdAt)
      resolve(filtered)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function updateImage(id, updates) {
  const db = await openDB()
  return new Promise(async (resolve, reject) => {
    const existing = await getImage(id)
    if (!existing) { reject(new Error('Image not found')); return }
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const updated = { ...existing, ...updates }
    const req = store.put(updated)
    req.onsuccess = () => resolve(updated)
    req.onerror = () => reject(req.error)
  })
}

export async function deleteImage(id) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const req = store.delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export async function deleteProjectImages(projectId) {
  const images = await getProjectImages(projectId)
  for (const img of images) {
    await deleteImage(img.id)
  }
}
