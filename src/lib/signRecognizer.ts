import type { HandResult, Point } from "./handModel";

/**
 * Training-free sign recognizer.
 *
 * MediaPipe gives 21 hand landmarks. From them we measure how bent each finger is, where
 * the thumb sits, how far the fingers are spread and which way the hand points. Every sign
 * is described as a list of those conditions with a weight. Each condition returns 0..1,
 * and the weighted average is the "match %" shown on the camera box (e.g. "Hello: 96.4%").
 *
 * No recording or training is needed. To add a sign, add an entry to LETTER_SIGNS or WORD_SIGNS.
 */

export type Vocab = "letters" | "words";
export type SignScore = { label: string; score: number };
export type Classification = {
  label: string;
  confidence: number;
  scores: SignScore[];
  /** Hand-shape hints for the J / Z motion letters (0..1). */
  shape: { pinkyOnly: number; indexOnly: number };
};

export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const MOTION_LETTERS = ["J", "Z"];

/** Word signs (glosses follow the WLASL naming style: lowercase English words). */
export const WORDS = ["Hello", "Thank You", "I Love You", "Peace", "Good", "Bad", "Yes", "No", "OK", "Call Me"] as const;

export const WORD_HINTS: Record<(typeof WORDS)[number], string> = {
  Hello: "Open hand, fingers up, palm facing the camera.",
  "Thank You": "Flat hand, fingers together, tilted forward (or back of hand to the camera).",
  "I Love You": "Thumb, index and pinky out; middle and ring down.",
  Peace: "Index and middle up in a V, others down.",
  Good: "Thumbs up.",
  Bad: "Thumbs down.",
  Yes: "Closed fist (S hand), thumb across the front.",
  No: "Index and middle tips pinched to the thumb.",
  OK: "Thumb and index make a circle, other fingers up.",
  "Call Me": "Thumb and pinky out (like a phone)."
};

// ---------------------------------------------------------------------------
// Small math helpers
type V = [number, number, number];
const v = (p: Point): V => [p.x, p.y, p.z ?? 0];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V) => Math.hypot(a[0], a[1], a[2]) || 1e-6;
const scale = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const unit = (a: V) => scale(a, 1 / len(a));
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const angleDeg = (a: V, b: V) => (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b))))) * 180) / Math.PI;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const avg = (...xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/** 0 at `from`, 1 at `to` (works in either direction). */
function ramp(x: number, from: number, to: number) {
  return clamp01((x - from) / (to - from));
}
/** Trapezoid: 0 below a, rises to 1 at b, stays 1 to c, falls to 0 at d. */
function band(x: number, a: number, b: number, c: number, d: number) {
  if (x <= a || x >= d) return 0;
  if (x < b) return (x - a) / (b - a);
  if (x <= c) return 1;
  return (d - x) / (d - c);
}

// ---------------------------------------------------------------------------
// Hand measurements

const FINGERS = [
  [1, 2, 3, 4], // thumb
  [5, 6, 7, 8], // index
  [9, 10, 11, 12], // middle
  [13, 14, 15, 16], // ring
  [17, 18, 19, 20] // pinky
];

export type HandFeatures = {
  /** Total bend of each finger in degrees (index..pinky at 1..4). ~0 straight, ~250 full fist. */
  curl: number[];
  mcpBend: number[];
  tipBend: number[];
  /** Fuzzy states per finger (index 0 = thumb). */
  ext: number[];
  fold: number[];
  bent: number[];
  thumbOut: number;
  /** Thumb tip across the palm: <0 outside the index side, 0 = index knuckle, 1 = pinky knuckle. */
  thumbAcross: number;
  /** Thumb tip in front (+) of or behind (−) the curled index/middle fingers, in hand sizes. */
  thumbDepth: number;
  /** Thumb tip height minus index tip height along the hand (hand sizes). */
  thumbAboveIndexTip: number;
  /** Thumb tip height above the knuckle row (hand sizes). K: thumb up between the fingers (>0). V/U: thumb holds ring/pinky down (<0). */
  thumbAboveKnuckles: number;
  /** 3D pointing of the index finger: +1 straight down, −1 straight up (works even when pointing at the camera). */
  indexDown3D: number;
  handDown3D: number;
  /** Fingertip distances in hand sizes. */
  d: (a: number, b: number) => number;
  /** Angle (deg) between the index and middle fingers. */
  spreadIM: number;
  spreadMR: number;
  /** >0 when index and middle fingers are crossed (R). */
  crossIM: number;
  /** Angle (deg) between the thumb and index finger directions (L ≈ 90). */
  thumbIndexAngle: number;
  /** Image directions: +1 = points up on screen, −1 = down. */
  handUp: number;
  indexUp: number;
  indexSide: number;
  thumbUp: number;
  /** +1 = palm faces the camera, −1 = back of the hand faces the camera. */
  palmFacing: number;
};

export function measure(hand: HandResult): HandFeatures {
  // 3D points: world landmarks (metres) when available, else pixel points with relative depth.
  const P = (hand.keypoints3D ?? hand.keypoints).map(v);
  const img = hand.keypoints.map(v);
  const W = P[0];
  const size = len(sub(P[9], W));

  // Local hand frame: y = wrist → middle knuckle, x = index knuckle → pinky knuckle, z = palm normal.
  const yAxis = unit(sub(P[9], W));
  const xr = sub(P[17], P[5]);
  const xAxis = unit(sub(xr, scale(yAxis, dot(xr, yAxis))));
  const n = cross(xAxis, yAxis);

  const curl: number[] = [];
  const mcpBend: number[] = [];
  const tipBend: number[] = [];
  FINGERS.forEach(([a, b, c, d], f) => {
    const m = angleDeg(sub(P[a], W), sub(P[b], P[a]));
    const t = angleDeg(sub(P[b], P[a]), sub(P[c], P[b])) + angleDeg(sub(P[c], P[b]), sub(P[d], P[c]));
    mcpBend.push(m);
    tipBend.push(t);
    curl.push(m + t);
  });

  const dist = (a: number, b: number) => len(sub(P[a], P[b])) / size;

  // Palm side: which way the palm faces along n. Curled fingertips fall toward the palm,
  // which is reliable for fists; otherwise use MediaPipe handedness.
  const curledTips = [1, 2, 3, 4].filter((f) => curl[f] > 140);
  let palmSign: number;
  if (curledTips.length >= 3) {
    const s = avg(...curledTips.map((f) => dot(sub(P[FINGERS[f][3]], P[FINGERS[f][0]]), n)));
    palmSign = s >= 0 ? 1 : -1;
  } else {
    // For the signer's right hand on an un-mirrored camera image, n points away from the palm.
    palmSign = hand.handedness === "Right" ? -1 : 1;
  }
  const palm = scale(n, palmSign);
  const local = (i: number): V => {
    const r = sub(P[i], W);
    return [dot(r, xAxis) / size, dot(r, yAxis) / size, dot(r, palm) / size];
  };

  const L4 = local(4);
  const ix = local(5)[0];
  const px = local(17)[0];
  const thumbAcross = (L4[0] - ix) / (px - ix || 1e-6);
  const thumbDepth = L4[2] - avg(local(6)[2], local(7)[2], local(10)[2], local(11)[2]);
  const thumbAboveIndexTip = L4[1] - local(8)[1];
  const thumbAboveKnuckles = L4[1] - avg(local(5)[1], local(9)[1]);
  // World landmarks use camera axes (y grows downward).
  const indexDown3D = unit(sub(P[8], P[5]))[1];
  const handDown3D = unit(sub(P[9], W))[1];
  const crossIM = local(8)[0] - local(12)[0] + 0.02; // index tip normally sits on the index side (smaller x)

  // Image-space directions (pixel y grows downward).
  const dirUp = (a: number, b: number) => {
    const d = sub(img[b], img[a]);
    const l = Math.hypot(d[0], d[1]) || 1e-6;
    return { up: -d[1] / l, side: Math.abs(d[0]) / l };
  };
  const hu = dirUp(0, 9);
  const iu = dirUp(5, 8);
  const tu = dirUp(2, 4);

  // Palm facing the camera: camera looks along +z in MediaPipe coordinates.
  const palmFacing = hand.keypoints3D ? -palm[2] : 0;

  // Thumb is "out" when its tip is well away from the index knuckle and the thumb is fairly straight.
  const thumbExtended = ramp(dist(4, 5), 0.38, 0.58) * ramp(tipBend[0], 75, 35);

  return {
    curl,
    mcpBend,
    tipBend,
    ext: curl.map((c, f) => (f === 0 ? thumbExtended : ramp(c, 115, 50))),
    // Folded into the palm: bent a lot overall AND at the knuckle (a hooked X finger is not folded).
    fold: curl.map((c, f) => (f === 0 ? 1 - thumbExtended : ramp(c, 120, 185) * ramp(mcpBend[f], 25, 55))),
    bent: curl.map((c) => band(c, 45, 80, 165, 210)),
    thumbOut: thumbExtended,
    thumbAcross,
    thumbDepth,
    thumbAboveIndexTip,
    thumbAboveKnuckles,
    indexDown3D,
    handDown3D,
    d: dist,
    spreadIM: angleDeg(sub(P[8], P[5]), sub(P[12], P[9])),
    spreadMR: angleDeg(sub(P[12], P[9]), sub(P[16], P[13])),
    crossIM,
    thumbIndexAngle: angleDeg(sub(P[4], P[2]), sub(P[8], P[5])),
    handUp: hu.up,
    indexUp: iu.up,
    indexSide: iu.side,
    thumbUp: tu.up,
    palmFacing
  };
}

// ---------------------------------------------------------------------------
// Sign descriptions: [condition 0..1, weight]
// Each finger is checked on its own (not averaged), so one wrong finger pulls the match down hard.

type Rule = [number, number];
type Describe = (f: HandFeatures) => Rule[];

const up = (f: HandFeatures, ...i: number[]): Rule[] => i.map((k) => [f.ext[k], 1.1]);
const down = (f: HandFeatures, ...i: number[]): Rule[] => i.map((k) => [f.fold[k], 0.9]);
/** Curled at all: folded into the palm or bent/hooked (E, O, C fingers). */
const curled = (f: HandFeatures, ...i: number[]): Rule[] => i.map((k) => [Math.max(f.fold[k], f.bent[k]), 0.9]);
const curved = (f: HandFeatures, ...i: number[]): Rule[] => i.map((k) => [f.bent[k], 0.9]);

// Spread only means something when both fingers are actually up.
const together = (f: HandFeatures) => Math.min(ramp(f.spreadIM, 22, 9), f.ext[2]);
const spreadV = (f: HandFeatures) => Math.min(ramp(f.spreadIM, 12, 24), f.ext[2]);
const notCrossed = (f: HandFeatures) => ramp(f.crossIM, 0.05, 0);
const thumbStraight = (f: HandFeatures) => ramp(f.tipBend[0], 75, 35) * ramp(f.d(4, 6), 0.3, 0.55);
const thumbIn = (f: HandFeatures) => 1 - f.thumbOut;
/** Index points down, measured on screen or in 3D (pointing down toward the camera still counts). */
const pointsDown = (f: HandFeatures) => Math.max(ramp(f.indexUp, 0.1, -0.45), ramp(f.indexDown3D, 0.1, 0.5), 0.9 * ramp(f.handDown3D, 0, 0.5));

export const LETTER_SIGNS: Record<string, Describe> = {
  A: (f) => [...down(f, 1, 2, 3, 4), [ramp(f.thumbAcross, 0.15, -0.1), 2.5], [ramp(f.tipBend[0], 80, 30), 0.7], [ramp(f.d(4, 6), 0.7, 0.35), 0.7]],
  B: (f) => [...up(f, 1, 2, 3, 4), [together(f), 1], [ramp(f.d(4, 13), 0.75, 0.4), 2], [ramp(f.handUp, 0.3, 0.7), 0.5]],
  // C: curved fingers with a clear gap to the thumb, thumb on the index side (not tucked).
  C: (f) => [...curved(f, 1, 2, 3, 4), [band(f.d(4, 8), 0.3, 0.45, 0.95, 1.25), 2.5], [ramp(f.thumbAcross, 0.3, 0.05), 2]],
  D: (f) => [...up(f, 1), [f.ext[1], 1], ...curled(f, 2, 3, 4), [ramp(f.d(4, 12), 0.5, 0.2), 2.5], [ramp(f.indexUp, 0.3, 0.7), 0.5]],
  // E: all four fingertips bent down over a thumb tucked across the palm.
  E: (f) => [...curled(f, 1, 2, 3, 4), [band(f.thumbAcross, 0.2, 0.4, 1.0, 1.2), 2], [ramp(-f.thumbAboveIndexTip, -0.05, 0.08), 1.5], [thumbIn(f), 1], [ramp(f.d(4, 12), 0.65, 0.35), 1]],
  F: (f) => [...up(f, 2, 3, 4), [ramp(f.d(4, 8), 0.35, 0.12), 3], [1 - f.ext[1], 1]],
  G: (f) => [...up(f, 1), [f.ext[1], 1], ...down(f, 2, 3, 4), [ramp(f.indexSide, 0.55, 0.85), 2.5], [ramp(f.d(4, 9), 0.3, 0.6), 1]],
  H: (f) => [...up(f, 1, 2), ...down(f, 3, 4), [together(f), 1], [ramp(f.indexSide, 0.55, 0.85), 2.5]],
  I: (f) => [...up(f, 4), [f.ext[4], 1.5], ...down(f, 1, 2, 3), [thumbIn(f), 1]],
  // K: index up, middle out (often leaning toward the camera), thumb tip raised between them.
  K: (f) => [...up(f, 1), [f.ext[1], 1], [Math.max(f.ext[2], 0.8 * f.bent[2]), 1.1], ...down(f, 3, 4), [Math.max(ramp(f.d(4, 10), 0.55, 0.25), ramp(f.d(4, 6), 0.5, 0.25)), 2], [ramp(f.thumbAboveKnuckles, -0.05, 0.15), 2.5], [ramp(f.indexUp, 0.1, 0.5), 0.7]],
  L: (f) => [...up(f, 1), [f.ext[1], 1], ...down(f, 2, 3, 4), [f.thumbOut, 2], [band(f.thumbIndexAngle, 30, 50, 120, 145), 1.5], [ramp(f.indexUp, 0.3, 0.7), 1]],
  M: (f) => [...down(f, 1, 2, 3, 4), [band(f.thumbAcross, 0.55, 0.7, 1.1, 1.3), 2.5], [ramp(f.thumbDepth, 0.08, -0.02), 1.5]],
  N: (f) => [...down(f, 1, 2, 3, 4), [band(f.thumbAcross, 0.25, 0.4, 0.62, 0.75), 2.5], [ramp(f.thumbDepth, 0.08, -0.02), 1.5]],
  // O: curved fingers whose tips meet the thumb tip in front of the index.
  O: (f) => [...curled(f, 1, 2, 3, 4), [ramp(f.d(4, 8), 0.35, 0.12), 3], [ramp(f.d(4, 12), 0.55, 0.25), 1.5], [ramp(f.thumbAcross, 0.6, 0.3), 1]],
  P: (f) => [...up(f, 1), [Math.max(f.ext[2], f.bent[2]), 1], ...down(f, 3, 4), [pointsDown(f), 2.5], [ramp(f.d(4, 10), 0.55, 0.25), 1]],
  // Q: a G hand turned to point down — index and thumb both point at the floor.
  Q: (f) => [...up(f, 1), [f.ext[1], 0.6], ...down(f, 2, 3, 4), [pointsDown(f), 3], [ramp(f.d(4, 8), 0.2, 0.45), 0.8], [Math.max(f.thumbOut, ramp(f.thumbUp, 0, -0.5)), 1]],
  R: (f) => [...up(f, 1, 2), ...down(f, 3, 4), [ramp(f.crossIM, 0.0, 0.08), 3], [ramp(f.indexUp, 0.2, 0.6), 0.5]],
  S: (f) => [...down(f, 1, 2, 3, 4), [band(f.thumbAcross, 0.05, 0.2, 0.7, 0.85), 1.5], [ramp(f.thumbDepth, -0.02, 0.1), 2.5], [ramp(f.thumbAboveIndexTip, -0.05, 0.05), 1]],
  T: (f) => [...down(f, 1, 2, 3, 4), [band(f.thumbAcross, -0.1, 0.05, 0.3, 0.42), 2.5], [ramp(f.thumbDepth, 0.08, -0.02), 1.5]],
  U: (f) => [...up(f, 1, 2), ...down(f, 3, 4), [together(f), 2], [notCrossed(f), 1], [ramp(f.indexUp, 0.3, 0.7), 1.5], [ramp(f.thumbAboveKnuckles, 0.15, 0), 1]],
  V: (f) => [...up(f, 1, 2), ...down(f, 3, 4), [spreadV(f), 2.5], [notCrossed(f), 1], [ramp(f.d(4, 10), 0.2, 0.45), 1], [ramp(f.thumbAboveKnuckles, 0.15, 0), 1.5], [ramp(f.indexUp, 0.3, 0.7), 1]],
  W: (f) => [...up(f, 1, 2, 3), [f.fold[4], 2], [thumbIn(f), 1]],
  X: (f) => [[ramp(f.mcpBend[1], 70, 35) * ramp(f.tipBend[1], 60, 120), 3], ...down(f, 2, 3, 4)],
  Y: (f) => [[f.thumbOut, 2], ...up(f, 4), [f.ext[4], 1.4], ...down(f, 1, 2, 3)]
};

export const WORD_SIGNS: Record<(typeof WORDS)[number], Describe> = {
  Hello: (f) => [...up(f, 1, 2, 3, 4), [f.thumbOut, 1], [ramp(f.handUp, 0.55, 0.9), 2], [ramp(f.palmFacing, -0.1, 0.4), 1]],
  "Thank You": (f) => [
    ...up(f, 1, 2, 3, 4),
    [together(f), 1],
    // Tilted forward from the chin, or back of the hand toward the camera.
    [Math.max(band(f.handUp, -0.2, 0.15, 0.6, 0.85), ramp(f.palmFacing, 0, -0.5)), 2.5]
  ],
  "I Love You": (f) => [[f.thumbOut, 2], ...up(f, 1, 4), ...down(f, 2, 3), [f.fold[2], 0.5], [f.fold[3], 0.5]],
  Peace: (f) => [...up(f, 1, 2), ...down(f, 3, 4), [spreadV(f), 2.5], [ramp(f.indexUp, 0.2, 0.6), 1]],
  Good: (f) => [...down(f, 1, 2, 3, 4), [thumbStraight(f), 1.5], [ramp(f.thumbUp, 0.4, 0.85), 3]],
  Bad: (f) => [...down(f, 1, 2, 3, 4), [thumbStraight(f), 1.5], [ramp(f.thumbUp, -0.4, -0.85), 3]],
  Yes: (f) => [...down(f, 1, 2, 3, 4), [thumbIn(f), 1.5], [ramp(f.thumbDepth, -0.02, 0.1), 1.5], [ramp(Math.abs(f.thumbUp), 0.85, 0.5), 1.5]],
  No: (f) => [[ramp(f.d(4, 8), 0.35, 0.15), 2.5], [ramp(f.d(4, 12), 0.4, 0.18), 2.5], ...down(f, 3, 4)],
  OK: (f) => [...up(f, 2, 3, 4), [ramp(f.d(4, 8), 0.35, 0.12), 3], [1 - f.ext[1], 1]],
  "Call Me": (f) => [[f.thumbOut, 2], ...up(f, 4), [f.ext[4], 1.4], ...down(f, 1, 2, 3)]
};

/** MediaPipe's own gesture model agrees with some of our signs; its score can only raise ours. */
const MP_BOOST: Record<string, string> = {
  Open_Palm: "Hello",
  Victory: "Peace",
  ILoveYou: "I Love You",
  Thumb_Up: "Good",
  Thumb_Down: "Bad",
  Closed_Fist: "Yes"
};

/**
 * Weighted geometric mean of the rules. Unlike a plain average, a rule that clearly fails
 * (e.g. a finger that should be down is up) drags the whole score down, so wrong signs
 * can't reach a high % just by matching most of the other rules.
 */
function score(rules: Rule[]) {
  let s = 0;
  let w = 0;
  for (const [m, wt] of rules) {
    const v = Number.isFinite(m) ? clamp01(m) : 0;
    s += wt * Math.log(0.04 + 0.96 * v);
    w += wt;
  }
  return w ? Math.exp(s / w) : 0;
}

/** Scores every sign in the vocabulary for one hand. Sorted best first. */
export function classify(hand: HandResult, vocab: Vocab = "letters"): Classification {
  const f = measure(hand);
  const table: Record<string, Describe> = vocab === "words" ? WORD_SIGNS : LETTER_SIGNS;
  const scores: SignScore[] = Object.entries(table).map(([label, describe]) => ({ label, score: score(describe(f)) }));
  if (vocab === "words" && hand.gesture) {
    const target = MP_BOOST[hand.gesture.name];
    const s = scores.find((x) => x.label === target);
    if (s) s.score = Math.max(s.score, 0.5 * s.score + 0.5 * hand.gesture.score);
  }
  scores.sort((a, b) => b.score - a.score);
  const shape = {
    // I / J hand: pinky up, other fingers down.
    pinkyOnly: Math.min(f.ext[4], Math.max(f.fold[1], f.bent[1]), Math.max(f.fold[2], f.bent[2]), Math.max(f.fold[3], f.bent[3])),
    // Z hand: index pointing, other fingers down.
    indexOnly: Math.min(f.ext[1], Math.max(f.fold[2], f.bent[2]), Math.max(f.fold[3], f.bent[3]), Math.max(f.fold[4], f.bent[4]))
  };
  return { label: scores[0].label, confidence: scores[0].score, scores, shape };
}
