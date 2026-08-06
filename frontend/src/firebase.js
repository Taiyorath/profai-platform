// Firebase SDK Configuration & Authentication Helpers
import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged 
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  getDoc,
  updateDoc
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA3a3S2G3s6ahGRl8pypp_FzoD4QH5UUck",
  authDomain: "mlhacathon.firebaseapp.com",
  databaseURL: "https://mlhacathon-default-rtdb.firebaseio.com",
  projectId: "mlhacathon",
  storageBucket: "mlhacathon.firebasestorage.app",
  messagingSenderId: "989862796123",
  appId: "1:989862796123:web:b8e83a9669ed79a409187e",
  measurementId: "G-DZSN5HRDYK"
};

// Initialize Firebase App & Firestore
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export const generateApiKey = () => {
  return "mvai_" + Math.random().toString(36).slice(2, 10) + "_" + Math.random().toString(36).slice(2, 10);
};

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Firebase Google Sign-In Error:", error);
    throw error;
  }
};

export const logoutFirebase = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Firebase Logout Error:", error);
    throw error;
  }
};

export { 
  onAuthStateChanged,
  collection,
  doc,
  addDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  getDoc,
  updateDoc
};
