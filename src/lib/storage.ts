// Small, safe localStorage helpers. Every read/write is wrapped because storage can be
// disabled (private mode, quota) and the app must keep working in memory.
export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function readRaw<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

// --- Cloud sync hooks -------------------------------------------------------
// cloudSync.ts listens to every local write so it can mirror it to Firestore,
// and fires REMOTE_DATA_EVENT when cloud data replaced a key so stores re-read it.
type WriteListener = (key: string, raw: string | null) => void;
const writeListeners = new Set<WriteListener>();

export function onLocalWrite(cb: WriteListener): () => void {
  writeListeners.add(cb);
  return () => {
    writeListeners.delete(cb);
  };
}

function emitWrite(key: string, raw: string | null) {
  writeListeners.forEach((cb) => {
    try {
      cb(key, raw);
    } catch {
      /* a listener must never break a save */
    }
  });
}

export const REMOTE_DATA_EVENT = "signlens:remote-data";

/** Runs `cb` whenever data for `key` was replaced by data from the cloud (or cleared on logout). */
export function onRemoteData(key: string, cb: () => void): () => void {
  const handler = (e: Event) => {
    if ((e as CustomEvent<string>).detail === key) cb();
  };
  window.addEventListener(REMOTE_DATA_EVENT, handler);
  return () => window.removeEventListener(REMOTE_DATA_EVENT, handler);
}

export function writeJSON(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  try {
    localStorage.setItem(key, raw);
  } catch {
    /* ignore quota / disabled storage */
  }
  emitWrite(key, raw);
}

export function removeKey(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
  emitWrite(key, null);
}

export async function sha256(text: string): Promise<string> {
  if (!crypto?.subtle) return btoa(unescape(encodeURIComponent(text)));
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Local day key, e.g. "2026-11-28" (uses the device's time zone, not UTC). */
export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
