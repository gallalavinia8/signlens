import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "framer-motion";
import { readJSON, removeKey, sha256, writeJSON } from "../lib/storage";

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
const ACCOUNT_KEY = "signlens.account";
const SESSION_KEY = "signlens.session";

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

type Account = { email: string; passwordHash: string } | null;

type Ctx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  firstName: string;
  initials: string;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  changePassword: (current: string, next: string) => Promise<string | null>;
  hasAccount: boolean;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => readJSON(KEY, defaults));
  const [account, setAccount] = useState<Account>(() => readJSON<{ email: string; passwordHash: string }>(ACCOUNT_KEY, { email: "", passwordHash: "" }));

  useEffect(() => writeJSON(KEY, settings), [settings]);

  // Global accessibility switches.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("hc", settings.highContrast);
    root.classList.toggle("reduce-motion", settings.reduceMotion);
  }, [settings.highContrast, settings.reduceMotion]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const acc = { email: email.trim().toLowerCase(), passwordHash: await sha256(password) };
    writeJSON(ACCOUNT_KEY, acc);
    writeJSON(SESSION_KEY, { email: acc.email, at: Date.now() });
    setAccount(acc);
    setSettings((s) => ({ ...s, name: name.trim(), email: email.trim() }));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const e = email.trim().toLowerCase();
      // Accounts are stored in this browser only (no backend). If none exists yet,
      // the first login creates one so the app stays usable on a fresh device.
      if (account?.passwordHash && account.email) {
        if (account.email !== e) return "No account with that email on this device. Sign up first.";
        if ((await sha256(password)) !== account.passwordHash) return "Incorrect password.";
      } else {
        const acc = { email: e, passwordHash: await sha256(password) };
        writeJSON(ACCOUNT_KEY, acc);
        setAccount(acc);
        setSettings((s) => ({ ...s, email: s.email || email.trim() }));
      }
      writeJSON(SESSION_KEY, { email: e, at: Date.now() });
      return null;
    },
    [account]
  );

  const logout = useCallback(() => removeKey(SESSION_KEY), []);

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (account?.passwordHash && (await sha256(current)) !== account.passwordHash) return "Current password is incorrect.";
      const acc = { email: account?.email || settings.email.toLowerCase(), passwordHash: await sha256(next) };
      writeJSON(ACCOUNT_KEY, acc);
      setAccount(acc);
      return null;
    },
    [account, settings.email]
  );

  const value = useMemo<Ctx>(() => {
    const parts = settings.name.trim().split(/\s+/).filter(Boolean);
    const firstName = parts[0] ?? "";
    const initials = (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2) ?? "SL").toUpperCase();
    return {
      settings,
      update,
      firstName,
      initials,
      register,
      login,
      logout,
      changePassword,
      hasAccount: !!account?.passwordHash
    };
  }, [settings, update, register, login, logout, changePassword, account]);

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
