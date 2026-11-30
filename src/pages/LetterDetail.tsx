import React, { useEffect } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react";
import { Button, ButtonLink } from "../components/ui";
import { HandSign } from "../components/HandSign";
import { alphabet } from "../data/alphabet";
import { useProgress } from "../store/progress";

export function LetterDetail() {
  const { letter = "A" } = useParams();
  const navigate = useNavigate();
  const { isLearned, setLearned } = useProgress();
  const index = alphabet.findIndex((l) => l.letter === letter.toUpperCase());
  const item = alphabet[index];
  const next = alphabet[(index + 1) % alphabet.length];
  const prev = alphabet[(index - 1 + alphabet.length) % alphabet.length];

  useEffect(() => {
    if (index === -1) return;
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") navigate(`/learn/${next.letter}`);
      if (e.key === "ArrowLeft") navigate(`/learn/${prev.letter}`);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, navigate, next, prev]);

  if (index === -1) return <Navigate to="/learn" replace />;
  const learned = isLearned(item.letter);
  const motion = item.letter === "J" || item.letter === "Z";

  return (
    <div>
      <Link to="/learn" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors duration-150 hover:text-ink">
        <ArrowLeftIcon className="h-4 w-4" /> Back to alphabet
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div className="relative flex aspect-square items-center justify-center rounded-3xl bg-surface p-8 ring-1 ring-line">
          <HandSign letter={item.letter} className="h-full w-full" />
          <span className="absolute left-6 top-4 font-display text-7xl font-extrabold italic text-gradient">{item.letter}</span>
          {motion && <span className="absolute bottom-4 right-5 rounded-full bg-success/15 px-3 py-1 text-xs font-medium text-success">Motion letter — trace the path</span>}
        </div>

        <div>
          <p className="text-sm text-muted">
            Letter {index + 1} of {alphabet.length} · use ← → keys to move
          </p>
          <h1 className="mt-2 text-4xl text-ink md:text-5xl">Letter {item.letter}</h1>

          <h2 className="mt-10 text-sm font-medium text-ink">Hand position</h2>
          <ol className="mt-3 space-y-3">
            {item.handPosition.map((s, i) => (
              <li key={s} className="flex gap-4 text-base text-ink">
                <span className="w-4 shrink-0 text-sm text-subtle">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>

          <h2 className="mt-10 text-sm font-medium text-ink">Example</h2>
          <p className="mt-3 text-base text-ink">
            <span className="font-semibold">{item.letter}</span> — {item.example}
          </p>

          <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-8">
            <ButtonLink to={`/practice?letter=${item.letter}`}>Practice this letter</ButtonLink>
            <Button variant={learned ? "secondary" : "primary"} onClick={() => setLearned(item.letter, !learned)} aria-pressed={learned}>
              {learned ? (
                <>
                  <CheckIcon className="h-4 w-4 text-success" /> Learned
                </>
              ) : (
                "Mark as learned"
              )}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <ButtonLink to={`/learn/${prev.letter}`} variant="secondary">
              <ArrowLeftIcon className="h-4 w-4" /> Previous ({prev.letter})
            </ButtonLink>
            <ButtonLink to={`/learn/${next.letter}`} variant="secondary">
              Next ({next.letter}) <ArrowRightIcon className="h-4 w-4" />
            </ButtonLink>
          </div>
        </div>
      </div>
    </div>
  );
}
