import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDSBG7jfqwZclMtL-4qalSRraUyGhDFbe8",
  authDomain: "budget-app-2280d.firebaseapp.com",
  projectId: "budget-app-2280d",
  storageBucket: "budget-app-2280d.firebasestorage.app",
  messagingSenderId: "526654090180",
  appId: "1:526654090180:web:f787bf63bd715c4eef5291",
};

// ✅ Prevent re-initialization (fixes Expo Router + SSR issues)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// ✅ Firebase Auth (ONLY what we need for now)
export const auth = getAuth(app);
