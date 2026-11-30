import type { HandSignState } from "../hooks/useHandSign";

export type HandLabel = { text: string; tone?: "match" | "default" | "warn" } | null;

/** Format a 0–1 confidence as "98.2%". */
export const pct = (c: number) => `${(c * 100).toFixed(1)}%`;

/**
 * Text for the box drawn around the hand in the camera feed, e.g. "A: 98.2%".
 * Pass `target` (Practice) to turn the box green when the right letter is shown.
 */
export function handLabelFor(rec: HandSignState, target?: string): HandLabel {
  if (!rec.handDetected || rec.loading || rec.error) return null;
  if (rec.modelMissing) return { text: "Hand found · no trained model", tone: "warn" };
  if (!rec.rawLetter) return null;
  const tone = target ? (rec.rawLetter === target ? "match" : "default") : rec.lowConfidence ? "warn" : "default";
  return { text: `${rec.rawLetter}: ${pct(rec.confidence)}`, tone };
}
