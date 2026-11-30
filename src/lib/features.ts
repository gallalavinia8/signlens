import type { HandResult, Point } from "./handModel";

// 21 keypoints × (x, y, z) = 63 position features + 10 finger-joint angle features.
export const FEATURE_SIZE = 73;

const FINGERS = [
  [1, 2, 3, 4], // thumb
  [5, 6, 7, 8], // index
  [9, 10, 11, 12], // middle
  [13, 14, 15, 16], // ring
  [17, 18, 19, 20] // pinky
];

function sub(a: number[], b: number[]) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function norm(v: number[]) {
  return Math.hypot(v[0], v[1], v[2]) || 1e-6;
}
function angle(a: number[], b: number[], c: number[]) {
  const u = sub(a, b);
  const v = sub(c, b);
  const cos = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (norm(u) * norm(v));
  return Math.acos(Math.max(-1, Math.min(1, cos))) / Math.PI; // 0..1
}

/**
 * Converts one detected hand into a fixed-length feature vector:
 * - wrist moved to the origin
 * - scaled by hand size (wrist → middle-finger knuckle)
 * - left hands mirrored so left- and right-handed signers share one model
 */
export function toFeatures(hand: HandResult): number[] {
  const src: Point[] = hand.keypoints3D ?? hand.keypoints;
  const use3D = !!hand.keypoints3D;
  const mirror = hand.handedness === "Left" ? -1 : 1;
  let pts = src.map((p) => [p.x * mirror, p.y, use3D ? p.z ?? 0 : 0]);

  const wrist = pts[0];
  pts = pts.map((p) => sub(p, wrist));
  const size = norm(pts[9]);
  pts = pts.map((p) => [p[0] / size, p[1] / size, p[2] / size]);

  const angles: number[] = [];
  for (const [a, b, c, d] of FINGERS) {
    // Bend at the middle joint and at the last joint of each finger.
    angles.push(angle(pts[a], pts[b], pts[c]), angle(pts[b], pts[c], pts[d]));
  }
  return [...pts.flat(), ...angles];
}

/** Fingertip position in normalised video space (0..1), used for J / Z motion tracking. */
export function tipPosition(hand: HandResult, tip: 8 | 20, videoW: number, videoH: number) {
  const p = hand.keypoints[tip];
  const wrist = hand.keypoints[0];
  const knuckle = hand.keypoints[9];
  const size = Math.hypot(knuckle.x - wrist.x, knuckle.y - wrist.y) || 1;
  return { x: p.x / videoW, y: p.y / videoH, size: size / Math.max(videoW, videoH) };
}
