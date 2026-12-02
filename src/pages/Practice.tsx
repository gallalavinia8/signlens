import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2Icon, ChevronDownIcon, XCircleIcon } from "lucide-react";
import { CameraView } from "../components/CameraView";
import { HandSign } from "../components/HandSign";
import { RecognitionStatus } from "../components/RecognitionStatus";
import { Button, PageHeader, ProgressBar } from "../components/ui";
import { alphabet } from "../data/alphabet";
import { useHandSign } from "../hooks/useHandSign";
import { handLabelFor, pct } from "../lib/handLabel";
import { WORDS, WORD_HINTS } from "../lib/signRecognizer";
import { useProgress } from "../store/progress";

const HOLD_MS = 600;
/** J and Z are already a full motion, so they count as soon as the motion is recognised. */
const MOTION_HOLD_MS = 150;
type Result = { letter: string; accuracy: number } | null;

export function Practice() {
  const [params, setParams] = useSearchParams();
  const word = (params.get("word") ?? "").toUpperCase().replace(/[^A-Z]/g, "");
  const [wordPos, setWordPos] = useState(0);
  // Word signs (Hello, I Love You, …) use ?sign=…; letters use ?letter=….
  const signParam = params.get("sign");
  const wordSign = !word && signParam && (WORDS as readonly string[]).includes(signParam) ? (signParam as (typeof WORDS)[number]) : null;
  const target = word ? word[Math.min(wordPos, word.length - 1)] : wordSign ?? (params.get("letter") ?? "A").toUpperCase();
  const letterInfo = alphabet.find((l) => l.letter === target) ?? alphabet[0];
  const info = wordSign ? { handPosition: [WORD_HINTS[wordSign]] } : letterInfo;

  const [cameraOn, setCameraOn] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [hold, setHold] = useState(0);
  const { addAttempt, addSession } = useProgress();
  const rec = useHandSign(video, { enabled: cameraOn && !result, vocab: wordSign ? "words" : "letters", stableFrames: wordSign ? 6 : 4 });

  const holdRef = useRef<{ start: number | null; confs: number[]; best: number; sessionLogged: boolean }>({ start: null, confs: [], best: 0, sessionLogged: false });

  // Reset when the target changes.
  useEffect(() => {
    setResult(null);
    setHold(0);
    holdRef.current.start = null;
    holdRef.current.confs = [];
    holdRef.current.best = 0;
  }, [target, word]);

  useEffect(() => setWordPos(0), [word]);

  function save(letter: string, accuracy: number) {
    addAttempt(letter, accuracy);
    if (!holdRef.current.sessionLogged) {
      addSession("practice");
      holdRef.current.sessionLogged = true;
    }
  }

  // Success = the target letter is recognised and held steady for ~1 second.
  useEffect(() => {
    if (result || !cameraOn) return;
    const h = holdRef.current;
    if (rec.rawLetter === target) h.best = Math.max(h.best, rec.confidence);
    if (rec.letter === target) {
      const now = performance.now();
      if (h.start === null) {
        h.start = now;
        h.confs = [];
      }
      h.confs.push(rec.confidence);
      const elapsed = now - h.start;
      const need = target === "J" || target === "Z" ? MOTION_HOLD_MS : HOLD_MS;
      setHold(Math.min(1, elapsed / need));
      if (elapsed >= need) {
        const accuracy = Math.round((h.confs.reduce((s, c) => s + c, 0) / h.confs.length) * 100);
        setResult({ letter: target, accuracy });
        save(target, accuracy);
        h.start = null;
        h.best = 0;
        setHold(0);
      }
    } else if (h.start !== null) {
      h.start = null;
      setHold(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec, target, cameraOn, result]);

  // Word mode: advance automatically after each correct letter.
  useEffect(() => {
    if (!word || !result || wordPos >= word.length - 1) return;
    const t = setTimeout(() => {
      setWordPos((p) => p + 1);
      setResult(null);
    }, 1200);
    return () => clearTimeout(t);
  }, [result, word, wordPos]);

  /** Record an unsuccessful attempt when the learner moves on after really trying. */
  function logMiss() {
    const h = holdRef.current;
    if (!result && cameraOn && h.best > 0) save(target, Math.round(h.best * 100 * 0.6));
  }

  const setTarget = (l: string) => {
    logMiss();
    setParams((WORDS as readonly string[]).includes(l) ? { sign: l } : { letter: l });
  };
  const nextLetter = () => {
    if (wordSign) {
      const i = WORDS.indexOf(wordSign);
      setTarget(WORDS[(i + 1) % WORDS.length]);
      return;
    }
    const i = alphabet.findIndex((l) => l.letter === target);
    setTarget(alphabet[(i + 1) % alphabet.length].letter);
  };
  const retry = () => {
    logMiss();
    setResult(null);
    setHold(0);
    holdRef.current.best = 0;
  };

  const wrong = !result && rec.letter && rec.letter !== target;
  const wordDone = word && result && wordPos >= word.length - 1;

  return (
    <div>
      <PageHeader title="Practice" subtitle={word ? `Fingerspell the word ${word}, one letter at a time.` : "Use your camera to practice ASL signs."} />

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <CameraView active={cameraOn} onReady={setVideo} hand={rec.hand} trail={target === "J" || target === "Z" ? rec.trail : null} handLabel={result ? null : handLabelFor(rec, target)}>
            {hold > 0 && (
              <div className="absolute inset-x-6 bottom-6">
                <ProgressBar value={hold * 100} tone="success" className="h-2" />
                <p className="mt-1 text-center text-xs font-medium text-white">Hold it…</p>
              </div>
            )}
          </CameraView>
          <RecognitionStatus rec={rec} cameraOn={cameraOn} />
          <div className="flex flex-wrap items-end gap-3">
            {!word && (
              <div className="flex-1">
                <label htmlFor="letter" className="mb-1.5 block text-sm font-medium text-ink">
                  Letter or sign
                </label>
                <div className="relative max-w-[200px]">
                  <select
                    id="letter"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="h-10 w-full appearance-none rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    <optgroup label="Letters (A–Z)">
                      {alphabet.map((l) => (
                        <option key={l.letter}>{l.letter}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Word signs">
                      {WORDS.map((w) => (
                        <option key={w}>{w}</option>
                      ))}
                    </optgroup>
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-muted" />
                </div>
              </div>
            )}
            {word && (
              <div className="flex flex-1 gap-1.5" aria-label="Word progress">
                {word.split("").map((c, i) => (
                  <span
                    key={i}
                    className={`flex h-10 w-9 items-center justify-center rounded-lg text-lg font-semibold ring-1 ${
                      i < wordPos || (i === wordPos && result) ? "bg-success/15 text-success ring-success/40" : i === wordPos ? "bg-accent text-ink ring-accent" : "bg-surface text-muted ring-line"
                    }`}
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
            <Button variant={cameraOn ? "secondary" : "primary"} onClick={() => setCameraOn((c) => !c)}>
              {cameraOn ? "Stop camera" : "Start camera"}
            </Button>
          </div>
        </div>

        <aside className="flex flex-col rounded-2xl bg-surface p-6 ring-1 ring-line">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted">{wordSign ? "Target sign" : "Target letter"}</p>
              <p className={`mt-1 font-semibold tracking-tight text-ink ${wordSign ? "text-4xl" : "text-7xl"}`}>{target}</p>
            </div>
            {!wordSign && <HandSign letter={target} className="h-32 w-28 rounded-xl bg-canvas" />}
          </div>
          <p className="mt-2 text-sm text-muted">{info.handPosition.join(" ")}</p>
          {(target === "J" || target === "Z") && (
            <p className="mt-2 rounded-lg bg-accent-soft p-3 text-sm text-ink">
              {target === "J"
                ? "Motion letter: hold the I hand for a moment, then sweep your pinky down and hook it toward you, like writing a J. Takes about 1 second."
                : "Motion letter: point your index finger, then draw a Z in the air: across, diagonally back down, and across again. Takes about 1–2 seconds."}{" "}
              The green line shows the path you're drawing.
            </p>
          )}

          <div className="mt-6 flex-1 border-t border-line pt-6" aria-live="polite">
            <p className="text-sm text-muted">Detected sign</p>
            <AnimatePresence mode="wait">
              {result ? (
                <motion.div key="res" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                  <div className="mt-1 flex items-center justify-between">
                    <span className={`font-semibold text-ink ${result.letter.length > 1 ? "text-2xl" : "text-4xl"}`}>{result.letter}</span>
                    <CheckCircle2Icon className="h-6 w-6 text-success" />
                  </div>
                  <div className="mb-2 mt-6 flex justify-between text-sm">
                    <span className="text-muted">Accuracy</span>
                    <span className="font-medium text-ink">{result.accuracy}%</span>
                  </div>
                  <ProgressBar value={result.accuracy} tone="success" />
                  <p className="mt-4 text-sm text-success">{wordDone ? `You spelled ${word}! 🎉` : "Great — your hand position is correct."}</p>
                </motion.div>
              ) : (
                <motion.div key="live" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {cameraOn && rec.handDetected ? (
                    <>
                      <div className="mt-1 flex items-center justify-between">
                        <span className={`font-semibold ${(rec.rawLetter ?? "").length > 1 ? "text-2xl" : "text-4xl"} ${rec.rawLetter === target ? "text-success" : "text-ink"}`}>{rec.rawLetter ?? "—"}</span>
                        {wrong && <XCircleIcon className="h-6 w-6 text-danger" />}
                      </div>
                      <div className="mb-2 mt-6 flex justify-between text-sm">
                        <span className="text-muted">Confidence</span>
                        <span className="font-medium tabular-nums text-ink">{pct(rec.confidence)}</span>
                      </div>
                      <ProgressBar value={rec.confidence * 100} tone={rec.rawLetter === target ? "success" : "accent"} />
                      {wrong && (
                        <div className="mt-4 rounded-lg bg-danger/10 p-3 text-sm text-ink">
                          <p className="font-medium text-danger">
                            That looks like {rec.letter}, not {target}.
                          </p>
                          <ul className="mt-1 list-disc pl-5 text-muted">
                            {info.handPosition.map((h) => (
                              <li key={h}>{h}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-subtle">{cameraOn ? "Hold the sign steady…" : "Start the camera to begin."}</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={retry} disabled={!cameraOn}>
              Try again
            </Button>
            {word ? (
              <Button onClick={() => (wordDone ? setParams({}) : setWordPos((p) => Math.min(word.length - 1, p + 1)))}>{wordDone ? "Done" : "Skip letter"}</Button>
            ) : (
              <Button onClick={nextLetter}>{wordSign ? "Next sign" : "Next letter"}</Button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
