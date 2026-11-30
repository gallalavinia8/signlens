import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FlameIcon, RotateCcwIcon, TrendingUpIcon } from "lucide-react";
import { Button, ButtonLink, ConfirmDialog, PageHeader, ProgressBar } from "../components/ui";
import { useProgress } from "../store/progress";

export function Progress() {
  const p = useProgress();
  const [confirm, setConfirm] = useState(false);
  const pct = Math.round((p.lettersLearned / p.totalLetters) * 100);
  const maxWeek = Math.max(1, ...p.weekly.map((w) => w.count));
  const recent = [...p.data.attempts].reverse().slice(0, 8);
  const recentQuizzes = [...p.data.quizzes].reverse().slice(0, 5);

  if (p.isNew) {
    return (
      <div>
        <PageHeader title="My progress" subtitle="Track your learning journey and see your improvement." />
        <div className="rounded-2xl bg-surface px-6 py-16 text-center ring-1 ring-line">
          <TrendingUpIcon className="mx-auto h-10 w-10 text-lilac" strokeWidth={1.5} />
          <p className="mt-4 text-lg font-medium text-ink">No progress yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">Learn a letter, practice with your camera, or take a quiz — your results will show up here.</p>
          <div className="mt-6 flex justify-center gap-3">
            <ButtonLink to="/learn">Start learning</ButtonLink>
            <ButtonLink to="/practice" variant="secondary">
              Practice
            </ButtonLink>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="My progress"
        subtitle="Track your learning journey and see your improvement."
        action={
          <Button variant="ghost" onClick={() => setConfirm(true)}>
            <RotateCcwIcon className="h-4 w-4" /> Reset progress
          </Button>
        }
      />

      <section aria-label="Summary" className="flex flex-wrap items-end gap-x-16 gap-y-6 border-b border-line pb-10">
        <div>
          <p className="text-sm text-muted">Alphabet complete</p>
          <p className="mt-1 text-6xl font-semibold tracking-tight text-ink">{pct}%</p>
        </div>
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          {[
            ["Letters learned", `${p.lettersLearned} / ${p.totalLetters}`],
            ["Avg. accuracy", p.averageAccuracy === null ? "—" : `${p.averageAccuracy}%`],
            ["Sessions", `${p.practiceSessions}`],
            ["Quizzes", `${p.data.quizzes.length}`]
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="mt-1 text-xl font-semibold text-ink">{v}</dd>
            </div>
          ))}
          <div>
            <dt className="text-sm text-muted">Streak</dt>
            <dd className="mt-1 flex items-center gap-1 text-xl font-semibold text-ink">
              <FlameIcon className={`h-5 w-5 ${p.streak ? "text-warning" : "text-subtle"}`} /> {p.streak} day{p.streak === 1 ? "" : "s"}
            </dd>
          </div>
        </dl>
      </section>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="acc">
          <h2 id="acc" className="text-sm font-medium text-ink">
            Accuracy by letter
          </h2>
          <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {p.accuracyByLetter.map((a) => (
              <li key={a.letter} className="grid grid-cols-[24px_1fr_88px] items-center gap-3">
                <Link to={`/practice?letter=${a.letter}`} className="text-sm font-medium text-ink hover:underline">
                  {a.letter}
                </Link>
                {a.accuracy === null ? <span className="h-1.5 rounded-full bg-accent-soft" /> : <ProgressBar value={a.accuracy} tone={a.accuracy >= 90 ? "success" : "accent"} />}
                <span className="text-right text-xs tabular-nums text-muted">{a.accuracy === null ? "Not practiced" : `${a.accuracy}%`}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-10">
          <section aria-labelledby="week">
            <h2 id="week" className="text-sm font-medium text-ink">
              This week
            </h2>
            <div className="mt-4 flex h-36 items-end gap-2" role="img" aria-label={`Activity over the last 7 days: ${p.weekly.map((w) => `${w.label} ${w.count}`).join(", ")}`}>
              {p.weekly.map((w, i) => (
                <div key={w.day} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[11px] tabular-nums text-muted">{w.count || ""}</span>
                  <div className={`w-full rounded-t-md ${i === 6 ? "bg-lilac" : "bg-accent"}`} style={{ height: `${Math.max(4, (w.count / maxWeek) * 96)}px`, opacity: w.count ? 1 : 0.25 }} />
                  <span className={`text-xs ${i === 6 ? "font-semibold text-ink" : "text-subtle"}`}>{w.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="needs">
            <h2 id="needs" className="text-sm font-medium text-ink">
              Needs practice
            </h2>
            {p.needsPractice.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {p.needsPractice.map((n) => (
                  <li key={n.letter}>
                    <Link to={`/practice?letter=${n.letter}`} className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm ring-1 ring-line hover:ring-subtle">
                      <span className="font-semibold text-ink">{n.letter}</span>
                      <span className="tabular-nums text-danger">{n.accuracy}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Nothing below 90% — great work.</p>
            )}
          </section>

          <section aria-labelledby="recent">
            <h2 id="recent" className="text-sm font-medium text-ink">
              Recent activity
            </h2>
            {recent.length || recentQuizzes.length ? (
              <ul className="mt-4 divide-y divide-line border-y border-line">
                {recentQuizzes.map((q) => (
                  <li key={q.date} className="flex items-center justify-between py-3 text-sm">
                    <span className="text-ink">
                      Quiz ({q.mode}) · <span className="tabular-nums">{q.score}/{q.total}</span>
                    </span>
                    <span className="text-muted">{new Date(q.date).toLocaleDateString()}</span>
                  </li>
                ))}
                {recent.map((r, i) => (
                  <li key={r.date + i} className="flex items-center justify-between py-3 text-sm">
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft font-semibold text-ink">{r.letter}</span>
                      <span className="tabular-nums text-ink">{r.accuracy}%</span>
                    </span>
                    <span className="text-muted">{new Date(r.date).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">No practice attempts yet.</p>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        danger
        title="Reset all progress?"
        body="This deletes learned letters, practice attempts and quiz scores on this device. It can't be undone."
        confirmLabel="Reset"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          p.reset();
          setConfirm(false);
        }}
      />
    </div>
  );
}
