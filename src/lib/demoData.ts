// Demo progress for presentations: a believable month of learning (study days, rest
// days, letters learned in order, accuracy that improves, a quiz every few days).
// It goes through writeJSON like real progress, so it is saved to Firestore too.
import { alphabet } from "../data/alphabet";
import { REMOTE_DATA_EVENT, readJSON, writeJSON } from "./storage";
import type { Activity, Attempt, QuizResult } from "../store/progress";

const KEY = "signlens.progress";
const MAX_ROWS = 2000;

type ProgressData = { learned: string[]; attempts: Attempt[]; quizzes: QuizResult[]; activity: Activity[] };
const empty: ProgressData = { learned: [], attempts: [], quizzes: [], activity: [] };

/** Same seed -> same data every time, so the demo looks the same on every device. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function generate(from: Date, to: Date): ProgressData {
  const rand = seeded(from.getFullYear() * 100 + from.getMonth() + 1);
  const letters = alphabet.map((a) => a.letter);
  const attempts: Attempt[] = [];
  const quizzes: QuizResult[] = [];
  const activity: Activity[] = [];
  const learned: string[] = [];

  const first = startOfDay(from);
  const last = startOfDay(to);
  const totalDays = Math.max(1, Math.round((last.getTime() - first.getTime()) / 86_400_000));

  for (let day = new Date(first), i = 0; day <= last; day.setDate(day.getDate() + 1), i++) {
    const isLastDay = day.getTime() === last.getTime();
    if (!isLastDay && rand() < 0.2) continue; // rest day (~1 in 5)

    const growth = i / totalDays; // 0 at the start of the month -> 1 at the end
    // Study session somewhere between 4 PM and 9 PM.
    let t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 16 + Math.floor(rand() * 5), Math.floor(rand() * 60)).getTime();
    const next = () => {
      t += (1 + Math.floor(rand() * 4)) * 60_000;
      return new Date(t).toISOString();
    };

    // Learn 1–2 new letters per study day, up to 22 of 26 (leaves some "next letters").
    const newLetters = learned.length < 22 ? (rand() < 0.35 ? 2 : 1) : 0;
    for (let k = 0; k < newLetters && learned.length < letters.length; k++) {
      learned.push(letters[learned.length]);
      activity.push({ type: "learn", date: next() });
    }

    // Practice: 4–10 attempts on letters already learned. Accuracy rises ~55% -> ~88%.
    activity.push({ type: "practice", date: next() });
    const pool = learned.length ? learned : letters.slice(0, 1);
    const tries = 4 + Math.floor(rand() * 7);
    for (let k = 0; k < tries; k++) {
      const letter = pool[Math.floor(rand() * pool.length)];
      const accuracy = clamp(Math.round(55 + 33 * growth + (rand() - 0.5) * 22), 30, 100);
      attempts.push({ letter, accuracy, date: next() });
    }

    // A quiz roughly every third study day.
    if (rand() < 0.35) {
      const total = 10;
      const modes = ["identify", "identify", "timed", "show"];
      const score = clamp(Math.round(total * (0.5 + 0.4 * growth + (rand() - 0.5) * 0.25)), 2, total);
      const date = next();
      quizzes.push({ score, total, mode: modes[Math.floor(rand() * modes.length)], date });
      activity.push({ type: "quiz", date });
    }
  }
  return { learned, attempts, quizzes, activity };
}

function demoRange(year: number, monthIndex: number, untilYesterday: boolean) {
  const from = new Date(year, monthIndex, 1);
  const monthEnd = new Date(year, monthIndex + 1, 0);
  const yesterday = startOfDay(new Date());
  yesterday.setDate(yesterday.getDate() - 1);
  const to = untilYesterday && yesterday > monthEnd ? yesterday : monthEnd;
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1); // exclusive
  const inRange = (iso: string) => {
    const d = new Date(iso);
    return d >= from && d < end;
  };
  return { from, to, inRange };
}

const byDate = (a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date);

function save(data: ProgressData) {
  writeJSON(KEY, data); // also uploads to Firestore
  window.dispatchEvent(new CustomEvent(REMOTE_DATA_EVENT, { detail: KEY })); // progress store re-reads
}

/**
 * Adds demo progress for one month (monthIndex: 0 = January). Replaces anything already
 * dated in that month, keeps everything else. With `untilYesterday`, it continues past
 * the month up to yesterday so the streak is still alive today.
 */
export function addDemoMonth(year: number, monthIndex: number, untilYesterday = false) {
  const { from, to, inRange } = demoRange(year, monthIndex, untilYesterday);
  const current = readJSON<ProgressData>(KEY, empty);
  const demo = generate(from, to);
  const learnedSet = new Set([...current.learned, ...demo.learned]);

  save({
    learned: alphabet.map((a) => a.letter).filter((l) => learnedSet.has(l)),
    attempts: [...current.attempts.filter((a) => !inRange(a.date)), ...demo.attempts].sort(byDate).slice(-MAX_ROWS),
    quizzes: [...current.quizzes.filter((q) => !inRange(q.date)), ...demo.quizzes].sort(byDate).slice(-MAX_ROWS),
    activity: [...current.activity.filter((a) => !inRange(a.date)), ...demo.activity].sort(byDate).slice(-MAX_ROWS)
  });
  return { days: new Set(demo.activity.map((a) => new Date(a.date).toDateString())).size, attempts: demo.attempts.length, quizzes: demo.quizzes.length };
}

/** Removes the attempts, quizzes and activity that addDemoMonth covered. Letters learned are kept. */
export function removeDemoMonth(year: number, monthIndex: number, untilYesterday = false) {
  const { inRange } = demoRange(year, monthIndex, untilYesterday);
  const current = readJSON<ProgressData>(KEY, empty);
  save({
    ...current,
    attempts: current.attempts.filter((a) => !inRange(a.date)),
    quizzes: current.quizzes.filter((q) => !inRange(q.date)),
    activity: current.activity.filter((a) => !inRange(a.date))
  });
}
