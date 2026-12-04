import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { alphabet } from "../data/alphabet";
import { dayKey, onRemoteData, readJSON, writeJSON } from "../lib/storage";

export type Attempt = { letter: string; accuracy: number; date: string };
export type QuizResult = { score: number; total: number; mode: string; date: string };
export type Activity = { type: "practice" | "quiz" | "learn"; date: string };

type ProgressData = {
  learned: string[];
  attempts: Attempt[];
  quizzes: QuizResult[];
  activity: Activity[];
};

const KEY = "signlens.progress";
const empty: ProgressData = { learned: [], attempts: [], quizzes: [], activity: [] };
const MAX_ROWS = 2000;

type Ctx = {
  data: ProgressData;
  ready: boolean;
  isNew: boolean;
  lettersLearned: number;
  totalLetters: number;
  averageAccuracy: number | null;
  practiceSessions: number;
  nextLetter: string | null;
  streak: number;
  practicedToday: boolean;
  accuracyByLetter: { letter: string; accuracy: number | null; attempts: number }[];
  weekly: { day: string; label: string; count: number }[];
  needsPractice: { letter: string; accuracy: number }[];
  isLearned: (letter: string) => boolean;
  setLearned: (letter: string, learned: boolean) => void;
  addAttempt: (letter: string, accuracy: number) => void;
  addSession: (type: Activity["type"]) => void;
  addQuiz: (score: number, total: number, mode: string) => void;
  reset: () => void;
};

const ProgressContext = createContext<Ctx | null>(null);

function computeStreak(days: Set<string>): number {
  const d = new Date();
  // A streak is still alive if the user hasn't practiced yet today but did yesterday.
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<ProgressData>(() => readJSON(KEY, empty));
  const [ready, setReady] = useState(false);

  useEffect(() => setReady(true), []);
  useEffect(() => writeJSON(KEY, data), [data]);
  // Progress synced from another device (or cleared on logout): re-read it.
  useEffect(() => onRemoteData(KEY, () => setData(readJSON(KEY, empty))), []);

  const setLearned = useCallback((letter: string, learned: boolean) => {
    setData((d) => {
      const set = new Set(d.learned);
      if (learned) set.add(letter);
      else set.delete(letter);
      return {
        ...d,
        learned: alphabet.map((a) => a.letter).filter((l) => set.has(l)),
        activity: learned ? [...d.activity, { type: "learn" as const, date: new Date().toISOString() }].slice(-MAX_ROWS) : d.activity
      };
    });
  }, []);

  const addAttempt = useCallback((letter: string, accuracy: number) => {
    setData((d) => ({ ...d, attempts: [...d.attempts, { letter, accuracy: Math.round(accuracy), date: new Date().toISOString() }].slice(-MAX_ROWS) }));
  }, []);

  const addSession = useCallback((type: Activity["type"]) => {
    setData((d) => ({ ...d, activity: [...d.activity, { type, date: new Date().toISOString() }].slice(-MAX_ROWS) }));
  }, []);

  const addQuiz = useCallback((score: number, total: number, mode: string) => {
    const date = new Date().toISOString();
    setData((d) => ({
      ...d,
      quizzes: [...d.quizzes, { score, total, mode, date }].slice(-MAX_ROWS),
      activity: [...d.activity, { type: "quiz" as const, date }].slice(-MAX_ROWS)
    }));
  }, []);

  const reset = useCallback(() => setData(empty), []);

  const value = useMemo<Ctx>(() => {
    const learnedSet = new Set(data.learned);
    const byLetter = alphabet.map(({ letter }) => {
      const rows = data.attempts.filter((a) => a.letter === letter);
      const recent = rows.slice(-5);
      return {
        letter,
        attempts: rows.length,
        accuracy: recent.length ? Math.round(recent.reduce((s, r) => s + r.accuracy, 0) / recent.length) : null
      };
    });
    const avg = data.attempts.length ? Math.round(data.attempts.reduce((s, a) => s + a.accuracy, 0) / data.attempts.length) : null;

    const practiceDays = new Set(
      data.activity.filter((a) => a.type === "practice" || a.type === "quiz").map((a) => dayKey(new Date(a.date)))
    );
    const allDays = new Set(data.activity.map((a) => dayKey(new Date(a.date))));
    data.attempts.forEach((a) => {
      practiceDays.add(dayKey(new Date(a.date)));
      allDays.add(dayKey(new Date(a.date)));
    });

    const weekly = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = dayKey(d);
      const count =
        data.attempts.filter((a) => dayKey(new Date(a.date)) === key).length +
        data.activity.filter((a) => a.type !== "practice" && dayKey(new Date(a.date)) === key).length;
      return { day: key, label: d.toLocaleDateString(undefined, { weekday: "short" }), count };
    });

    return {
      data,
      ready,
      isNew: !data.attempts.length && !data.learned.length && !data.quizzes.length,
      lettersLearned: data.learned.length,
      totalLetters: alphabet.length,
      averageAccuracy: avg,
      practiceSessions: data.activity.filter((a) => a.type === "practice" || a.type === "quiz").length,
      nextLetter: alphabet.find((a) => !learnedSet.has(a.letter))?.letter ?? null,
      streak: computeStreak(allDays),
      practicedToday: practiceDays.has(dayKey()),
      accuracyByLetter: byLetter,
      weekly,
      needsPractice: byLetter
        .filter((b): b is { letter: string; accuracy: number; attempts: number } => b.accuracy !== null && b.accuracy < 90)
        .sort((a, b) => a.accuracy - b.accuracy)
        .slice(0, 5),
      isLearned: (l: string) => learnedSet.has(l),
      setLearned,
      addAttempt,
      addSession,
      addQuiz,
      reset
    };
  }, [data, ready, setLearned, addAttempt, addSession, addQuiz, reset]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}
