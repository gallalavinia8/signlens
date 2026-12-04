// Mirrors the app's localStorage data to Firestore, per signed-in user.
//
//   users/{uid}                 -> profile (email, displayName, createdAt, lastLoginAt)
//   users/{uid}/data/settings   -> { value: Settings (minus device-only fields), updatedAt }
//   users/{uid}/data/progress   -> { value: ProgressData, updatedAt }
//   users/{uid}/data/favorites  -> { value: string[], updatedAt }
//
// The stores keep using readJSON / writeJSON exactly as before. Every writeJSON is
// picked up here and uploaded (debounced). Changes made on another device arrive
// through a live listener, get written to localStorage, and REMOTE_DATA_EVENT tells
// the matching store to re-read.
import { collection, doc, getDocs, onSnapshot, setDoc, serverTimestamp, type Unsubscribe } from "firebase/firestore";
import { db } from "./firebase";
import { onLocalWrite, REMOTE_DATA_EVENT } from "./storage";

/** localStorage key -> Firestore doc id under users/{uid}/data */
export const SYNCED_KEYS: Record<string, string> = {
  "signlens.settings": "settings",
  "signlens.progress": "progress",
  "signlens.favorites": "favorites"
};

/** Settings that belong to one device (a camera id means nothing on another phone). */
const DEVICE_ONLY_SETTINGS = ["cameraId"];

/** Old local-only account data (email + password hash). Removed, never uploaded. */
export const LEGACY_KEYS = ["signlens.account", "signlens.session"];

const DEBOUNCE_MS = 1200;
/** Safety net: never upload one key more than this many times per minute. */
const MAX_UPLOADS_PER_MINUTE = 20;

let uid: string | null = null;
let unsubscribe: Unsubscribe | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const pending = new Map<string, string>(); // key -> raw JSON waiting to upload
const lastSynced = new Map<string, string>(); // key -> canonical JSON known to match the cloud

const uploadLog = new Map<string, number[]>(); // key -> upload timestamps (last minute)

/**
 * JSON with object keys sorted. Firestore returns map fields in alphabetical order,
 * so plain JSON.stringify would see "{a,b}" vs "{b,a}" as different data and two
 * open tabs/devices would keep re-uploading to each other.
 */
function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.keys(v as Record<string, unknown>)
          .sort()
          .reduce<Record<string, unknown>>((acc, k) => {
            acc[k] = (v as Record<string, unknown>)[k];
            return acc;
          }, {})
      : v
  );
}

const keyForDoc = (docId: string) => Object.keys(SYNCED_KEYS).find((k) => SYNCED_KEYS[k] === docId);

function parse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** What actually goes to the cloud for a key (device-only fields stripped). */
function toCloud(key: string, raw: string): unknown {
  const value = parse(raw);
  if (key === "signlens.settings" && value && typeof value === "object") {
    const copy = { ...(value as Record<string, unknown>) };
    DEVICE_ONLY_SETTINGS.forEach((f) => delete copy[f]);
    return copy;
  }
  return value;
}

/** Cloud value -> raw JSON for localStorage (device-only fields kept from this device). */
function fromCloud(key: string, value: unknown): string {
  if (key === "signlens.settings" && value && typeof value === "object") {
    const local = (parse(localStorage.getItem(key)) ?? {}) as Record<string, unknown>;
    const merged = { ...(value as Record<string, unknown>) };
    DEVICE_ONLY_SETTINGS.forEach((f) => {
      if (f in local) merged[f] = local[f];
    });
    return JSON.stringify(merged);
  }
  return JSON.stringify(value);
}

function schedule(ms = DEBOUNCE_MS) {
  clearTimeout(timer);
  timer = setTimeout(() => void flushCloudSync(), ms);
}

// Every writeJSON / removeKey in the app passes through here.
onLocalWrite((key, raw) => {
  if (!uid || !(key in SYNCED_KEYS) || raw === null) return;
  if (lastSynced.get(key) === stable(toCloud(key, raw))) return; // already in the cloud
  pending.set(key, raw);
  schedule();
});

/** Upload pending changes now. */
export async function flushCloudSync(): Promise<void> {
  clearTimeout(timer);
  const user = uid;
  if (!user || pending.size === 0) return;
  const entries = [...pending.entries()];
  pending.clear();

  await Promise.all(
    entries.map(async ([key, raw]) => {
      const value = toCloud(key, raw);
      const now = Date.now();
      const recent = (uploadLog.get(key) ?? []).filter((t) => now - t < 60_000);
      if (recent.length >= MAX_UPLOADS_PER_MINUTE) {
        // Something is saving in a loop: hold this key for a minute instead of burning the free quota.
        console.warn(`[cloudSync] ${key} is changing too often, pausing its upload for a minute`);
        if (!pending.has(key)) pending.set(key, raw);
        schedule(60_000);
        return;
      }
      uploadLog.set(key, [...recent, now]);
      lastSynced.set(key, stable(value));
      try {
        await setDoc(doc(db, "users", user, "data", SYNCED_KEYS[key]), { value, updatedAt: serverTimestamp() });
      } catch (err) {
        console.warn(`[cloudSync] upload of ${key} failed, retrying`, err);
        lastSynced.delete(key);
        if (!pending.has(key)) pending.set(key, raw);
        schedule(10_000);
      }
    })
  );
}

/** Put a cloud value into localStorage and tell the store. Returns true if anything changed. */
function applyRemote(key: string, value: unknown): boolean {
  if (value === undefined) return false;
  const canon = stable(value);
  if (pending.has(key)) return false; // this device has a newer unsaved change
  lastSynced.set(key, canon);
  const localRaw = localStorage.getItem(key);
  if (localRaw && stable(toCloud(key, localRaw)) === canon) return false;
  try {
    localStorage.setItem(key, fromCloud(key, value));
  } catch {
    /* storage disabled */
  }
  window.dispatchEvent(new CustomEvent(REMOTE_DATA_EVENT, { detail: key }));
  return true;
}

/** Call after sign-in. Pulls this user's data, then keeps it in sync both ways. */
export async function startCloudSync(userId: string): Promise<void> {
  if (uid === userId) return;
  stopListening();
  uid = null;
  pending.clear();
  lastSynced.clear();

  const col = collection(db, "users", userId, "data");
  const snap = await getDocs(col);
  const inCloud = new Set<string>();
  snap.forEach((d) => {
    const key = keyForDoc(d.id);
    if (!key) return;
    inCloud.add(key);
    applyRemote(key, d.data().value);
  });

  uid = userId;

  // First sign-in with this account: upload what this device already has.
  Object.keys(SYNCED_KEYS).forEach((key) => {
    const raw = localStorage.getItem(key);
    if (!inCloud.has(key) && raw) pending.set(key, raw);
  });
  if (pending.size) void flushCloudSync();

  // Live updates from other devices.
  unsubscribe = onSnapshot(
    col,
    (s) => {
      s.docChanges().forEach((change) => {
        if (change.type === "removed" || change.doc.metadata.hasPendingWrites) return;
        const key = keyForDoc(change.doc.id);
        if (key) applyRemote(key, change.doc.data().value);
      });
    },
    (err) => console.warn("[cloudSync] live updates stopped", err)
  );
}

function stopListening() {
  unsubscribe?.();
  unsubscribe = null;
}

/** Call before sign-out. Saves what's pending, then wipes this user's data from the device. */
export async function stopCloudSync(): Promise<void> {
  await Promise.race([flushCloudSync(), new Promise((r) => setTimeout(r, 4000))]);
  stopListening();
  uid = null;
  pending.clear();
  lastSynced.clear();
  [...Object.keys(SYNCED_KEYS), ...LEGACY_KEYS].forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new CustomEvent(REMOTE_DATA_EVENT, { detail: key }));
  });
}

// Save right away when the tab / app goes to the background.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => void flushCloudSync());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushCloudSync();
  });
}
