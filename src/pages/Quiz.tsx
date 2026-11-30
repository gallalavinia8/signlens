import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CameraIcon, CheckCircle2Icon, EyeIcon, TimerIcon, XCircleIcon } from "lucide-react";
import { Button, ButtonLink, PageHeader, ProgressBar } from "../components/ui";
import { HandSign, SignMedia } from "../components/HandSign";
import { CameraView } from "../components/CameraView";
import { handLabelFor } from "../lib/handLabel";
import { RecognitionStatus } from "../components/RecognitionStatus";
import { generateQuiz, type QuizMode, type QuizQuestion } from "../data/quiz";
import { alphabet } from "../data/alphabet";
import { useHandSign } from "../hooks/useHandSign";
import { useProgress } from "../store/progress";

type Answer = { q: QuizQuestion; chosen: string | null; correct: boolean };
const TIMED_SECONDS = 10;
const SHOW_SECONDS = 20;

const modes: { id: QuizMode; label: string; text: string; icon: typeof EyeIcon }[] = [
  { id: "identify", label: "Identify the sign", text: "See a hand sign, pick the letter or word.", icon: EyeIcon },
  { id: "show", label: "Show the sign", text: "We show a letter, you sign it to the camera.", icon: CameraIcon },
  { id: "timed", label: "Timed", text: `Identify the sign — ${TIMED_SECONDS} seconds per question.`, icon: TimerIcon }
];

export function Quiz() {
  const [mode, setMode] = useState<QuizMode>("identify");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const savedRef = useRef(false);
  const { addQuiz } = useProgress();

  const done = questions !== null && index >= questions.length;
  const score = answers.filter((a) => a.correct).length;

  useEffect(() => {
    if (done && !savedRef.current && questions) {
      savedRef.current = true;
      addQuiz(score, questions.length, mode);
    }
  }, [done, questions, score, mode, addQuiz]);

  function start() {
    setQuestions(generateQuiz(count, mode));
    setIndex(0);
    setAnswers([]);
    savedRef.current = false;
  }

  function record(chosen: string | null) {
    if (!questions) return;
    const q = questions[index];
    setAnswers((a) => [...a, { q, chosen, correct: chosen === q.answer }]);
  }

  // ---------- setup ----------
  if (!questions) {
    return (
      <div>
        <PageHeader title="Quiz" subtitle="Test your fingerspelling and vocabulary." />
        <h2 className="text-sm font-medium text-ink">Mode</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Quiz mode">
          {modes.map(({ id, label, text, icon: Icon }) => (
            <button
              key={id}
              role="radio"
              aria-checked={mode === id}
              onClick={() => setMode(id)}
              className={`rounded-2xl p-5 text-left ring-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${mode === id ? "bg-accent-soft ring-2 ring-accent" : "bg-surface ring-line hover:ring-subtle"}`}
            >
              <Icon className="h-5 w-5 text-lilac" />
              <p className="mt-3 font-medium text-ink">{label}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </button>
          ))}
        </div>
        <h2 className="mt-8 text-sm font-medium text-ink">Questions</h2>
        <div className="mt-3 inline-flex rounded-lg bg-accent-soft p-1" role="radiogroup" aria-label="Number of questions">
          {[5, 10, 26].map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={count === n}
              onClick={() => setCount(n)}
              className={`h-8 rounded-md px-5 text-sm font-medium ${count === n ? "bg-accent text-ink" : "text-muted hover:text-ink"}`}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="mt-10">
          <Button onClick={start} className="h-11 px-8">
            Start quiz
          </Button>
        </div>
      </div>
    );
  }

  // ---------- results ----------
  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    const wrong = answers.filter((a) => !a.correct);
    return (
      <div className="mx-auto max-w-3xl py-6">
        <div className="text-center">
          <p className="text-sm text-muted">Quiz complete · {modes.find((m) => m.id === mode)?.label}</p>
          <p className="mt-2 text-6xl font-semibold tracking-tight text-ink">
            {score}/{questions.length}
          </p>
          <p className="mt-3 text-sm text-muted">{pct >= 80 ? "Excellent work — your signs are sharp." : pct >= 50 ? "Good effort. Review the ones below and try again." : "Keep practicing — review the signs below."}</p>
          <div className="mt-8 flex justify-center gap-3">
            <Button onClick={start}>Try again</Button>
            <Button variant="secondary" onClick={() => setQuestions(null)}>
              Change mode
            </Button>
          </div>
        </div>

        {wrong.length > 0 && (
          <section className="mt-12">
            <h2 className="text-sm font-medium text-ink">Review ({wrong.length})</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {wrong.map(({ q, chosen }, i) => (
                <li key={i} className="flex items-center gap-4 py-3">
                  {q.kind === "letter" ? <HandSign letter={q.answer} className="h-16 w-14 rounded-lg bg-surface" /> : <SignMedia word={q.answer} hand={q.sign.hand} compact className="h-16 w-16" />}
                  <div className="flex-1 text-sm">
                    <p className="text-ink">
                      Correct: <span className="font-semibold">{q.answer}</span>
                    </p>
                    <p className="text-muted">{chosen ? `You answered ${chosen}` : "No answer"}</p>
                  </div>
                  <Link to={q.kind === "letter" ? `/learn/${q.answer}` : `/dictionary?q=${encodeURIComponent(q.answer)}`} className="text-sm font-medium text-ink underline">
                    Review
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-8 text-center">
          <ButtonLink to="/progress" variant="ghost">
            See my progress
          </ButtonLink>
        </div>
      </div>
    );
  }

  const q = questions[index];
  const header = (
    <div className="mb-6">
      <div className="mb-2 flex justify-between text-sm text-muted">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>Score {score}</span>
      </div>
      <ProgressBar value={(index / questions.length) * 100} />
    </div>
  );

  return (
    <div>
      <PageHeader title="Quiz" subtitle={mode === "show" ? "Sign the letter shown." : q.kind === "letter" ? "Which letter is this?" : "Which word is this sign?"} action={<Button variant="ghost" onClick={() => setQuestions(null)}>Quit</Button>} />
      {mode === "show" ? (
        <ShowQuestion q={q} header={header} onDone={(chosen) => { record(chosen); setIndex((i) => i + 1); }} />
      ) : (
        <ChoiceQuestion key={index} q={q} header={header} timed={mode === "timed"} isLast={index === questions.length - 1} onAnswer={record} onNext={() => setIndex((i) => i + 1)} />
      )}
    </div>
  );
}

function ChoiceQuestion({ q, header, timed, isLast, onAnswer, onNext }: { q: QuizQuestion; header: React.ReactNode; timed: boolean; isLast: boolean; onAnswer: (c: string | null) => void; onNext: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [left, setLeft] = useState(TIMED_SECONDS);

  useEffect(() => {
    if (!timed || submitted) return;
    if (left <= 0) {
      setSubmitted(true);
      onAnswer(selected);
      return;
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [timed, left, submitted]); // eslint-disable-line react-hooks/exhaustive-deps

  function submit() {
    if (!submitted) {
      if (!selected) return;
      setSubmitted(true);
      onAnswer(selected);
      return;
    }
    onNext();
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-start">
      <div className="relative">
        {q.kind === "letter" ? <HandSign letter={q.answer} className="aspect-square w-full rounded-3xl bg-surface p-8 ring-1 ring-line" /> : <SignMedia word={q.answer} hand={q.sign.hand} className="aspect-square w-full ring-1 ring-line" />}
        {q.kind === "word" && <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted ring-1 ring-line">{q.sign.description.replace(new RegExp(q.answer, "ig"), "____")}</p>}
      </div>
      <div>
        {header}
        {timed && (
          <div className={`mb-4 flex items-center gap-2 text-sm font-medium ${left <= 3 ? "text-danger" : "text-ink"}`}>
            <TimerIcon className="h-4 w-4" /> {submitted ? "—" : `${left}s`}
            <ProgressBar value={(left / TIMED_SECONDS) * 100} className="flex-1" />
          </div>
        )}
        <div role="radiogroup" aria-label="Answer options" className="space-y-2">
          {q.options.map((o) => {
            const isCorrect = submitted && o === q.answer;
            const isWrong = submitted && o === selected && o !== q.answer;
            return (
              <button
                key={o}
                role="radio"
                aria-checked={selected === o}
                disabled={submitted}
                onClick={() => setSelected(o)}
                className={`flex h-14 w-full items-center justify-between rounded-xl px-5 text-left text-base font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isCorrect ? "bg-success/10 text-success ring-1 ring-success" : isWrong ? "bg-danger/10 text-danger ring-1 ring-danger" : selected === o ? "bg-surface text-ink ring-2 ring-accent" : "bg-surface text-ink ring-1 ring-line hover:ring-subtle"
                }`}
              >
                {q.kind === "letter" ? `Letter ${o}` : o}
                {isCorrect && <span className="text-sm">Correct</span>}
                {isWrong && <span className="text-sm">Not quite</span>}
              </button>
            );
          })}
        </div>
        {submitted && !selected && <p className="mt-3 text-sm text-danger">Time's up — the answer was {q.answer}.</p>}
        <div className="mt-8 flex justify-end">
          <Button onClick={submit} disabled={!selected && !submitted}>
            {submitted ? (isLast ? "See results" : "Next question") : "Submit"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ShowQuestion({ q, header, onDone }: { q: QuizQuestion; header: React.ReactNode; onDone: (chosen: string | null) => void }) {
  const [cameraOn, setCameraOn] = useState(true);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [left, setLeft] = useState(SHOW_SECONDS);
  const [outcome, setOutcome] = useState<"correct" | "missed" | null>(null);
  const [showHint, setShowHint] = useState(false);
  const holdStart = useRef<number | null>(null);
  const lastSeen = useRef<string | null>(null);
  const rec = useHandSign(video, { enabled: cameraOn && !outcome });
  const info = alphabet.find((a) => a.letter === q.answer);

  // The camera stays on between questions; only the per-question state resets.
  useEffect(() => {
    setLeft(SHOW_SECONDS);
    setOutcome(null);
    setShowHint(false);
    holdStart.current = null;
    lastSeen.current = null;
  }, [q]);

  useEffect(() => {
    if (outcome) return;
    if (rec.letter) lastSeen.current = rec.letter;
    if (rec.letter === q.answer) {
      holdStart.current ??= performance.now();
      if (performance.now() - holdStart.current > 800) setOutcome("correct");
    } else holdStart.current = null;
  }, [rec, q.answer, outcome]);

  useEffect(() => {
    if (outcome || rec.loading || rec.modelMissing || !video) return;
    if (left <= 0) {
      setOutcome("missed");
      return;
    }
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left, outcome, rec.loading, rec.modelMissing, video]);

  useEffect(() => {
    if (!outcome) return;
    const t = setTimeout(() => onDone(outcome === "correct" ? q.answer : lastSeen.current), 1400);
    return () => clearTimeout(t);
  }, [outcome]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        <CameraView active={cameraOn} onReady={setVideo} hand={rec.hand} handLabel={handLabelFor(rec)} />
        <RecognitionStatus rec={rec} cameraOn={cameraOn} />
        {!cameraOn && <Button onClick={() => setCameraOn(true)}>Start camera</Button>}
      </div>
      <aside className="rounded-2xl bg-surface p-6 ring-1 ring-line">
        {header}
        <p className="text-sm text-muted">Sign this letter</p>
        <p className="mt-1 font-display text-9xl font-extrabold italic leading-none text-gradient">{q.answer}</p>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className={left <= 5 ? "text-danger" : "text-muted"}>
            <TimerIcon className="mr-1 inline h-4 w-4" />
            {left}s left
          </span>
          <span className="text-muted">Seeing: <span className="font-semibold text-ink">{rec.rawLetter ?? "—"}</span></span>
        </div>
        {outcome === "correct" && (
          <p className="mt-6 flex items-center gap-2 font-medium text-success">
            <CheckCircle2Icon className="h-5 w-5" /> Correct!
          </p>
        )}
        {outcome === "missed" && (
          <p className="mt-6 flex items-center gap-2 font-medium text-danger">
            <XCircleIcon className="h-5 w-5" /> Time's up.
          </p>
        )}
        {(showHint || outcome) && (
          <div className="mt-6 flex items-center gap-4">
            <HandSign letter={q.answer} className="h-28 w-24 rounded-xl bg-canvas" />
            <p className="text-sm text-muted">{info?.handPosition.join(" ")}</p>
          </div>
        )}
        <div className="mt-8 flex gap-3">
          {!showHint && !outcome && (
            <Button variant="secondary" onClick={() => setShowHint(true)}>
              Show hint
            </Button>
          )}
          <Button variant="ghost" onClick={() => !outcome && setOutcome("missed")} disabled={!!outcome}>
            Skip
          </Button>
        </div>
      </aside>
    </div>
  );
}
