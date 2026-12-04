import React, { useEffect, useRef, useState } from "react";
import { CopyIcon, Maximize2Icon, MicIcon, MicOffIcon, SendIcon, Trash2Icon, Volume2Icon, XIcon } from "lucide-react";
import { Button, Notice, PageHeader } from "../components/ui";
import { useSettings } from "../store/settings";

type SRAlternative = { transcript: string };
type SRResult = ArrayLike<SRAlternative> & { isFinal: boolean };
type RecognitionResultEvent = { resultIndex: number; results: ArrayLike<SRResult> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onaudiostart: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;
type Message = { id: number; from: "them" | "me"; text: string; at: number };

export const languages = [
  { value: "en-US", label: "English (US)" },
  { value: "en-PH", label: "English (Philippines)" },
  { value: "fil-PH", label: "Filipino" },
  { value: "es-ES", label: "Spanish" }
];

const quickPhrases = ["Hello", "Thank you", "I'm Deaf", "Please write it down", "Please speak slowly", "Can you repeat that?"];
const HISTORY_KEY = "signlens.talkHistory";

function getCtor(): RecognitionCtor | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Phones/tablets: the mic can only be used by one thing at a time and "continuous" recognition is unreliable. */
const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

/** Best voice for a language: exact match, then same base language (fil-PH -> fil), else none. */
function pickVoice(voices: SpeechSynthesisVoice[], lang: string, preferred: string) {
  const chosen = voices.find((v) => v.name === preferred);
  if (chosen) return chosen;
  const norm = (l: string) => l.toLowerCase().replace("_", "-");
  const want = norm(lang);
  return (
    voices.find((v) => norm(v.lang) === want) ??
    voices.find((v) => norm(v.lang).split("-")[0] === want.split("-")[0]) ??
    null
  );
}

/** Chrome cuts off utterances longer than ~15s, so speak long text sentence by sentence. */
function chunkText(text: string, max = 180): string[] {
  const parts = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > max && cur) {
      out.push(cur.trim());
      cur = "";
    }
    cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function micError(code: string) {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Allow the microphone in your browser's site settings, or type below instead.";
    case "audio-capture":
      return "No microphone was found. Connect one, or type below instead.";
    case "network":
      return "Speech recognition needs an internet connection in this browser.";
    case "no-speech":
      return "No speech was heard. Tap the mic and try again.";
    default:
      return "Speech recognition stopped unexpectedly. Try again, or type below.";
  }
}

export function Communicate() {
  const { settings, update } = useSettings();
  const lang = settings.speechLang;
  const supported = !!getCtor();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [speechError, setSpeechError] = useState(supported ? "" : "Speech recognition isn't supported in this browser. Try Chrome or Edge, or type what the person said below.");
  const [typedThem, setTypedThem] = useState("");
  const [message, setMessage] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState("");
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [large, setLarge] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [history, setHistory] = useState<Message[]>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(HISTORY_KEY) ?? "[]");
    } catch {
      return [];
    }
  });
  const recRef = useRef<Recognition | null>(null);
  /** True while the user wants captions on. Chrome ends recognition after silence, so we restart it. */
  const wantRef = useRef(false);
  const audioRef = useRef<{ stream: MediaStream; ctx: AudioContext; raf: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  /** Keeps utterances referenced so Chrome doesn't garbage-collect them mid-speech (then onend never fires). */
  const utterRef = useRef<SpeechSynthesisUtterance[]>([]);
  const speakTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    try {
      sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-100)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [history]);

  // Voices load asynchronously, and on some mobile browsers "voiceschanged" never fires — poll briefly too.
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => {
      const v = window.speechSynthesis.getVoices();
      if (v.length) setVoices(v);
      return v.length;
    };
    load();
    let tries = 0;
    const poll = setInterval(() => {
      if (load() || ++tries > 20) clearInterval(poll);
    }, 250);
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      clearInterval(poll);
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => () => stopListening(), []); // eslint-disable-line react-hooks/exhaustive-deps

  function add(from: Message["from"], text: string) {
    const t = text.trim();
    if (!t) return;
    setHistory((h) => [...h, { id: Date.now() + Math.random(), from, text: t, at: Date.now() }]);
  }

  async function startMeter() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += ((data[i] - 128) / 128) ** 2;
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
        if (audioRef.current) audioRef.current.raf = requestAnimationFrame(loop);
      };
      audioRef.current = { stream, ctx, raf: requestAnimationFrame(loop) };
    } catch {
      /* the level meter is optional; recognition reports its own mic errors */
    }
  }

  function stopMeter() {
    const a = audioRef.current;
    if (!a) return;
    cancelAnimationFrame(a.raf);
    a.stream.getTracks().forEach((t) => t.stop());
    a.ctx.close().catch(() => {});
    audioRef.current = null;
    setLevel(0);
  }

  function stopListening() {
    wantRef.current = false;
    recRef.current?.stop();
    stopMeter();
  }

  function toggleListening() {
    if (listening) {
      stopListening();
      return;
    }
    const Ctor = getCtor();
    if (!Ctor) return;
    setSpeechError("");
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = true;
    // Android Chrome repeats results in continuous mode; one phrase at a time + auto-restart works everywhere.
    rec.continuous = !isMobile;
    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) add("them", r[0].transcript);
        else live += r[0].transcript;
      }
      setInterim(live);
    };
    // Open the level meter only once recognition has the mic, so the two don't fight over it.
    // On phones the meter would take the mic away from recognition, so it's desktop only.
    rec.onaudiostart = () => {
      if (!isMobile && !audioRef.current) startMeter();
    };
    rec.onend = () => {
      setInterim("");
      if (wantRef.current) {
        // Ended by itself (silence / time limit / end of phrase): keep listening.
        // A short pause first: restarting inside onend is ignored by some mobile browsers.
        setTimeout(() => {
          if (!wantRef.current) return;
          try {
            rec.start();
          } catch {
            wantRef.current = false;
            setListening(false);
            stopMeter();
          }
        }, 250);
        return;
      }
      wantRef.current = false;
      setListening(false);
      stopMeter();
    };
    rec.onerror = (e) => {
      // Silence isn't a real error while captions are on; onend will restart.
      if (e.error === "no-speech" && wantRef.current) return;
      if (e.error !== "aborted") setSpeechError(micError(e.error));
      wantRef.current = false;
      setListening(false);
      stopMeter();
    };
    recRef.current = rec;
    try {
      wantRef.current = true;
      rec.start();
      setListening(true);
    } catch {
      wantRef.current = false;
      setSpeechError(micError(""));
    }
  }

  function speak(text: string, log = true) {
    const t = text.trim();
    if (!t || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const v = pickVoice(voices.length ? voices : synth.getVoices(), lang, voice);

    const utterances = chunkText(t).map((part) => {
      const u = new SpeechSynthesisUtterance(part);
      // Only set a language we have a voice for; an unknown one (e.g. Filipino on Windows) is silent.
      if (v) {
        u.voice = v;
        u.lang = v.lang;
      }
      u.rate = settings.speechRate;
      return u;
    });
    const done = () => {
      clearTimeout(speakTimerRef.current);
      utterRef.current = [];
      setSpeaking(null);
    };
    const last = utterances[utterances.length - 1];
    last.onend = done;
    utterances.forEach((u) => (u.onerror = done));
    utterRef.current = utterances;

    // Chrome drops speak() called right after cancel(), so cancel first and speak a moment later.
    const wasBusy = synth.speaking || synth.pending;
    if (wasBusy) synth.cancel();
    setSpeaking(t);
    setTimeout(
      () => {
        synth.resume(); // Chrome can get stuck "paused" after a tab switch
        utterances.forEach((u) => synth.speak(u));
      },
      wasBusy ? 120 : 0
    );
    // Safety net: if the browser never reports the end, don't leave the button stuck on "Speaking…".
    clearTimeout(speakTimerRef.current);
    speakTimerRef.current = setTimeout(done, 3000 + (t.length * 90) / settings.speechRate);
    if (log) add("me", t);
  }

  async function copy(m: Message) {
    try {
      await navigator.clipboard.writeText(m.text);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId(null), 1200);
    } catch {
      /* ignore */
    }
  }

  const selectClass = "h-9 rounded-lg border border-line bg-surface px-2.5 text-sm text-ink focus:border-accent focus:outline-none";
  const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));

  return (
    <div>
      <PageHeader
        title="Talk"
        subtitle="Speech-to-text and text-to-speech for conversations between Deaf and hearing people."
        action={
          <label className="flex items-center gap-2 text-sm text-muted">
            Language
            <select value={lang} onChange={(e) => update({ speechLang: e.target.value })} className={selectClass}>
              {languages.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto" role="group" aria-label="Quick phrases">
        {quickPhrases.map((q) => (
          <button
            key={q}
            onClick={() => speak(q)}
            className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface px-3.5 text-sm text-ink ring-1 ring-line hover:ring-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Volume2Icon className="h-3.5 w-3.5 text-lilac" /> {q}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {/* Conversation */}
        <section aria-labelledby="conv" className="flex min-h-[460px] flex-col rounded-2xl bg-surface ring-1 ring-line">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <h2 id="conv" className="text-sm font-semibold text-ink">
              Conversation
            </h2>
            {history.length > 0 && (
              <button onClick={() => setHistory([])} className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
                <Trash2Icon className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
          <div ref={listRef} aria-live="polite" className={`flex-1 space-y-3 overflow-y-auto p-5 ${settings.captions ? "text-lg" : "text-base"}`} style={{ maxHeight: 520 }}>
            {history.length === 0 && !interim && <p className="text-sm text-subtle">Tap the mic to caption what someone says, or type a message to speak it aloud.</p>}
            {history.map((m) => (
              <div key={m.id} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
                <div className={`group max-w-[85%] rounded-2xl px-4 py-2.5 ${m.from === "me" ? "rounded-br-sm bg-accent text-ink" : "rounded-bl-sm bg-canvas text-ink ring-1 ring-line"}`}>
                  <p className="text-[11px] uppercase tracking-wide opacity-70">
                    {m.from === "me" ? "You (spoken)" : "They said"} · {new Date(m.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                  </p>
                  <p className="leading-relaxed">{m.text}</p>
                  <div className="mt-1.5 flex gap-3 text-xs opacity-80">
                    <button onClick={() => copy(m)} className="inline-flex items-center gap-1 hover:underline">
                      <CopyIcon className="h-3 w-3" /> {copiedId === m.id ? "Copied" : "Copy"}
                    </button>
                    <button onClick={() => speak(m.text, false)} className="inline-flex items-center gap-1 hover:underline">
                      <Volume2Icon className="h-3 w-3" /> Speak this
                    </button>
                    <button onClick={() => setLarge(m.text)} className="inline-flex items-center gap-1 hover:underline">
                      <Maximize2Icon className="h-3 w-3" /> Large
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {interim && (
              <div className="flex justify-start">
                <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-canvas px-4 py-2.5 italic text-muted ring-1 ring-line">{interim}…</p>
              </div>
            )}
          </div>
          {settings.captions && speaking && (
            <p className="mx-5 mb-3 rounded-lg bg-black/60 px-3 py-2 text-center text-sm font-medium text-white" aria-live="polite">
              🔊 {speaking}
            </p>
          )}
        </section>

        <div className="space-y-6">
          {/* Speech → Text */}
          <section aria-labelledby="stt" className="rounded-2xl bg-surface p-6 ring-1 ring-line">
            <h2 id="stt" className="text-base font-semibold text-ink">
              Speech → Text
            </h2>
            <p className="mt-1 text-sm text-muted">Let a hearing person speak — their words appear in the conversation.</p>
            {supported && (
              <div className="my-6 flex items-center gap-5">
                <button
                  onClick={toggleListening}
                  aria-pressed={listening}
                  aria-label={listening ? "Stop listening" : "Start listening"}
                  className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 ${
                    listening ? "bg-danger text-white" : "bg-accent text-white hover:bg-accent-hover"
                  }`}
                >
                  {listening ? <MicOffIcon className="h-6 w-6" /> : <MicIcon className="h-6 w-6" />}
                </button>
                <div className="flex-1">
                  <p className="text-sm text-muted">{listening ? "Listening… tap to stop" : "Tap to start listening"}</p>
                  <div className="mt-2 flex h-6 items-end gap-0.5" aria-label="Audio level" role="meter" aria-valuenow={Math.round(level * 100)} aria-valuemin={0} aria-valuemax={100}>
                    {Array.from({ length: 24 }, (_, i) => (
                      <span key={i} className={`w-1.5 rounded-sm transition-[height] duration-75 ${listening && level * 24 > i ? "bg-success" : "bg-line"}`} style={{ height: `${30 + (i % 5) * 14}%` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            {speechError && <Notice tone={supported ? "warning" : "danger"} className="mb-4">{speechError}</Notice>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                add("them", typedThem);
                setTypedThem("");
              }}
              className="flex gap-2"
            >
              <label htmlFor="typed-them" className="sr-only">
                Type what they said
              </label>
              <input
                id="typed-them"
                value={typedThem}
                onChange={(e) => setTypedThem(e.target.value)}
                placeholder="Or type what they said…"
                className="h-10 flex-1 rounded-lg border border-line bg-canvas px-3 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
              />
              <Button type="submit" variant="secondary" disabled={!typedThem.trim()} aria-label="Add to conversation">
                <SendIcon className="h-4 w-4" />
              </Button>
            </form>
          </section>

          {/* Text → Speech */}
          <section aria-labelledby="tts" className="rounded-2xl bg-surface p-6 ring-1 ring-line">
            <h2 id="tts" className="text-base font-semibold text-ink">
              Text → Speech
            </h2>
            <p className="mt-1 text-sm text-muted">Type a message and SignLens says it aloud.</p>
            <label htmlFor="message" className="sr-only">
              Your message
            </label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  speak(message);
                  setMessage("");
                }
              }}
              placeholder="Type your message… (Enter to speak)"
              className="mt-4 min-h-[110px] w-full resize-none rounded-xl bg-canvas p-4 text-base leading-relaxed text-ink placeholder:text-subtle focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-sm text-muted">
                Voice
                <select value={voice} onChange={(e) => setVoice(e.target.value)} className={`${selectClass} min-w-0 flex-1`}>
                  <option value="">Default</option>
                  {(langVoices.length ? langVoices : voices).map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm text-muted">
                Speed
                <input type="range" min={0.5} max={1.75} step={0.25} value={settings.speechRate} onChange={(e) => update({ speechRate: Number(e.target.value) })} className="flex-1 accent-[rgb(var(--c-accent))]" />
                <span className="w-10 tabular-nums text-ink">{settings.speechRate}×</span>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => setLarge(message)} disabled={!message.trim()}>
                <Maximize2Icon className="h-4 w-4" /> Show large
              </Button>
              <Button
                onClick={() => {
                  speak(message);
                  setMessage("");
                }}
                disabled={!message.trim() || !!speaking}
              >
                <Volume2Icon className="h-4 w-4" /> {speaking ? "Speaking…" : "Speak"}
              </Button>
            </div>
          </section>
        </div>
      </div>

      {large !== null && (
        <div role="dialog" aria-modal="true" aria-label="Large text" className="fixed inset-0 z-[70] flex flex-col bg-canvas p-6 md:p-12" onClick={() => setLarge(null)}>
          <button onClick={() => setLarge(null)} aria-label="Close large text" className="ml-auto rounded-full bg-surface p-3 text-ink ring-1 ring-line">
            <XIcon className="h-6 w-6" />
          </button>
          <p className="flex flex-1 items-center justify-center break-words text-center text-5xl font-semibold leading-tight text-ink md:text-7xl">{large}</p>
          <p className="text-center text-sm text-muted">Tap anywhere to close</p>
        </div>
      )}
    </div>
  );
}
