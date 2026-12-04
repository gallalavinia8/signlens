import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, indexedDBLocalPersistence, browserLocalPersistence, type Auth } from "firebase/auth";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// initializeAuth (not getAuth): getAuth also loads the popup/redirect helpers, which can
// hang inside the Android WebView used by the APK. Email/password needs none of that.
let _auth: Auth;
try {
  _auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
} catch {
  _auth = getAuth(app); // already initialized (Vite hot reload)
}
export const auth = _auth;

// Offline cache: the app keeps working without internet and syncs when it's back.
let _db: Firestore;
try {
  _db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
} catch {
  _db = getFirestore(app); // already initialized (Vite hot reload)
}
export const db = _db;
