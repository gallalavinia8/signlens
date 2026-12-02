import { FilesetResolver, GestureRecognizer } from "@mediapipe/tasks-vision";

// Google MediaPipe Tasks (Hand Landmarker + Gesture Recognizer), running in the browser.
// The WASM runtime version MUST match the "@mediapipe/tasks-vision" version in package.json.
const TASKS_VERSION = "0.10.14";
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/wasm`;
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task";

export type Point = { x: number; y: number; z?: number; name?: string };
export type HandResult = {
  /** 21 points in video pixel coordinates. */
  keypoints: Point[];
  /** 21 points in metres, hand-centred (MediaPipe world landmarks). */
  keypoints3D: Point[] | null;
  /** The signer's real hand (already corrected for the un-mirrored camera image). */
  handedness: "Left" | "Right";
  score: number;
  /** MediaPipe's built-in gesture (Open_Palm, Victory, ILoveYou, Thumb_Up, …) and its score. */
  gesture: { name: string; score: number } | null;
};

let recognizerPromise: Promise<GestureRecognizer> | null = null;
let delegate: "GPU" | "CPU" = "GPU";
let lastTimestamp = 0;

async function create(d: "GPU" | "CPU") {
  const vision = await FilesetResolver.forVisionTasks(WASM_URL);
  return GestureRecognizer.createFromOptions(vision, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate: d },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: 0.5,
    // Lower presence/tracking thresholds keep the hand during fast motion (J, Z).
    minHandPresenceConfidence: 0.4,
    minTrackingConfidence: 0.3
  });
}

/** Loads the MediaPipe gesture recognizer once (GPU first, CPU fallback) and reuses it everywhere. */
export function loadHandDetector(): Promise<GestureRecognizer> {
  if (!recognizerPromise) {
    recognizerPromise = (async () => {
      try {
        delegate = "GPU";
        return await create("GPU");
      } catch (e) {
        console.warn("MediaPipe GPU delegate failed, using CPU", e);
        delegate = "CPU";
        return create("CPU");
      }
    })().catch((e) => {
      recognizerPromise = null; // allow a retry
      throw e;
    });
  }
  return recognizerPromise;
}

export function getBackendName() {
  return `mediapipe-${delegate.toLowerCase()}`;
}

/** Runs MediaPipe on the current video frame. Returns null when no hand is visible. */
export async function estimate(video: HTMLVideoElement): Promise<HandResult | null> {
  if (video.readyState < 2 || !video.videoWidth) return null;
  const recognizer = await loadHandDetector();
  // VIDEO mode needs strictly increasing timestamps.
  let ts = performance.now();
  if (ts <= lastTimestamp) ts = lastTimestamp + 1;
  lastTimestamp = ts;

  const res = recognizer.recognizeForVideo(video, ts);
  const lm = res.landmarks?.[0];
  if (!lm || lm.length !== 21) return null;
  const w = video.videoWidth;
  const h = video.videoHeight;
  const world = res.worldLandmarks?.[0];
  const hand = res.handedness?.[0]?.[0];
  const g = res.gestures?.[0]?.[0];

  return {
    // z is relative depth in roughly the same scale as x, so scale it by the width too.
    keypoints: lm.map((p) => ({ x: p.x * w, y: p.y * h, z: p.z * w })),
    keypoints3D: world?.length === 21 ? world.map((p) => ({ x: p.x, y: p.y, z: p.z })) : null,
    // MediaPipe labels hands as if the image were mirrored (selfie). We feed the raw,
    // un-mirrored camera frame, so its "Left" is the signer's right hand.
    handedness: hand?.categoryName === "Left" ? "Right" : "Left",
    score: hand?.score ?? 0,
    gesture: g && g.categoryName && g.categoryName !== "None" ? { name: g.categoryName, score: g.score } : null
  };
}

/** Fingertip position in normalised video space (0..1), used for J / Z motion tracking. */
export function tipPosition(hand: HandResult, tip: 8 | 20, videoW: number, videoH: number) {
  const p = hand.keypoints[tip];
  const wrist = hand.keypoints[0];
  const knuckle = hand.keypoints[9];
  const size = Math.hypot(knuckle.x - wrist.x, knuckle.y - wrist.y) || 1;
  return { x: p.x / videoW, y: p.y / videoH, size: size / Math.max(videoW, videoH) };
}

/** Finger connections for drawing the skeleton (MediaPipe 21-point layout). */
export const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
];
