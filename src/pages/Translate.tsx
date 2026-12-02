import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CopyIcon, DeleteIcon, EraserIcon, PauseIcon, PlayIcon, SpaceIcon, SquareIcon, Volume2Icon } from "lucide-react";
import { CameraView } from "../components/CameraView";
import { handLabelFor } from "../lib/handLabel";
import { HandSign } from "../components/HandSign";
import { RecognitionStatus } from "../components/RecognitionStatus";
import { Button, PageHeader, ProgressBar, Segmented } from "../components/ui";
import { useHandSign } from "../hooks/useHandSign";
import { WORDS, WORD_HINTS, type Vocab } from "../lib/signRecognizer";
import { useSettings } from "../store/settings";
import { useScreenInit } from "../useScreenInit.js";

type Mode = "camera" | "manual";
const COOLDOWN_MS = 700;

export function Translate() {
  const screenInit = useScreenInit() as { mode?: Mode };
  const [params] = useSearchParams();
  const { settings } = useSettings();
  const [mode, setMode] = useState<Mode>((params.get("mode") as Mode) ?? screenInit.mode ?? "camera");
  const [vocab, setVocab] = useState<Vocab>(params.get("vocab") === "words" ? "words" : "letters");
  const [running, setRunning] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [text, setText] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState((params.get("text") ?? "").replace(/[^a-zA-Z ]/g, ""));
  const [playing, setPlaying] = useState(false);
  const [playIndex, setPlayIndex] = useState(-1);
  const lastAdd = useRef(0);

  const onLetter = useCallback(
    (sign: string) => {
      const now = performance.now();
      if (now - lastAdd.current < COOLDOWN_MS) return;
      lastAdd.current = now;
      // Letters build words; word signs are added as whole words.
      setText((t) => (vocab === "words" ? `${t}${t && !t.endsWith(" ") ? " " : ""}${sign} ` : t + sign));
      setFlash(sign);
    },
    [vocab]
  );

  const rec = useHandSign(video, { enabled: running && mode === "camera", onLetter, vocab, stableFrames: vocab === "words" ? 6 : 4 });

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 500);
    return () => clearTimeout(t);
  }, [flash]);

  // Leaving the camera tab stops the camera; unmount also stops it via CameraView cleanup.
  useEffect(() => {
    if (mode !== "camera") setRunning(false);
  }, [mode]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  // Text → Sign playback.
  const letters = manual.toUpperCase().split("");
  useEffect(() => {
    if (!playing) return;
    if (playIndex >= letters.length) {
      setPlaying(false);
      setPlayIndex(-1);
      return;
    }
    const t = setTimeout(() => setPlayIndex((i) => i + 1), letters[playIndex] === " " ? 500 : 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, playIndex, manual]);

  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setPlayIndex(0);
    setPlaying(true);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  }

  function speak() {
    if (!text.trim() || !("speechSynthesis" in window)) return;
    const u = new SpeechSynthesisUtterance(text.toLowerCase());
    u.lang = settings.speechLang;
    u.rate = settings.speechRate;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  const current = playIndex >= 0 && playIndex < letters.length ? letters[playIndex] : null;

  return (
    <div>
      <PageHeader title={mode === "camera" ? "Sign → Text" : "Text → Sign"} subtitle={mode === "camera" ? (vocab === "words" ? "Show a word sign. MediaPipe tracks your hand and SignLens shows the match %." : "Fingerspell to the camera and SignLens turns it into text.") : "Type a word to see it fingerspelled."} />
      <Segmented
        label="Input mode"
        value={mode}
        onChange={setMode}
        options={[
          { value: "camera", label: "Camera recognition" },
          { value: "manual", label: "Text to sign" }
        ]}
      />

      {mode === "camera" ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <Segmented
              label="What to recognise"
              value={vocab}
              onChange={setVocab}
              options={[
                { value: "letters", label: "Letters (A–Z)" },
                { value: "words", label: "Words" }
              ]}
            />
            <CameraView active={running} onReady={setVideo} hand={rec.hand} trail={rec.trail} handLabel={handLabelFor(rec)} caption={settings.captions ? text.slice(-24) : undefined}>
              {flash && <span className={`absolute right-6 top-14 rounded-xl bg-accent px-4 py-2 font-bold text-ink shadow-lg ${flash.length > 1 ? "text-2xl" : "text-4xl"}`}>{flash}</span>}
            </CameraView>
            <RecognitionStatus rec={rec} cameraOn={running} />
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => setRunning(true)} disabled={running}>
                <PlayIcon className="h-4 w-4" /> Start
              </Button>
              <Button variant="secondary" onClick={() => setRunning(false)} disabled={!running}>
                <SquareIcon className="h-4 w-4" /> Stop
              </Button>
            </div>
            <p className="text-xs text-subtle">
              {vocab === "words" ? "Tip: hold each sign still for about half a second. Lower your hand between signs to repeat one." : "Tip: to repeat a letter (the double L in HELLO), lower your hand or relax it briefly, then sign it again."}
            </p>
            {vocab === "words" && (
              <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
                <p className="mb-2 text-sm font-medium text-ink">Word signs SignLens knows</p>
                <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
                  {WORDS.map((w) => (
                    <li key={w} className={`rounded-lg px-2 py-1 ${rec.rawLetter === w ? "bg-accent-soft text-ink" : "text-muted"}`}>
                      <span className="font-medium text-ink">{w}</span> — {WORD_HINTS[w]}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <section className="flex flex-col rounded-2xl bg-surface p-6 ring-1 ring-line">
            <p className="text-sm text-muted">Recognized text</p>
            <p aria-live="polite" className="mt-3 min-h-[64px] whitespace-pre-wrap break-words text-5xl font-semibold tracking-wide text-ink">
              {text || <span className="text-2xl font-normal tracking-normal text-subtle">{running ? "Watching…" : "Press start and sign."}</span>}
              {running && <span className="ml-1 inline-block h-10 w-0.5 animate-pulse bg-ink align-middle" />}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5">
              <Button variant="secondary" onClick={() => setText((t) => t + " ")} aria-label="Add space">
                <SpaceIcon className="h-4 w-4" /> Space
              </Button>
              <Button variant="secondary" onClick={() => setText((t) => t.slice(0, -1))} disabled={!text} aria-label="Backspace">
                <DeleteIcon className="h-4 w-4" />
              </Button>
              <Button variant="secondary" onClick={() => setText("")} disabled={!text}>
                <EraserIcon className="h-4 w-4" /> Clear
              </Button>
              <Button variant="secondary" onClick={copy} disabled={!text}>
                <CopyIcon className="h-4 w-4" /> {copied ? "Copied" : "Copy"}
              </Button>
              <Button onClick={speak} disabled={!text.trim()}>
                <Volume2Icon className="h-4 w-4" /> Speak
              </Button>
            </div>

            <div className="mt-auto border-t border-line pt-6">
              <div className="mb-2 mt-6 flex justify-between text-sm">
                <span className="text-muted">Confidence {rec.rawLetter ? `(${rec.rawLetter})` : ""}</span>
                <span className="font-medium tabular-nums text-ink">{running && rec.handDetected ? `${Math.round(rec.confidence * 100)}%` : "—"}</span>
              </div>
              <ProgressBar value={running && rec.handDetected ? rec.confidence * 100 : 0} />
              {running && rec.handDetected && rec.top.length > 1 && (
                <ul className="mt-4 space-y-1 text-sm" aria-label="Closest matches">
                  {rec.top.map((m) => (
                    <li key={m.label} className="flex justify-between text-muted">
                      <span>{m.label}</span>
                      <span className="tabular-nums">{(m.score * 100).toFixed(1)}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      ) : (
        <div className="mt-8 max-w-4xl">
          <label htmlFor="manual" className="mb-1.5 block text-sm font-medium text-ink">
            Type a word or name
          </label>
          <div className="flex gap-3">
            <input
              id="manual"
              value={manual}
              onChange={(e) => {
                setManual(e.target.value.replace(/[^a-zA-Z ]/g, ""));
                setPlaying(false);
                setPlayIndex(-1);
              }}
              placeholder="e.g. Hello"
              className="h-12 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
            />
            <Button onClick={play} disabled={!manual.trim()} className="h-12">
              {playing ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />} {playing ? "Pause" : "Play"}
            </Button>
          </div>

          {current && current !== " " && (
            <div className="mt-8 flex items-center gap-6 rounded-2xl bg-surface p-6 ring-1 ring-line" aria-live="polite">
              <HandSign letter={current} className="h-40 w-36" />
              <span className="font-display text-8xl font-extrabold italic text-gradient">{current}</span>
            </div>
          )}

          <div className="mt-8 flex min-h-[80px] flex-wrap gap-2">
            {manual ? (
              letters.map((c, i) =>
                c === " " ? (
                  <span key={i} className="w-6" />
                ) : (
                  <div
                    key={i}
                    className={`flex w-20 flex-col items-center rounded-xl p-1.5 ring-1 transition-colors duration-150 ${i === playIndex ? "bg-accent ring-accent" : "bg-surface ring-line"}`}
                  >
                    <HandSign letter={c} className="h-20 w-full" />
                    <span className="text-lg font-semibold text-ink">{c}</span>
                  </div>
                )
              )
            ) : (
              <p className="text-sm text-subtle">Hand signs will appear here.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
