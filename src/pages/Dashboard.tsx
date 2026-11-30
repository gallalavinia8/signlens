import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRightIcon, BookOpenIcon, CameraIcon, CheckCircle2Icon, FlameIcon, LibraryIcon, ListChecksIcon, SparklesIcon } from "lucide-react";
import { ButtonLink, ProgressBar } from "../components/ui";
import { HandSign } from "../components/HandSign";
import { alphabet } from "../data/alphabet";
import { useProgress } from "../store/progress";
import { useSettings } from "../store/settings";

const quickActions = [
  { to: "/learn", label: "Learn ASL", icon: BookOpenIcon },
  { to: "/practice", label: "Practice with camera", icon: CameraIcon },
  { to: "/dictionary", label: "Open dictionary", icon: LibraryIcon },
  { to: "/quiz", label: "Take a quiz", icon: ListChecksIcon }
];

export function Dashboard() {
  const p = useProgress();
  const { firstName } = useSettings();

  if (!p.ready) {
    return (
      <div className="animate-pulse space-y-6" aria-label="Loading">
        <div className="h-12 w-64 rounded-lg bg-surface" />
        <div className="h-64 rounded-2xl bg-surface" />
      </div>
    );
  }

  const next = alphabet.find((l) => l.letter === p.nextLetter) ?? null;
  const pct = Math.round((p.lettersLearned / p.totalLetters) * 100);

  return (
    <div>
      <h1 className="text-4xl text-ink md:text-5xl">{firstName ? `Hello, ${firstName}` : "Hello there"}</h1>
      <p className="mt-1.5 text-sm text-muted">
        {p.isNew ? "Welcome to SignLens — let's start with your first letter." : p.streak > 1 ? `${p.streak}-day streak. Keep it going!` : "Keep going — you're doing great."}
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="continue" className="rounded-2xl bg-surface p-8 ring-1 ring-line">
          <h2 id="continue" className="text-sm text-muted">
            {p.isNew ? "Start learning" : "Continue learning"}
          </h2>
          {next ? (
            <div className="mt-6 flex flex-wrap items-end justify-between gap-8">
              <div className="flex items-center gap-6">
                <span className="font-display text-9xl font-extrabold italic leading-none text-gradient">{next.letter}</span>
                <HandSign letter={next.letter} className="hidden h-28 w-24 sm:flex" />
                <div>
                  <p className="text-base font-medium text-ink">Next letter</p>
                  <p className="mt-1 max-w-[220px] text-sm text-muted">{next.handPosition[0]}</p>
                </div>
              </div>
              <ButtonLink to={`/learn/${next.letter}`}>{p.isNew ? "Start" : "Continue"}</ButtonLink>
            </div>
          ) : (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-6">
              <p className="flex items-center gap-2 text-lg font-medium text-ink">
                <SparklesIcon className="h-5 w-5 text-lilac" /> You've learned the whole alphabet!
              </p>
              <ButtonLink to="/quiz">Take the full quiz</ButtonLink>
            </div>
          )}
          <div className="mt-10 border-t border-line pt-6">
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-muted">
                {p.lettersLearned} of {p.totalLetters} letters learned
              </span>
              <span className="font-medium text-ink">{pct}%</span>
            </div>
            <ProgressBar value={pct} />
          </div>
        </section>

        <section aria-labelledby="stats" className="space-y-6">
          <h2 id="stats" className="sr-only">
            Stats
          </h2>
          <div className={`rounded-2xl p-5 ring-1 ${p.practicedToday ? "bg-success/10 ring-success/40" : "bg-surface ring-line"}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-ink">Practice today</p>
                <p className="mt-1 text-sm text-muted">{p.practicedToday ? "Done — nice work today." : "Do one Practice or Quiz session."}</p>
              </div>
              {p.practicedToday ? (
                <CheckCircle2Icon className="h-6 w-6 text-success" />
              ) : (
                <ButtonLink to={next ? `/practice?letter=${next.letter}` : "/practice"} className="h-8 px-3">
                  Go
                </ButtonLink>
              )}
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-sm text-ink">
              <FlameIcon className={`h-4 w-4 ${p.streak ? "text-warning" : "text-subtle"}`} />
              {p.streak} day{p.streak === 1 ? "" : "s"} streak
            </p>
          </div>

          <dl className="divide-y divide-line">
            {[
              ["Letters learned", `${p.lettersLearned} / ${p.totalLetters}`],
              ["Average accuracy", p.averageAccuracy === null ? "—" : `${p.averageAccuracy}%`],
              ["Practice sessions", `${p.practiceSessions}`]
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between py-4 first:pt-0">
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="text-xl font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <Link to="/progress" className="inline-flex items-center gap-1 text-sm font-medium text-ink hover:underline">
            View progress <ArrowUpRightIcon className="h-4 w-4" />
          </Link>
        </section>
      </div>

      <section aria-labelledby="quick" className="mt-14">
        <h2 id="quick" className="text-sm font-medium text-ink">
          Quick actions
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-3 rounded-xl bg-surface px-4 py-4 text-sm font-medium text-ink ring-1 ring-line transition-colors duration-150 hover:ring-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Icon className="h-4 w-4 text-muted" strokeWidth={1.75} />
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
