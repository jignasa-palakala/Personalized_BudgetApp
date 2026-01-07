// firebase.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
    createUserWithEmailAndPassword,
    getAuth,
    initializeAuth,
    signInWithEmailAndPassword,
    signOut,
    type Auth,
    type AuthError,
    type UserCredential,
} from "firebase/auth";
import {
    getFirestore,
    initializeFirestore,
    type Firestore,
} from "firebase/firestore";
import { getStorage } from "firebase/storage";

/* ================= FIREBASE CONFIG ================= */
const firebaseConfig = {
  apiKey: "AIzaSyDSBG7jfqwZclMtL-4qalSRraUyGhDFbe8",
  authDomain: "budget-app-2280d.firebaseapp.com",
  projectId: "budget-app-2280d",
  storageBucket: "budget-app-2280d.appspot.com",
  messagingSenderId: "526654090180",
  appId: "1:526654090180:web:f787bf63bd715c4eef5291",
};

/* ================= INIT APP ================= */
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

/* ================= AUTH (Persistent Login) ================= */
let auth: Auth;

try {
  const { getReactNativePersistence } = require('firebase/auth/react-native');
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  auth = getAuth(app);
}

/* ================= FIRESTORE (Expo Android FIX) ================= */
let db: Firestore;

try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true, // 🔥 REQUIRED for Expo Go + Android
  });
} catch {
  db = getFirestore(app);
}

/* ================= STORAGE ================= */
const storage = getStorage(app);

/* ================= EXPORTS ================= */
export {
    auth, createUserWithEmailAndPassword, db, signInWithEmailAndPassword,
    signOut, storage
};

    export type { Auth, AuthError, UserCredential };

