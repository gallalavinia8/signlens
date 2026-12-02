import { useEffect, useRef, useState } from "react";
import { estimate, loadHandDetector, tipPosition, type HandResult } from "../lib/handModel";
import { classify, type SignScore, type Vocab } from "../lib/signRecognizer";
import { detectMotion, J_WINDOW_MS, Z_WINDOW_MS, type TipSample } from "../lib/motion";

export type HandSignState = {
  /** Sign (letter or word) accepted after it stayed stable for a few frames above the threshold. */
  letter: string | null;
  /** Match % of the current best guess (0–1). */
  confidence: number;
  /** Best guess for the current frame (smoothed over a few frames). */
  rawLetter: string | null;
  /** Top matches with their scores, best first. */
  top: SignScore[];
  handDetected: boolean;
  loading: boolean;
  error: string | null;
  hand: HandResult | null;
  /** True while recent confidence is below the threshold even though a hand is visible. */
  lowConfidence: boolean;
};

type Options = {
  enabled?: boolean;
  stableFrames?: number;
  minConfidence?: number;
  fps?: number;
  /** "letters" = ASL fingerspelling A–Z, "words" = word signs (Hello, Thank You, …). */
  vocab?: Vocab;
  /** Called once each time a sign is accepted. Repeats need the hand to drop or change first. */
  onLetter?: (letter: string, confidence: number) => void;
};

const initial: HandSignState = {
  letter: null,
  confidence: 0,
  rawLetter: null,
  top: [],
  handDetected: false,
  loading: true,
  error: null,
  hand: null,
  lowConfidence: false
};

export function useHandSign(video: HTMLVideoElement | null, opts: Options = {}): HandSignState {
  const { enabled = true, stableFrames = 6, minConfidence = 0.78, fps = 20, vocab = "letters" } = opts;
  const [state, setState] = useState<HandSignState>(initial);
  const onLetterRef = useRef(opts.onLetter);
  onLetterRef.current = opts.onLetter;

  useEffect(() => {
    if (!enabled || !video) {
      setState((s) => ({ ...s, hand: null, handDetected: false, letter: null, rawLetter: null, confidence: 0, top: [] }));
      return;
    }
    let stopped = false;
    let raf = 0;
    let busy = false;
    let last = 0;
    // Exponential smoothing of every sign's score, so the % doesn't flicker frame to frame.
    const ema = new Map<string, number>();
    const ALPHA = 0.45;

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
        if (stopped) return;
        setState((s) => ({ ...s, loading: false }));
        raf = requestAnimationFrame(tick);
      } catch (e) {
        if (stopped) return;
        console.error(e);
        setState((s) => ({
          ...s,
          loading: false,
          error: "Couldn't load MediaPipe hand tracking. Check your internet connection (the model downloads on first use) and reload."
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
      const now = performance.now();
      if (!hand) {
        noHand++;
        streak = 0;
        streakLetter = null;
        // A fast J / Z can lose the hand for a frame or two; keep the path unless it's really gone.
        if (noHand >= 5) {
          pinkyPath.length = 0;
          indexPath.length = 0;
        }
        ema.clear();
        if (noHand >= 3) released = true;
        setState((s) => ({ ...s, hand: null, handDetected: false, letter: null, rawLetter: null, confidence: 0, top: [], lowConfidence: false }));
        return;
      }
      noHand = 0;

      const raw = classify(hand, vocab);
      const smoothed = raw.scores
        .map(({ label, score }) => {
          const prev = ema.get(label);
          const val = prev === undefined ? score : prev + ALPHA * (score - prev);
          ema.set(label, val);
          return { label, score: val };
        })
        .sort((a, b) => b.score - a.score);
      const pred = { letter: smoothed[0].label, confidence: smoothed[0].score };

      const w = video!.videoWidth;
      const h = video!.videoHeight;
      pinkyPath.push({ t: now, ...tipPosition(hand, 20, w, h), shape: raw.shape.pinkyOnly });
      indexPath.push({ t: now, ...tipPosition(hand, 8, w, h), shape: raw.shape.indexOnly });
      while (pinkyPath.length && now - pinkyPath[0].t > J_WINDOW_MS) pinkyPath.shift();
      while (indexPath.length && now - indexPath[0].t > Z_WINDOW_MS) indexPath.shift();

      let candidate = pred.confidence >= minConfidence ? pred.letter : null;
      let conf = pred.confidence;

      const motion = vocab === "letters" ? detectMotion(pinkyPath, indexPath) : null;
      if (motion) {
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
        rawLetter: motion ?? pred.letter,
        confidence: conf,
        top: smoothed.slice(0, 3),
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
  }, [enabled, video, stableFrames, minConfidence, fps, vocab]);

  return state;
}
