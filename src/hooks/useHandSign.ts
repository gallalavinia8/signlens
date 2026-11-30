import { useEffect, useRef, useState } from "react";
import { estimate, loadHandDetector, type HandResult } from "../lib/handModel";
import { tipPosition, toFeatures } from "../lib/features";
import { loadClassifier, onModelChange, predict } from "../lib/classifier";

export type HandSignState = {
  /** Letter accepted after it stayed stable (≈8 frames, ≥ 0.8 confidence). */
  letter: string | null;
  /** Confidence of the current frame's best guess (0–1). */
  confidence: number;
  /** Best guess for the current frame, before smoothing. */
  rawLetter: string | null;
  handDetected: boolean;
  loading: boolean;
  error: string | null;
  modelMissing: boolean;
  hand: HandResult | null;
  /** True while recent confidence is below the threshold even though a hand is visible. */
  lowConfidence: boolean;
};

type Options = {
  enabled?: boolean;
  stableFrames?: number;
  minConfidence?: number;
  fps?: number;
  /** Called once each time a letter is accepted. Repeats need the hand to drop or change first. */
  onLetter?: (letter: string, confidence: number) => void;
  /** Called every processed frame with the detected hand (used by the trainer). */
  onFrame?: (hand: HandResult | null) => void;
  /** Skip the classifier (trainer page only needs keypoints). */
  detectOnly?: boolean;
};

const initial: HandSignState = {
  letter: null,
  confidence: 0,
  rawLetter: null,
  handDetected: false,
  loading: true,
  error: null,
  modelMissing: false,
  hand: null,
  lowConfidence: false
};

type TipSample = { t: number; x: number; y: number; size: number };

// --- J / Z: motion letters --------------------------------------------------
// The static classifier sees the starting hand shape (I for J, an index point for Z).
// We then look at the fingertip path over the last ~1.2 s to decide if it was traced.
function pathStats(path: TipSample[]) {
  let travel = 0;
  let reversals = 0;
  let lastDir = 0;
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x;
    const dy = path[i].y - path[i - 1].y;
    travel += Math.hypot(dx, dy);
    if (Math.abs(dx) > 0.004) {
      const dir = Math.sign(dx);
      if (lastDir && dir !== lastDir) reversals++;
      lastDir = dir;
    }
  }
  const size = path.reduce((s, p) => s + p.size, 0) / Math.max(1, path.length);
  const first = path[0];
  const lastP = path[path.length - 1];
  return { travel: travel / (size || 1), reversals, dy: (lastP.y - first.y) / (size || 1), dx: (lastP.x - first.x) / (size || 1) };
}

function detectMotion(base: string, pinky: TipSample[], index: TipSample[]): string | null {
  if ((base === "I" || base === "J") && pinky.length >= 8) {
    const s = pathStats(pinky);
    // J: pinky sweeps down and curls sideways.
    if (s.travel > 0.9 && s.dy > 0.25 && Math.abs(s.dx) > 0.2) return "J";
  }
  if ((base === "D" || base === "X" || base === "Z" || base === "G") && index.length >= 10) {
    const s = pathStats(index);
    // Z: index draws across, back diagonally, and across again (two direction changes).
    if (s.travel > 1.6 && s.reversals >= 2 && s.dy > 0.2) return "Z";
  }
  return null;
}

export function useHandSign(video: HTMLVideoElement | null, opts: Options = {}): HandSignState {
  const { enabled = true, stableFrames = 8, minConfidence = 0.8, fps = 15, detectOnly = false } = opts;
  const [state, setState] = useState<HandSignState>(initial);
  const onLetterRef = useRef(opts.onLetter);
  const onFrameRef = useRef(opts.onFrame);
  onLetterRef.current = opts.onLetter;
  onFrameRef.current = opts.onFrame;
  const [modelVersion, setModelVersion] = useState(0);

  useEffect(() => onModelChange(() => setModelVersion((v) => v + 1)), []);

  useEffect(() => {
    if (!enabled || !video) {
      setState((s) => ({ ...s, hand: null, handDetected: false, letter: null, rawLetter: null, confidence: 0 }));
      return;
    }
    let stopped = false;
    let raf = 0;
    let busy = false;
    let last = 0;
    let hasModel = false;

    let streakLetter: string | null = null;
    let streak = 0;
    let lastEmitted: string | null = null;
    let released = true;
    let noHand = 0;
    let lowFrames = 0;
    const pinkyPath: TipSample[] = [];
    const indexPath: TipSample[] = [];

    setState((s) => ({ ...s, loading: true, error: null }));

    (async () => {
      try {
        await loadHandDetector();
        if (!detectOnly) hasModel = !!(await loadClassifier());
        if (stopped) return;
        setState((s) => ({ ...s, loading: false, modelMissing: !detectOnly && !hasModel }));
        raf = requestAnimationFrame(tick);
      } catch (e) {
        if (stopped) return;
        console.error(e);
        setState((s) => ({
          ...s,
          loading: false,
          error: "Couldn't load the hand-tracking model. Check your internet connection (the model downloads on first use) and reload."
        }));
      }
    })();

    function emit(letter: string, conf: number) {
      if (letter !== lastEmitted || released) {
        lastEmitted = letter;
        released = false;
        onLetterRef.current?.(letter, conf);
      }
    }

    function process(hand: HandResult | null) {
      onFrameRef.current?.(hand);
      const now = performance.now();
      if (!hand) {
        noHand++;
        streak = 0;
        streakLetter = null;
        pinkyPath.length = 0;
        indexPath.length = 0;
        if (noHand >= 3) released = true;
        setState((s) => ({ ...s, hand: null, handDetected: false, letter: null, rawLetter: null, confidence: 0, lowConfidence: false }));
        return;
      }
      noHand = 0;
      if (detectOnly || !hasModel) {
        setState((s) => ({ ...s, hand, handDetected: true }));
        return;
      }

      const pred = predict(toFeatures(hand));
      if (!pred) return;

      const w = video!.videoWidth;
      const h = video!.videoHeight;
      pinkyPath.push({ t: now, ...tipPosition(hand, 20, w, h) });
      indexPath.push({ t: now, ...tipPosition(hand, 8, w, h) });
      while (pinkyPath.length && now - pinkyPath[0].t > 1200) pinkyPath.shift();
      while (indexPath.length && now - indexPath[0].t > 1200) indexPath.shift();

      let candidate = pred.confidence >= minConfidence ? pred.letter : null;
      let conf = pred.confidence;

      const motion = detectMotion(pred.letter, pinkyPath, indexPath);
      if (motion && pred.confidence >= minConfidence * 0.75) {
        candidate = motion;
        conf = Math.max(pred.confidence, minConfidence);
        pinkyPath.length = 0;
        indexPath.length = 0;
        streakLetter = motion;
        streak = stableFrames; // motion already spans many frames
      } else if (candidate && candidate === streakLetter) streak++;
      else {
        streakLetter = candidate;
        streak = candidate ? 1 : 0;
      }

      if (!candidate) {
        lowFrames++;
        if (lowFrames >= 5) released = true; // a clear transition counts as "hand changed"
      } else lowFrames = 0;

      const stable = candidate && streak >= stableFrames ? candidate : null;
      if (stable) emit(stable, conf);

      setState((s) => ({
        ...s,
        hand,
        handDetected: true,
        rawLetter: pred.letter,
        confidence: conf,
        letter: stable ?? (s.letter && s.letter === candidate ? s.letter : null),
        lowConfidence: lowFrames >= 5
      }));
    }

    function tick(t: number) {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      if (busy || t - last < 1000 / fps || document.hidden) return;
      last = t;
      busy = true;
      estimate(video!)
        .then((hand) => !stopped && process(hand))
        .catch((e) => console.warn("hand estimate failed", e))
        .finally(() => {
          busy = false;
        });
    }

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [enabled, video, stableFrames, minConfidence, fps, detectOnly, modelVersion]);

  return state;
}
