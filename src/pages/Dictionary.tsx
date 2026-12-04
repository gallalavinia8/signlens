import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronDownIcon, SearchIcon, StarIcon } from "lucide-react";
import { Highlight, PageHeader } from "../components/ui";
import { SignMedia } from "../components/HandSign";
import { allSigns, findSign, signCategories, type Sign } from "../data/signs";
import { onRemoteData, readRaw, writeJSON } from "../lib/storage";

const FAV_KEY = "signlens.favorites";
const chips = ["Favorites", ...signCategories];

export function Dictionary() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState<string | null>(params.get("q") ? findSign(params.get("q")!)?.word ?? null : null);
  const [favorites, setFavorites] = useState<string[]>(() => readRaw<string[]>(FAV_KEY, []));

  useEffect(() => writeJSON(FAV_KEY, favorites), [favorites]);
  useEffect(() => onRemoteData(FAV_KEY, () => setFavorites(readRaw<string[]>(FAV_KEY, []))), []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSigns.filter((s) => {
      if (category === "Favorites" && !favorites.includes(s.word)) return false;
      if (category !== "All" && category !== "Favorites" && s.category !== category) return false;
      return !q || s.word.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    });
  }, [query, category, favorites]);

  const toggleFav = (w: string) => setFavorites((f) => (f.includes(w) ? f.filter((x) => x !== w) : [...f, w]));

  function openSign(word: string) {
    setOpen(word);
    setQuery("");
    setCategory("All");
    setParams({ q: word });
    setTimeout(() => document.getElementById(`sign-${word}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }

  return (
    <div>
      <PageHeader title="Sign dictionary" subtitle={`${allSigns.length} signs and phrases. Search for a word or browse by category.`} />

      <div className="relative max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-subtle" />
        <label htmlFor="search" className="sr-only">
          Search for a word
        </label>
        <input
          id="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search signs and phrases…"
          className="h-11 w-full rounded-xl border border-line bg-surface pl-11 pr-4 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
        />
      </div>

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto" role="group" aria-label="Categories">
        {chips.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              category === c ? "bg-accent text-white" : "text-muted hover:bg-accent-soft hover:text-ink"
            }`}
          >
            {c === "Favorites" && <StarIcon className="h-3.5 w-3.5" />}
            {c}
            {c === "Favorites" && favorites.length > 0 && <span className="text-xs opacity-75">({favorites.length})</span>}
          </button>
        ))}
      </div>

      <p className="mt-10 text-sm text-muted">
        {results.length} {results.length === 1 ? "result" : "results"}
      </p>
      {results.length ? (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {results.map((s) => (
            <SignRow key={s.word} sign={s} query={query} open={open === s.word} fav={favorites.includes(s.word)} onToggle={() => setOpen(open === s.word ? null : s.word)} onFav={() => toggleFav(s.word)} onOpenRelated={openSign} />
          ))}
        </ul>
      ) : (
        <div className="mt-3 border-y border-line py-16 text-center">
          <p className="text-sm font-medium text-ink">No signs found</p>
          <p className="mt-1 text-sm text-muted">{category === "Favorites" ? "Tap the star on any sign to save it here." : "Try another word or category."}</p>
        </div>
      )}
    </div>
  );
}

function SignRow({
  sign,
  query,
  open,
  fav,
  onToggle,
  onFav,
  onOpenRelated
}: {
  sign: Sign;
  query: string;
  open: boolean;
  fav: boolean;
  onToggle: () => void;
  onFav: () => void;
  onOpenRelated: (w: string) => void;
}) {
  const related = (sign.related ?? []).map(findSign).filter((x): x is Sign => !!x);
  const spellable = /^[a-z]{2,8}$/i.test(sign.word);
  return (
    <li id={`sign-${sign.word}`}>
      <div className="flex items-center gap-3">
        <button onClick={onToggle} aria-expanded={open} className="grid flex-1 items-center gap-4 py-4 text-left sm:grid-cols-[56px_200px_1fr_auto] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          <SignMedia word={sign.word} hand={sign.hand} compact className="hidden h-14 w-14 sm:flex" />
          <span className="text-base font-medium text-ink">
            <Highlight text={sign.word} query={query} />
            {sign.kind === "phrase" && <span className="ml-2 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium uppercase text-lilac">Phrase</span>}
          </span>
          <span className="text-sm text-muted">
            <Highlight text={sign.description} query={query} />
          </span>
          <span className="flex items-center gap-2 text-xs text-subtle">
            {sign.category}
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
        <button onClick={onFav} aria-pressed={fav} aria-label={fav ? `Remove ${sign.word} from favorites` : `Add ${sign.word} to favorites`} className="rounded-lg p-2 text-muted hover:bg-accent-soft hover:text-ink">
          <StarIcon className={`h-4 w-4 ${fav ? "fill-warning text-warning" : ""}`} />
        </button>
      </div>
      {open && (
        <div className="grid gap-6 pb-6 sm:grid-cols-[220px_1fr]">
          <SignMedia word={sign.word} hand={sign.hand} className="h-52 w-full" />
          <div className="text-sm">
            <h3 className="text-xl font-semibold text-ink">{sign.word}</h3>
            <p className="mt-1 text-xs uppercase tracking-wide text-subtle">
              {sign.category} · {sign.kind === "phrase" ? "Phrase" : "Sign"}
            </p>
            <p className="mt-3 text-base text-ink">{sign.description}</p>
            {sign.hand && (
              <p className="mt-2 text-muted">
                Starts from the{" "}
                <Link to={`/learn/${sign.hand}`} className="font-medium text-ink underline">
                  {sign.hand}-hand
                </Link>{" "}
                shape.
              </p>
            )}
            {related.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium uppercase tracking-wide text-subtle">Related signs</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {related.map((r) => (
                    <button key={r.word} onClick={() => onOpenRelated(r.word)} className="rounded-full bg-accent-soft px-3 py-1 text-sm text-ink hover:bg-accent">
                      {r.word}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-4">
              {sign.hand && (
                <Link to={`/practice?letter=${sign.hand}`} className="font-medium text-ink underline">
                  Practice the {sign.hand} handshape
                </Link>
              )}
              {spellable && (
                <Link to={`/practice?word=${sign.word.toUpperCase()}`} className="font-medium text-ink underline">
                  Practice fingerspelling {sign.word.toUpperCase()}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}
