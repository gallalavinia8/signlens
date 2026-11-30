import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SearchIcon } from "lucide-react";
import { PageHeader, Segmented, Highlight } from "../components/ui";
import { HandSign, SignMedia } from "../components/HandSign";
import { alphabet } from "../data/alphabet";
import { phrases, signs } from "../data/signs";
import { useProgress } from "../store/progress";
import { useScreenInit } from "../useScreenInit.js";

type Tab = "alphabet" | "vocabulary" | "phrases";

export function Learn() {
  const screenInit = useScreenInit() as { tab?: Tab };
  const [tab, setTab] = useState<Tab>(screenInit.tab ?? "alphabet");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  const { isLearned, lettersLearned } = useProgress();

  const source = tab === "vocabulary" ? signs : phrases;
  const categories = useMemo(() => ["All", ...Array.from(new Set(source.map((s) => s.category)))], [source]);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return source.filter((s) => (category === "All" || s.category === category) && (!q || s.word.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)));
  }, [source, query, category]);

  function changeTab(t: Tab) {
    setTab(t);
    setQuery("");
    setCategory("All");
    setOpen(null);
  }

  return (
    <div>
      <PageHeader title="Learn ASL" subtitle="Explore the alphabet and learn the correct hand signs." />
      <Segmented
        label="Learning content"
        value={tab}
        onChange={changeTab}
        options={[
          { value: "alphabet", label: "Alphabet" },
          { value: "vocabulary", label: "Vocabulary" },
          { value: "phrases", label: "Phrases" }
        ]}
      />

      {tab === "alphabet" ? (
        <>
          <ul className="mt-8 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
            {alphabet.map((l) => (
              <li key={l.letter}>
                <Link
                  to={`/learn/${l.letter}`}
                  aria-label={`Letter ${l.letter}${isLearned(l.letter) ? ", learned" : ""}`}
                  className="relative flex aspect-square flex-col items-center justify-center rounded-xl bg-surface p-2 ring-1 ring-line transition-colors duration-150 hover:bg-accent-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <HandSign letter={l.letter} className="h-3/5 w-full" />
                  <span className="mt-1 text-xl font-semibold text-ink">{l.letter}</span>
                  {isLearned(l.letter) && <span aria-hidden className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-success" />}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-center gap-2 text-xs text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> Learned ({lettersLearned}/26) ·{" "}
            <Link to="/quiz" className="font-medium text-ink hover:underline">
              Test yourself with a quiz
            </Link>
          </p>
        </>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="relative w-full max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-subtle" />
              <label htmlFor="learn-search" className="sr-only">
                Search
              </label>
              <input
                id="learn-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === "vocabulary" ? "Search vocabulary…" : "Search phrases…"}
                className="h-10 w-full rounded-lg border border-line bg-surface pl-10 pr-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              Category
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 rounded-lg border border-line bg-surface px-2.5 text-sm text-ink focus:border-accent focus:outline-none">
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <span className="text-sm text-subtle">{list.length} results</span>
          </div>

          {list.length ? (
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {list.map((s) => {
                const isOpen = open === s.word;
                return (
                  <li key={s.word}>
                    <button
                      onClick={() => setOpen(isOpen ? null : s.word)}
                      aria-expanded={isOpen}
                      className="grid w-full items-center gap-4 py-4 text-left sm:grid-cols-[64px_200px_1fr_auto] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <SignMedia word={s.word} hand={s.hand} compact className="hidden h-16 w-16 sm:flex" />
                      <span className="font-medium text-ink">
                        <Highlight text={s.word} query={query} />
                      </span>
                      <span className="text-sm text-muted">{s.description}</span>
                      <span className="text-xs text-subtle">{s.category}</span>
                    </button>
                    {isOpen && (
                      <div className="grid gap-6 pb-6 sm:grid-cols-[200px_1fr]">
                        <SignMedia word={s.word} hand={s.hand} className="h-48 w-full" />
                        <div className="text-sm">
                          <p className="text-ink">{s.description}</p>
                          {s.hand && <p className="mt-2 text-muted">Hand shape: {s.hand}-hand (see the letter {s.hand} in the alphabet).</p>}
                          <div className="mt-4 flex flex-wrap gap-3">
                            <Link to={`/dictionary?q=${encodeURIComponent(s.word)}`} className="font-medium text-ink underline">
                              Open in dictionary
                            </Link>
                            {/^[a-z]{2,8}$/i.test(s.word) && (
                              <Link to={`/practice?word=${s.word.toUpperCase()}`} className="font-medium text-ink underline">
                                Practice fingerspelling {s.word.toUpperCase()}
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-6 border-y border-line py-16 text-center">
              <p className="text-sm font-medium text-ink">Nothing found</p>
              <p className="mt-1 text-sm text-muted">Try another word or category.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
