import * as tf from "@tensorflow/tfjs";
import { FEATURE_SIZE } from "./features";
import type { Dataset } from "./dataset";
import { readRaw, writeJSON } from "./storage";

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const MOTION_LETTERS = ["J", "Z"];
export const MODEL_URL = "indexeddb://signlens-asl";
/** Optional shared model: export with "Download model", then put the files in public/model/. */
export const HOSTED_MODEL_URL = "/model/signlens-asl.json";

const INFO_KEY = "signlens.modelInfo";
export type ModelInfo = { trainedAt: string; samples: number; letters: string[]; accuracy: number; valAccuracy: number | null; source: "local" | "hosted" };

let model: tf.LayersModel | null = null;
let loading: Promise<tf.LayersModel | null> | null = null;
const listeners = new Set<() => void>();

export function onModelChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function emit() {
  listeners.forEach((fn) => fn());
}

export function buildModel() {
  const m = tf.sequential();
  m.add(tf.layers.dense({ inputShape: [FEATURE_SIZE], units: 128, activation: "relu" }));
  m.add(tf.layers.dropout({ rate: 0.2 }));
  m.add(tf.layers.dense({ units: 64, activation: "relu" }));
  m.add(tf.layers.dense({ units: LETTERS.length, activation: "softmax" }));
  m.compile({ optimizer: tf.train.adam(0.001), loss: "categoricalCrossentropy", metrics: ["accuracy"] });
  return m;
}

export function getModelInfo(): ModelInfo | null {
  return readRaw<ModelInfo | null>(INFO_KEY, null);
}

/** Loads the saved model once: this browser's IndexedDB first, then a hosted model in public/model/. */
export function loadClassifier(): Promise<tf.LayersModel | null> {
  if (model) return Promise.resolve(model);
  if (!loading) {
    loading = (async () => {
      try {
        model = await tf.loadLayersModel(MODEL_URL);
        return model;
      } catch {
        /* nothing saved locally */
      }
      try {
        const head = await fetch(HOSTED_MODEL_URL, { method: "HEAD" });
        const type = head.headers.get("content-type") ?? "";
        if (head.ok && type.includes("json")) {
          model = await tf.loadLayersModel(HOSTED_MODEL_URL);
          if (!getModelInfo()) writeJSON(INFO_KEY, { trainedAt: "", samples: 0, letters: LETTERS, accuracy: 0, valAccuracy: null, source: "hosted" });
          return model;
        }
      } catch {
        /* no hosted model */
      }
      return null;
    })().finally(() => {
      loading = null;
    });
  }
  return loading;
}

export type Prediction = { letter: string; confidence: number; probs: Float32Array };

export function predict(features: number[]): Prediction | null {
  if (!model) return null;
  const probs = tf.tidy(() => {
    const out = model!.predict(tf.tensor2d([features], [1, FEATURE_SIZE])) as tf.Tensor;
    return out.dataSync() as Float32Array;
  });
  let best = 0;
  for (let i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
  return { letter: LETTERS[best], confidence: probs[best], probs };
}

export type EpochLog = { epoch: number; loss: number; acc: number; valLoss?: number; valAcc?: number };

export async function trainClassifier(ds: Dataset, opts: { epochs: number; onEpoch: (log: EpochLog) => void }) {
  const xs: number[][] = [];
  const ys: number[] = [];
  for (const [letter, rows] of Object.entries(ds)) {
    const idx = LETTERS.indexOf(letter);
    if (idx < 0) continue;
    for (const r of rows) {
      if (r.length !== FEATURE_SIZE) continue;
      xs.push(r);
      ys.push(idx);
    }
  }
  const letters = Object.keys(ds).filter((l) => (ds[l]?.length ?? 0) > 0);
  if (letters.length < 2) throw new Error("Record samples for at least 2 letters before training.");

  // Shuffle once so the validation split contains every letter.
  const order = xs.map((_, i) => i).sort(() => Math.random() - 0.5);
  const X = tf.tensor2d(order.map((i) => xs[i]), [xs.length, FEATURE_SIZE]);
  const yIdx = tf.tensor1d(order.map((i) => ys[i]), "int32");
  const Y = tf.oneHot(yIdx, LETTERS.length);
  yIdx.dispose();

  const m = buildModel();
  let last: EpochLog = { epoch: 0, loss: 0, acc: 0 };
  try {
    await m.fit(X, Y, {
      epochs: opts.epochs,
      batchSize: 32,
      shuffle: true,
      validationSplit: xs.length >= 50 ? 0.15 : 0,
      callbacks: {
        onEpochEnd: async (epoch, logs) => {
          last = {
            epoch: epoch + 1,
            loss: logs?.loss ?? 0,
            acc: (logs?.acc ?? logs?.accuracy ?? 0) as number,
            valLoss: logs?.val_loss,
            valAcc: (logs?.val_acc ?? logs?.val_accuracy) as number | undefined
          };
          opts.onEpoch(last);
          await tf.nextFrame();
        }
      }
    });
  } finally {
    X.dispose();
    Y.dispose();
  }

  await m.save(MODEL_URL);
  model?.dispose();
  model = m;
  writeJSON(INFO_KEY, {
    trainedAt: new Date().toISOString(),
    samples: xs.length,
    letters,
    accuracy: last.acc,
    valAccuracy: last.valAcc ?? null,
    source: "local"
  } satisfies ModelInfo);
  emit();
  return last;
}

export async function downloadModel() {
  const m = await loadClassifier();
  if (!m) throw new Error("No trained model to download yet.");
  await m.save("downloads://signlens-asl");
}

export async function deleteModel() {
  try {
    await tf.io.removeModel(MODEL_URL);
  } catch {
    /* already gone */
  }
  model?.dispose();
  model = null;
  writeJSON(INFO_KEY, null);
  emit();
}
