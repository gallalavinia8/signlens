import * as tf from "@tensorflow/tfjs";
import "@tensorflow/tfjs-backend-webgl";
import * as handPoseDetection from "@tensorflow-models/hand-pose-detection";

export type Point = { x: number; y: number; z?: number; name?: string };
export type HandResult = {
  keypoints: Point[]; // 21 points in video pixel coordinates
  keypoints3D: Point[] | null; // 21 points in metres, hand-centred (if available)
  handedness: "Left" | "Right";
  score: number;
};

let detectorPromise: Promise<handPoseDetection.HandDetector> | null = null;
let backendName = "";

async function initBackend() {
  for (const b of ["webgl", "wasm", "cpu"]) {
    try {
      // "wasm" only exists if @tensorflow/tfjs-backend-wasm is installed; setBackend throws otherwise and we move on.
      if (await tf.setBackend(b)) {
        await tf.ready();
        backendName = b;
        return b;
      }
    } catch {
      /* try the next backend */
    }
  }
  throw new Error("No TensorFlow.js backend could start on this device.");
}

/** Loads the MediaPipe Hands (tfjs runtime, lite) detector once and reuses it everywhere. */
export function loadHandDetector(): Promise<handPoseDetection.HandDetector> {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      await initBackend();
      return handPoseDetection.createDetector(handPoseDetection.SupportedModels.MediaPipeHands, {
        runtime: "tfjs",
        modelType: "lite",
        maxHands: 1
      });
    })().catch((e) => {
      detectorPromise = null; // allow a retry
      throw e;
    });
  }
  return detectorPromise;
}

export function getBackendName() {
  return backendName;
}

/** Runs the detector on the current video frame. Returns null when no hand is visible. */
export async function estimate(video: HTMLVideoElement): Promise<HandResult | null> {
  if (video.readyState < 2 || !video.videoWidth) return null;
  const detector = await loadHandDetector();
  const hands = await detector.estimateHands(video, { flipHorizontal: false });
  const h = hands[0];
  if (!h || h.keypoints.length !== 21) return null;
  return {
    keypoints: h.keypoints.map((k) => ({ x: k.x, y: k.y, name: k.name })),
    keypoints3D: h.keypoints3D?.length === 21 ? h.keypoints3D.map((k) => ({ x: k.x, y: k.y, z: k.z ?? 0 })) : null,
    handedness: h.handedness === "Left" ? "Left" : "Right",
    score: h.score ?? 0
  };
}

/** Finger connections for drawing the skeleton (MediaPipe 21-point layout). */
export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
];
