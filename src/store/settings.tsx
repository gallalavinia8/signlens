import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import {
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  indexedDBLocalPersistence,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { LEGACY_KEYS, startCloudSync, stopCloudSync } from "../lib/cloudSync";
import { onRemoteData, readJSON, removeKey, writeJSON } from "../lib/storage";

export type Settings = {
  name: string;
  email: string;
  dailyReminder: boolean;
  weeklySummary: boolean;
  captions: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
  cameraId: string;
  speechLang: string;
  speechRate: number;
  devMode: boolean;
};

const KEY = "signlens.settings";

const defaults: Settings = {
  name: "",
  email: "",
  dailyReminder: true,
  weeklySummary: false,
  captions: true,
  reduceMotion: false,
  highContrast: false,
  cameraId: "",
  speechLang: "en-US",
  speechRate: 1,
  devMode: false
};

type Ctx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  firstName: string;
  initials: string;
  /** Firebase user, or null when signed out. */
  user: User | null;
  /** false until Firebase has told us whether someone is signed in (and their data is pulled). */
  authReady: boolean;
  register: (name: string, email: string, password: string) => Promise<string | null>;
  login: (email: string, password: string, remember?: boolean) => Promise<string | null>;
  logout: () => Promise<void>;
  changePassword: (current: string, next: string) => Promise<string | null>;
  updateName: (name: string) => Promise<string | null>;
  resetPassword: (email: string) => Promise<string | null>;
  hasAccount: boolean;
};

const SettingsContext = createContext<Ctx | null>(null);

/** Turns Firebase error codes into messages a learner can act on. */
export function authErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/missing-password":
      return "Enter your password.";
    case "auth/weak-password":
      return "Password must be at least 8 characters.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Log in instead.";
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "No internet connection. Check your connection and try again.";
    case "auth/requires-recent-login":
      return "Please log out and log in again, then retry.";
    default:
      return "Something went wrong. Please try again.";
  }
}

const withTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<void>((r) => setTimeout(r, ms))]);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => readJSON(KEY, defaults));
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => writeJSON(KEY, settings), [settings]);

  // Data replaced by the cloud (another device) or cleared on logout: re-read it.
  useEffect(() => onRemoteData(KEY, () => setSettings(readJSON(KEY, defaults))), []);

  // Firebase session. Accounts used to live only in this browser; those keys
  // (with password hashes) are removed so they never linger or get uploaded.
  useEffect(() => {
    LEGACY_KEYS.forEach(removeKey);
    return onAuthStateChanged(auth, async (u) => {
      if (u) {
        try {
          // Wait for the user's data before showing the app (max 6s, e.g. slow/offline).
          await withTimeout(startCloudSync(u.uid), 6000);
        } catch (err) {
          console.warn("[auth] cloud sync failed, using this device's data", err);
        }
        setSettings((s) => ({ ...s, name: s.name || u.displayName || "", email: u.email ?? s.email }));
        void setDoc(
          doc(db, "users", u.uid),
          u.displayName
            ? { email: u.email, displayName: u.displayName, lastLoginAt: serverTimestamp() }
            : { email: u.email, lastLoginAt: serverTimestamp() },
          { merge: true }
        ).catch(() => {});
      }
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  // Global accessibility switches.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("hc", settings.highContrast);
    root.classList.toggle("reduce-motion", settings.reduceMotion);
  }, [settings.highContrast, settings.reduceMotion]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    try {
      await setPersistence(auth, indexedDBLocalPersistence);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const displayName = name.trim();
      await updateProfile(cred.user, { displayName });
      setSettings((s) => ({ ...s, name: displayName, email: cred.user.email ?? email.trim() }));
      void setDoc(
        doc(db, "users", cred.user.uid),
        { email: cred.user.email, displayName, createdAt: serverTimestamp() },
        { merge: true }
      ).catch(() => {});
      return null;
    } catch (err) {
      return authErrorMessage(err);
    }
  }, []);

  const login = useCallback(async (email: string, password: string, remember = true) => {
    try {
      // "Remember me" off: the session ends when the browser/tab is closed.
      await setPersistence(auth, remember ? indexedDBLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return null;
    } catch (err) {
      return authErrorMessage(err);
    }
  }, []);

  const logout = useCallback(async () => {
    await stopCloudSync(); // save pending changes, then clear this user's data from the device
    await signOut(auth);
  }, []);

  const changePassword = useCallback(async (current: string, next: string) => {
    const u = auth.currentUser;
    if (!u?.email) return "You're not logged in.";
    try {
      await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current));
      await updatePassword(u, next);
      return null;
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/invalid-credential" || code === "auth/wrong-password") return "Current password is incorrect.";
      return authErrorMessage(err);
    }
  }, []);

  const updateName = useCallback(async (name: string) => {
    const u = auth.currentUser;
    setSettings((s) => ({ ...s, name }));
    if (!u) return null;
    try {
      await updateProfile(u, { displayName: name });
      void setDoc(doc(db, "users", u.uid), { displayName: name }, { merge: true }).catch(() => {});
      return null;
    } catch (err) {
      return authErrorMessage(err);
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return null;
    } catch (err) {
      return authErrorMessage(err);
    }
  }, []);

  const value = useMemo<Ctx>(() => {
    const parts = settings.name.trim().split(/\s+/).filter(Boolean);
    const firstName = parts[0] ?? "";
    const initials = (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) ?? "SL").toUpperCase();
    return {
      settings,
      update,
      firstName,
      initials,
      user,
      authReady,
      register,
      login,
      logout,
      changePassword,
      updateName,
      resetPassword,
      hasAccount: !!user
    };
  }, [settings, update, user, authReady, register, login, logout, changePassword, updateName, resetPassword]);

  return (
    <SettingsContext.Provider value={value}>
      <MotionConfig reducedMotion={settings.reduceMotion ? "always" : "user"}>{children}</MotionConfig>
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
