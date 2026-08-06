import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";
import { getAuth, GoogleAuthProvider, signInAnonymously } from "firebase/auth";

// ── Vision AI Firebase Project (mlhacathon) ──────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyA3a3S2G3s6ahGRl8pypp_FzoD4QH5UUck",
  authDomain: "mlhacathon.firebaseapp.com",
  databaseURL: "https://mlhacathon-default-rtdb.firebaseio.com",
  projectId: "mlhacathon",
  storageBucket: "mlhacathon.firebasestorage.app",
  messagingSenderId: "989862796123",
  appId: "1:989862796123:web:b8e83a9669ed79a409187e",
  measurementId: "G-DZSN5HRDYK",
};

// Avoid duplicate app initialization
const app =
  getApps().find((a) => a.name === "vision") ||
  initializeApp(firebaseConfig, "vision");

export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Auto sign-in anonymously
signInAnonymously(auth).catch(() => {});

// Re-export everything components need
export {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
};

// ── Helpers ──────────────────────────────────────────────────────────────────
export function generateApiKey(projectId) {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let key = "";
  for (let i = 0; i < 24; i++)
    key += chars[Math.floor(Math.random() * chars.length)];
  return `mvai_${(projectId || "proj").slice(0, 8)}_${key}`;
}

export function subscribeToProjects(userId, callback) {
  const q = query(
    collection(db, "vision_projects"),
    where("owner_id", "==", userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const projects = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      projects.sort(
        (a, b) => (b.created_at?.seconds || 0) - (a.created_at?.seconds || 0)
      );
      callback(projects);
    },
    (err) => {
      console.warn("Firestore projects error:", err.message);
      callback([]);
    }
  );
}

export function subscribeToImages(projectId, callback) {
  try {
    const q = query(
      collection(db, "vision_images"),
      where("project_id", "==", projectId)
    );
    return onSnapshot(
      q,
      (snap) => {
        const images = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        images.sort(
          (a, b) => (b.created_at?.seconds || 0) - (a.created_at?.seconds || 0)
        );
        callback(images);
      },
      (err) => {
        console.warn("Firestore images error:", err.message);
        callback([]);
      }
    );
  } catch (e) {
    console.warn('subscribeToImages failed:', e.message)
    callback([])
    return () => {}
  }
}

export function subscribeToTrainingJobs(projectId, callback) {
  try {
    const q = query(
      collection(db, "training_jobs"),
      where("project_id", "==", projectId)
    );
    return onSnapshot(
      q,
      (snap) => {
        const jobs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        jobs.sort(
          (a, b) =>
            (b.started_at?.seconds || 0) - (a.started_at?.seconds || 0)
        );
        callback(jobs);
      },
      (err) => {
        console.warn("Firestore jobs error:", err.message);
        callback([]);
      }
    );
  } catch (e) {
    console.warn('subscribeToTrainingJobs failed:', e.message)
    callback([])
    return () => {}
  }
}

// ── Legacy: subscribeToModels (used by Cloud API module) ─────────────────────
export function subscribeToModels(callback) {
  const q = query(
    collection(db, "deployedModels"),
    orderBy("deployedAt", "desc")
  );
  return onSnapshot(
    q,
    (snap) => {
      const models = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback(models);
    },
    (err) => {
      console.warn("subscribeToModels error:", err.message);
      callback([]);
    }
  );
}

