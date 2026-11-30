// Training samples live in IndexedDB (they can reach a few MB, too big for localStorage).
import { FEATURE_SIZE } from "./features";

export type Dataset = Record<string, number[][]>;

const DB = "signlens-data";
const STORE = "samples";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadDataset(): Promise<Dataset> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const out: Dataset = {};
    const req = store.openCursor();
    req.onsuccess = () => {
      const cur = req.result;
      if (cur) {
        out[String(cur.key)] = cur.value as number[][];
        cur.continue();
      } else resolve(out);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveLetter(letter: string, samples: number[][]) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(samples, letter);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearDataset(letter?: string) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    if (letter) tx.objectStore(STORE).delete(letter);
    else tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function exportDataset(ds: Dataset) {
  const blob = new Blob([JSON.stringify({ version: 1, featureSize: FEATURE_SIZE, samples: ds })], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `signlens-dataset-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Merges an exported dataset file into the current one (so a class can pool samples from many signers). */
export async function importDataset(file: File, current: Dataset): Promise<Dataset> {
  const json = JSON.parse(await file.text());
  if (json.featureSize !== FEATURE_SIZE || typeof json.samples !== "object") {
    throw new Error("This file isn't a SignLens dataset for this version.");
  }
  const merged: Dataset = { ...current };
  for (const [letter, rows] of Object.entries(json.samples as Dataset)) {
    const valid = rows.filter((r) => Array.isArray(r) && r.length === FEATURE_SIZE);
    merged[letter] = [...(merged[letter] ?? []), ...valid];
    await saveLetter(letter, merged[letter]);
  }
  return merged;
}
