import React, { useState } from "react";
import { HandIcon } from "lucide-react";

/*
 * Schematic ASL fingerspelling diagrams.
 * Each finger is drawn from its knuckle along a direction; joint bends are drawn with
 * foreshortening, so a curled finger folds back over the palm like a real fist seen from the front.
 * Drop real photos at public/signs/letters/A.png … Z.png and they replace the diagrams automatically.
 */

type Finger = { dir: number; bends: [number, number, number] };
type Pose = { thumb: Finger; index: Finger; middle: Finger; ring: Finger; pinky: Finger; rotate?: number; shift?: [number, number]; motion?: "J" | "Z" };

const UP: [number, number, number] = [0, 0, 0];
const CURL: [number, number, number] = [95, 95, 50];
const HALF: [number, number, number] = [40, 45, 30];
const HOOK: [number, number, number] = [10, 100, 70];
const E_CURL: [number, number, number] = [55, 100, 60];

const T_SIDE: Finger = { dir: -12, bends: [0, 0, 10] }; // thumb up along the side of the fist (A)
const T_TUCK: Finger = { dir: 55, bends: [10, 25, 20] }; // thumb across the palm (B, D, I…)
const T_OUT: Finger = { dir: -80, bends: [0, 0, 0] }; // thumb out to the side (L, Y)
const T_ACROSS: Finger = { dir: 70, bends: [0, 10, 10] }; // thumb across the front of the fingers (S)

const f = (dir: number, bends: [number, number, number]): Finger => ({ dir, bends });
const fist = { index: f(-4, CURL), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL) };

export const POSES: Record<string, Pose> = {
  A: { thumb: T_SIDE, ...fist },
  B: { thumb: T_TUCK, index: f(-2, UP), middle: f(0, UP), ring: f(2, UP), pinky: f(4, UP) },
  C: { thumb: f(-70, [20, 30, 20]), index: f(-4, HALF), middle: f(0, HALF), ring: f(4, HALF), pinky: f(8, HALF), rotate: -15 },
  D: { thumb: f(45, [10, 30, 30]), index: f(-3, UP), middle: f(0, [40, 70, 50]), ring: f(4, CURL), pinky: f(8, CURL) },
  E: { thumb: f(60, [20, 30, 10]), index: f(-3, E_CURL), middle: f(0, E_CURL), ring: f(3, E_CURL), pinky: f(6, E_CURL) },
  F: { thumb: f(20, [10, 30, 20]), index: f(-6, [50, 70, 50]), middle: f(0, UP), ring: f(7, UP), pinky: f(14, UP) },
  G: { thumb: f(-25, [0, 0, 0]), index: f(-4, UP), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL), rotate: -90, shift: [32, -10] },
  H: { thumb: T_TUCK, index: f(-2, UP), middle: f(1, UP), ring: f(4, CURL), pinky: f(8, CURL), rotate: -90, shift: [32, -10] },
  I: { thumb: T_TUCK, index: f(-4, CURL), middle: f(0, CURL), ring: f(4, CURL), pinky: f(6, UP) },
  J: { thumb: T_TUCK, index: f(-4, CURL), middle: f(0, CURL), ring: f(4, CURL), pinky: f(6, UP), rotate: 15, motion: "J" },
  K: { thumb: f(-6, [0, 0, 0]), index: f(-14, UP), middle: f(16, [20, 0, 0]), ring: f(4, CURL), pinky: f(8, CURL) },
  L: { thumb: T_OUT, index: f(-2, UP), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL) },
  M: { thumb: f(30, [0, 20, 10]), index: f(-2, [95, 80, 30]), middle: f(0, [95, 80, 30]), ring: f(2, [95, 80, 30]), pinky: f(8, CURL) },
  N: { thumb: f(25, [0, 20, 10]), index: f(-2, [95, 80, 30]), middle: f(0, [95, 80, 30]), ring: f(4, CURL), pinky: f(8, CURL) },
  O: { thumb: f(-40, [30, 40, 30]), index: f(-4, [50, 55, 40]), middle: f(0, [50, 55, 40]), ring: f(4, [50, 55, 40]), pinky: f(8, [50, 55, 40]) },
  P: { thumb: f(-6, [0, 0, 0]), index: f(-14, UP), middle: f(16, [20, 0, 0]), ring: f(4, CURL), pinky: f(8, CURL), rotate: 150, shift: [-6, -45] },
  Q: { thumb: f(-25, [0, 0, 0]), index: f(-4, UP), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL), rotate: 165, shift: [0, -45] },
  R: { thumb: T_TUCK, index: f(6, UP), middle: f(-7, UP), ring: f(4, CURL), pinky: f(8, CURL) },
  S: { thumb: T_ACROSS, ...fist },
  T: { thumb: f(8, [0, 10, 0]), index: f(-4, [100, 70, 30]), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL) },
  U: { thumb: T_TUCK, index: f(-2, UP), middle: f(1, UP), ring: f(4, CURL), pinky: f(8, CURL) },
  V: { thumb: T_TUCK, index: f(-16, UP), middle: f(12, UP), ring: f(4, CURL), pinky: f(8, CURL) },
  W: { thumb: T_TUCK, index: f(-18, UP), middle: f(0, UP), ring: f(18, UP), pinky: f(8, CURL) },
  X: { thumb: T_TUCK, index: f(-4, HOOK), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL) },
  Y: { thumb: T_OUT, index: f(-4, CURL), middle: f(0, CURL), ring: f(4, CURL), pinky: f(25, UP) },
  Z: { thumb: T_TUCK, index: f(-3, UP), middle: f(0, CURL), ring: f(4, CURL), pinky: f(8, CURL), motion: "Z" }
};

const BASES = {
  thumb: { x: 74, y: 188, len: [26, 22, 20] },
  index: { x: 74, y: 122, len: [34, 22, 18] },
  middle: { x: 97, y: 116, len: [38, 25, 19] },
  ring: { x: 119, y: 120, len: [34, 23, 18] },
  pinky: { x: 139, y: 132, len: [27, 18, 15] }
} as const;

type Seg = { x1: number; y1: number; x2: number; y2: number; back: boolean };

function fingerSegs(base: { x: number; y: number; len: readonly number[] }, finger: Finger): Seg[] {
  const rad = (finger.dir * Math.PI) / 180;
  const ux = Math.sin(rad);
  const uy = -Math.cos(rad);
  let s = 0;
  let cum = 0;
  const segs: Seg[] = [];
  for (let i = 0; i < 3; i++) {
    cum += finger.bends[i];
    const step = base.len[i] * Math.cos((cum * Math.PI) / 180);
    const x1 = base.x + ux * s;
    const y1 = base.y + uy * s;
    s += step;
    segs.push({ x1, y1, x2: base.x + ux * s, y2: base.y + uy * s, back: cum > 90 });
  }
  return segs;
}

export function HandDiagram({ letter, className = "" }: { letter: string; className?: string }) {
  const pose = POSES[letter.toUpperCase()];
  if (!pose) return null;
  const fingers = (["thumb", "index", "middle", "ring", "pinky"] as const).map((k) => ({ key: k, segs: fingerSegs(BASES[k], pose[k]) }));
  const width = { thumb: 17, index: 15, middle: 15.5, ring: 15, pinky: 13 } as const;

  return (
    <svg viewBox="0 0 200 240" role="img" aria-label={`ASL hand shape for the letter ${letter}`} className={className}>
      <g transform={`translate(${pose.shift?.[0] ?? 0} ${pose.shift?.[1] ?? 0}) rotate(${pose.rotate ?? 0} 100 150)`}>
        {/* wrist + palm */}
        <path d="M78 232 L74 196 Q66 160 72 124 L142 128 Q150 165 138 200 L132 232 Z" fill="rgb(var(--c-accent-soft))" stroke="rgb(var(--c-lilac))" strokeWidth="2.5" strokeLinejoin="round" />
        {fingers.map(({ key, segs }) => (
          <g key={key}>
            {segs.map((s, i) => (
              <line key={`o${i}`} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="rgb(var(--c-lilac))" strokeWidth={width[key] + 4} strokeLinecap="round" />
            ))}
            {segs.map((s, i) => (
              <line
                key={`f${i}`}
                x1={s.x1}
                y1={s.y1}
                x2={s.x2}
                y2={s.y2}
                stroke={s.back ? "rgb(var(--c-deep))" : "rgb(var(--c-accent-soft))"}
                strokeWidth={width[key]}
                strokeLinecap="round"
              />
            ))}
          </g>
        ))}
        {pose.motion === "J" && (
          <path d="M150 70 Q150 120 130 130 Q110 136 104 118" fill="none" stroke="rgb(var(--c-success))" strokeWidth="3" strokeDasharray="5 5" markerEnd="url(#arrow)" />
        )}
        {pose.motion === "Z" && (
          <path d="M70 30 L130 30 L72 70 L132 70" fill="none" stroke="rgb(var(--c-success))" strokeWidth="3" strokeDasharray="5 5" markerEnd="url(#arrow)" />
        )}
      </g>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="rgb(var(--c-success))" />
        </marker>
      </defs>
    </svg>
  );
}

const failed = new Set<string>();

/** Real photo if public/signs/letters/<L>.png exists, otherwise the drawn diagram. */
export function HandSign({ letter, className = "", label = false }: { letter: string; className?: string; label?: boolean }) {
  const L = letter.toUpperCase();
  const src = `/signs/letters/${L}.png`;
  const [useImg, setUseImg] = useState(!failed.has(src));
  return (
    <figure className={`relative flex items-center justify-center overflow-hidden ${className}`}>
      {useImg ? (
        <img
          src={src}
          alt={`ASL sign for the letter ${L}`}
          className="h-full w-full object-contain"
          onError={() => {
            failed.add(src);
            setUseImg(false);
          }}
        />
      ) : (
        <HandDiagram letter={L} className="h-full w-full" />
      )}
      {label && <figcaption className="absolute bottom-1 right-2 text-xs font-semibold text-muted">{L}</figcaption>}
    </figure>
  );
}

export function slugify(word: string) {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Visual demo for a word/phrase. Uses public/signs/words/<slug>.gif when present,
 * otherwise shows the sign's base handshape diagram with its motion description.
 */
export function SignMedia({ word, hand, className = "", compact = false }: { word: string; hand?: string; className?: string; compact?: boolean }) {
  const src = `/signs/words/${slugify(word)}.gif`;
  const [useImg, setUseImg] = useState(!failed.has(src));
  if (useImg) {
    return (
      <img
        src={src}
        alt={`ASL sign for ${word}`}
        className={`rounded-xl bg-canvas object-contain ${className}`}
        onError={() => {
          failed.add(src);
          setUseImg(false);
        }}
      />
    );
  }
  return (
    <div className={`relative flex items-center justify-center rounded-xl bg-canvas ${className}`} aria-label={`Hand shape for ${word}`}>
      {hand && POSES[hand] ? <HandDiagram letter={hand} className="h-full w-full p-1" /> : <HandIcon className="h-1/2 w-1/2 text-lilac" strokeWidth={1.25} />}
      {!compact && hand && <span className="absolute bottom-1.5 left-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-medium text-white">{hand}-hand</span>}
    </div>
  );
}
