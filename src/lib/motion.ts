export type TipSample = { t: number; x: number; y: number; size: number; shape: number };

// --- J / Z: motion letters --------------------------------------------------
// J = I hand (pinky up) that sweeps down and hooks. Z = index point that draws a Z.
// We keep the fingertip path for a couple of seconds, together with how much each frame
// looked like the starting hand shape, and check the path's shape.
export const J_WINDOW_MS = 1800;
export const Z_WINDOW_MS = 2600;

function pathStats(path: TipSample[]) {
  const size = path.reduce((s, p) => s + p.size, 0) / Math.max(1, path.length) || 1;
  let travel = 0;
  let reversals = 0;
  let dir = 0; // current horizontal direction
  let run = 0; // distance moved against the current direction
  for (let i = 1; i < path.length; i++) {
    const dx = (path[i].x - path[i - 1].x) / size;
    const dy = (path[i].y - path[i - 1].y) / size;
    travel += Math.hypot(dx, dy);
    const sgn = Math.sign(dx);
    if (!sgn) continue;
    if (!dir) dir = sgn;
    else if (sgn !== dir) {
      run += Math.abs(dx);
      // Count a change of direction only after a real stroke back (ignores jitter).
      if (run > 0.2) {
        reversals++;
        dir = sgn;
        run = 0;
      }
    } else run = 0;
  }
  const first = path[0];
  const lastP = path[path.length - 1];
  const xs = path.map((p) => p.x / size);
  const ys = path.map((p) => p.y / size);
  return {
    travel,
    reversals,
    dy: (lastP.y - first.y) / size,
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
    shapeShare: path.filter((p) => p.shape > 0.5).length / path.length
  };
}

export function detectMotion(pinky: TipSample[], index: TipSample[]): "J" | "Z" | null {
  if (pinky.length >= 8) {
    const s = pathStats(pinky);
    // J: the I hand was held for part of the window, then the pinky swept down and curved sideways.
    if (s.shapeShare >= 0.3 && s.travel > 0.45 && s.dy > 0.15 && s.width > 0.1) return "J";
  }
  if (index.length >= 10) {
    const s = pathStats(index);
    // Z: index draws across, back diagonally, and across again.
    if (s.shapeShare >= 0.3 && s.travel > 1.2 && s.reversals >= 2 && s.width > 0.4 && s.height > 0.25) return "Z";
  }
  return null;
}

/** The fingertip path to draw on screen while a J or Z might be in progress (normalised 0..1 points). */
export function activeTrail(pinky: TipSample[], index: TipSample[]): { finger: "pinky" | "index"; points: { x: number; y: number }[] } | null {
  const share = (p: TipSample[]) => (p.length ? p.filter((s) => s.shape > 0.5).length / p.length : 0);
  const sp = share(pinky);
  const si = share(index);
  if (Math.max(sp, si) < 0.3) return null;
  const path = sp >= si ? pinky : index;
  return { finger: sp >= si ? "pinky" : "index", points: path.map(({ x, y }) => ({ x, y })) };
}
