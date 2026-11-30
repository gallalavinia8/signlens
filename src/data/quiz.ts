import { alphabet } from "./alphabet";
import { signs, type Sign } from "./signs";

export type QuizMode = "identify" | "show" | "timed";

export type QuizQuestion =
  | { kind: "letter"; answer: string; options: string[] }
  | { kind: "word"; answer: string; options: string[]; sign: Sign };

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Letters that are easy to confuse make better distractors.
const LOOKALIKES: Record<string, string[]> = {
  A: ["S", "T", "E"], S: ["A", "T", "M"], T: ["A", "S", "N"], M: ["N", "S", "E"], N: ["M", "T", "S"], E: ["A", "S", "O"],
  U: ["V", "R", "H"], V: ["U", "K", "W"], R: ["U", "V", "K"], K: ["V", "P", "R"], P: ["K", "Q", "H"],
  G: ["H", "Q", "L"], H: ["G", "U", "N"], Q: ["G", "P"], C: ["O", "E"], O: ["C", "E"], D: ["L", "X", "Z"],
  I: ["J", "Y"], J: ["I", "Y"], Y: ["I", "L"], L: ["D", "G", "Y"], X: ["D", "Z"], Z: ["D", "X"], W: ["V", "F"],
  F: ["W", "B"], B: ["F", "E"]
};

function letterQuestion(answer: string): QuizQuestion {
  const pool = shuffle(alphabet.map((a) => a.letter).filter((l) => l !== answer));
  const near = shuffle(LOOKALIKES[answer] ?? []).slice(0, 2);
  const distractors = [...near, ...pool.filter((l) => !near.includes(l))].slice(0, 3);
  return { kind: "letter", answer, options: shuffle([answer, ...distractors]) };
}

function wordQuestion(sign: Sign): QuizQuestion {
  const sameCat = shuffle(signs.filter((x) => x.word !== sign.word && x.category === sign.category)).slice(0, 2);
  const others = shuffle(signs.filter((x) => x.word !== sign.word && !sameCat.includes(x))).slice(0, 3 - sameCat.length);
  return { kind: "word", answer: sign.word, sign, options: shuffle([sign.word, ...[...sameCat, ...others].map((x) => x.word)]) };
}

/** Builds a random quiz. "show" mode is letters only (the camera checks the sign). */
export function generateQuiz(count: number, mode: QuizMode, includeVocabulary = true): QuizQuestion[] {
  const letters = shuffle(alphabet.map((a) => a.letter));
  if (mode === "show") return letters.slice(0, Math.min(count, 26)).map(letterQuestion);
  const wordCount = includeVocabulary ? Math.floor(count * 0.3) : 0;
  const words = shuffle(signs).slice(0, wordCount).map(wordQuestion);
  const lettersQ = letters.slice(0, count - wordCount).map(letterQuestion);
  return shuffle([...lettersQ, ...words]);
}
