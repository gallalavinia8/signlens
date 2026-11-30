import React, { useCallback, useEffect, useRef, useState } from "react";
import { DownloadIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { CameraView } from "../components/CameraView";
import { RecognitionStatus } from "../components/RecognitionStatus";
import { Button, ConfirmDialog, Notice, PageHeader, ProgressBar } from "../components/ui";
import { useHandSign } from "../hooks/useHandSign";
import { handLabelFor, pct } from "../lib/handLabel";
import { toFeatures } from "../lib/features";
import type { HandResult } from "../lib/handModel";
import { getBackendName } from "../lib/handModel";
import { LETTERS, MOTION_LETTERS, deleteModel, downloadModel, getModelInfo, trainClassifier, type EpochLog, type ModelInfo } from "../lib/classifier";
import { clearDataset, exportDataset, importDataset, loadDataset, saveLetter, type Dataset } from "../lib/dataset";
import { useSettings } from "../store/settings";

const COUNTDOWN = 3;

export function Train() {
  const { settings, update } = useSettings();
  const allowed = settings.devMode || import.meta.env.DEV;
  const [cameraOn, setCameraOn] = useState(false);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [dataset, setDataset] = useState<Dataset>({});
  const [perLetter, setPerLetter] = useState(100);
  const [recording, setRecording] = useState<{ letter: string; countdown: number; got: number } | null>(null);
  const [epochs, setEpochs] = useState(50);
  const [training, setTraining] = useState(false);
  const [logs, setLogs] = useState<EpochLog[]>([]);
  const [info, setInfo] = useState<ModelInfo | null>(getModelInfo());
  const [message, setMessage] = useState<{ tone: "success" | "danger" | "info"; text: string } | null>(null);
  const [confirm, setConfirm] = useState<null | "data" | "model">(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<{ letter: string; active: boolean; samples: number[][]; target: number } | null>(null);

  useEffect(() => {
    loadDataset()
      .then(setDataset)
      .catch(() => setMessage({ tone: "danger", text: "Couldn't open browser storage (IndexedDB). Private browsing can block it." }));
  }, []);

  const onFrame = useCallback((hand: HandResult | null) => {
    const r = recRef.current;
    if (!r || !r.active || !hand) return;
    r.samples.push(toFeatures(hand));
    const got = r.samples.length;
    setRecording((s) => (s ? { ...s, got } : s));
    if (got >= r.target) {
      r.active = false;
      const letter = r.letter;
      const samples = r.samples;
      recRef.current = null;
      setRecording(null);
      setDataset((ds) => {
        const next = { ...ds, [letter]: [...(ds[letter] ?? []), ...samples] };
        saveLetter(letter, next[letter]).catch(() => setMessage({ tone: "danger", text: "Saving samples failed." }));
        return next;
      });
    }
  }, []);

  const rec = useHandSign(video, { enabled: cameraOn, onFrame });

  // Countdown before capture so you can form the sign first.
  useEffect(() => {
    if (!recording || recording.countdown <= 0) return;
    const t = setTimeout(() => {
      setRecording((s) => {
        if (!s) return s;
        const c = s.countdown - 1;
        if (c === 0 && recRef.current) recRef.current.active = true;
        return { ...s, countdown: c };
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [recording]);

  function startRecording(letter: string) {
    if (!cameraOn) setCameraOn(true);
    recRef.current = { letter, active: false, samples: [], target: perLetter };
    setRecording({ letter, countdown: COUNTDOWN, got: 0 });
    setMessage(null);
  }

  function stopRecording() {
    const r = recRef.current;
    recRef.current = null;
    setRecording(null);
    if (r && r.samples.length) {
      setDataset((ds) => {
        const next = { ...ds, [r.letter]: [...(ds[r.letter] ?? []), ...r.samples] };
        saveLetter(r.letter, next[r.letter]);
        return next;
      });
    }
  }

  async function train() {
    setTraining(true);
    setLogs([]);
    setMessage(null);
    try {
      const last = await trainClassifier(dataset, { epochs, onEpoch: (l) => setLogs((x) => [...x, l]) });
      setInfo(getModelInfo());
      setMessage({
        tone: "success",
        text: `Model saved to this browser. Training accuracy ${Math.round(last.acc * 100)}%${last.valAcc !== undefined ? `, validation ${Math.round(last.valAcc * 100)}%` : ""}. Practice, Translate and Quiz now use it.`
      });
    } catch (e) {
      setMessage({ tone: "danger", text: (e as Error).message || "Training failed." });
    } finally {
      setTraining(false);
    }
  }

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setDataset(await importDataset(file, dataset));
      setMessage({ tone: "success", text: "Dataset imported and merged." });
    } catch (err) {
      setMessage({ tone: "danger", text: (err as Error).message });
    }
  }

  if (!allowed) {
    return (
      <div>
        <PageHeader title="Train model" subtitle="Record hand signs and train the recognizer." />
        <Notice tone="warning" action={<Button onClick={() => update({ devMode: true })}>Enable trainer</Button>}>
          The trainer is meant for admins or teachers who prepare the model for everyone. Enable it here or in Settings → Developer.
        </Notice>
      </div>
    );
  }

  const total = Object.values(dataset).reduce((s, r) => s + r.length, 0);
  const lettersWithData = LETTERS.filter((l) => (dataset[l]?.length ?? 0) > 0);
  const last = logs[logs.length - 1];

  return (
    <div>
      <PageHeader title="Train model" subtitle="Teach SignLens to recognize signs. Everything runs and stays in this browser." />

      <section className="mb-8 rounded-2xl bg-surface p-6 ring-1 ring-line">
        <h2 className="text-base font-semibold text-ink">What is this for?</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
          SignLens recognizes a sign by comparing your hand shape to examples it has already seen. This page is where those examples come from. Members of the ASL community (Deaf and
          hard-of-hearing signers, interpreters, teachers and learners) record their own hands here, so the recognizer works for many different hands, skin tones, camera angles and lighting,
          not just one person’s. Without a trained model, Practice, Translate and Quiz can’t show a match percentage.
        </p>
        <ol className="mt-4 grid gap-3 text-sm text-muted md:grid-cols-3">
          <li className="rounded-xl bg-canvas p-4 ring-1 ring-line"><span className="font-semibold text-ink">1. Record.</span> Pick a letter and sign it. About 100 samples per letter, from different people if you can.</li>
          <li className="rounded-xl bg-canvas p-4 ring-1 ring-line"><span className="font-semibold text-ink">2. Train.</span> Press Train model. It takes about a minute and the result is saved in this browser.</li>
          <li className="rounded-xl bg-canvas p-4 ring-1 ring-line"><span className="font-semibold text-ink">3. Share.</span> Download the model into public/model/ so every learner gets it, or export/import datasets to pool samples.</li>
        </ol>
      </section>

      {message && <Notice tone={message.tone} className="mb-6">{message.text}</Notice>}

      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <CameraView active={cameraOn} onReady={setVideo} hand={rec.hand} handLabel={!recording && !rec.modelMissing ? handLabelFor(rec) : null}>
            {recording && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
                <span className="font-display text-8xl font-extrabold italic text-white">{recording.letter}</span>
                <span className="mt-2 rounded-full bg-black/60 px-4 py-1.5 text-sm font-medium text-white">
                  {recording.countdown > 0 ? `Get ready… ${recording.countdown}` : rec.handDetected ? `Recording ${recording.got}/${perLetter}` : "Show your hand"}
                </span>
                {recording.countdown === 0 && <ProgressBar value={(recording.got / perLetter) * 100} tone="success" className="mt-3 w-1/2" />}
              </div>
            )}
          </CameraView>
          {cameraOn && !rec.modelMissing && rec.rawLetter && !recording && (
            <p className="text-sm text-muted">
              Live test: <span className="font-semibold text-ink">{rec.rawLetter}</span> · {pct(rec.confidence)}
            </p>
          )}
          {cameraOn && (rec.error || rec.loading || !rec.handDetected) && <RecognitionStatus rec={{ ...rec, modelMissing: false }} cameraOn={cameraOn} />}
          <div className="flex flex-wrap items-center gap-3">
            <Button variant={cameraOn ? "secondary" : "primary"} onClick={() => setCameraOn((c) => !c)}>
              {cameraOn ? "Stop camera" : "Start camera"}
            </Button>
            {recording && (
              <Button variant="secondary" onClick={stopRecording}>
                Stop recording
              </Button>
            )}
            <label className="flex items-center gap-2 text-sm text-muted">
              Samples per click
              <select value={perLetter} onChange={(e) => setPerLetter(Number(e.target.value))} className="h-9 rounded-lg border border-line bg-surface px-2 text-sm text-ink">
                {[30, 50, 100, 150].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <span className="text-xs text-subtle">Backend: {getBackendName() || "—"}</span>
          </div>

          <section>
            <h2 className="mb-3 text-sm font-medium text-ink">
              Record samples <span className="font-normal text-muted">· {total} total</span>
            </h2>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
              {LETTERS.map((l) => {
                const n = dataset[l]?.length ?? 0;
                const motion = MOTION_LETTERS.includes(l);
                return (
                  <button
                    key={l}
                    disabled={!!recording || training || motion}
                    onClick={() => startRecording(l)}
                    title={motion ? `${l} is a motion letter: it's recognised from the ${l === "J" ? "I" : "D"} hand shape plus the traced path. Record ${l === "J" ? "I" : "D"} instead.` : `Record ${perLetter} samples of ${l}`}
                    className={`flex flex-col items-center rounded-xl py-2 ring-1 transition-colors disabled:cursor-not-allowed ${
                      recording?.letter === l ? "bg-accent ring-accent" : motion ? "bg-canvas opacity-60 ring-line" : n >= 100 ? "bg-success/10 ring-success/40 hover:bg-success/20" : "bg-surface ring-line hover:bg-accent-soft"
                    }`}
                  >
                    <span className="text-lg font-semibold text-ink">{l}</span>
                    <span className="text-[10px] tabular-nums text-muted">{motion ? "motion" : n}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-subtle">
              Tips: vary lighting, distance and angle; let several people record. M/N/T, U/V/R and A/S/E look alike — give them extra samples. J and Z are detected from motion (I-hand + J path, D-hand + Z path).
            </p>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl bg-surface p-6 ring-1 ring-line">
            <h2 className="text-base font-semibold text-ink">Train</h2>
            <p className="mt-1 text-sm text-muted">
              {lettersWithData.length} letters with data. Dense 128 → Dropout 0.2 → Dense 64 → Softmax 26.
            </p>
            <label className="mt-4 flex items-center gap-2 text-sm text-muted">
              Epochs
              <select value={epochs} onChange={(e) => setEpochs(Number(e.target.value))} className="h-9 rounded-lg border border-line bg-canvas px-2 text-sm text-ink">
                {[20, 50, 80, 120].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Button className="mt-4 w-full" onClick={train} disabled={training || lettersWithData.length < 2 || !!recording}>
              {training ? `Training… ${last?.epoch ?? 0}/${epochs}` : "Train model"}
            </Button>
            {logs.length > 0 && (
              <div className="mt-5 space-y-3 text-sm">
                <ProgressBar value={((last?.epoch ?? 0) / epochs) * 100} />
                <div className="grid grid-cols-2 gap-3">
                  <Stat k="Loss" v={last?.loss.toFixed(3)} />
                  <Stat k="Accuracy" v={`${Math.round((last?.acc ?? 0) * 100)}%`} />
                  {last?.valLoss !== undefined && <Stat k="Val loss" v={last.valLoss.toFixed(3)} />}
                  {last?.valAcc !== undefined && <Stat k="Val accuracy" v={`${Math.round(last.valAcc * 100)}%`} />}
                </div>
                <div className="flex h-16 items-end gap-px" aria-label="Accuracy per epoch">
                  {logs.map((l) => (
                    <span key={l.epoch} className="flex-1 rounded-t-sm bg-lilac" style={{ height: `${Math.max(2, l.acc * 100)}%` }} />
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-surface p-6 text-sm ring-1 ring-line">
            <h2 className="text-base font-semibold text-ink">Saved model</h2>
            {info ? (
              <p className="mt-1 text-muted">
                {info.source === "hosted" ? "Loaded from public/model/." : `Trained ${new Date(info.trainedAt).toLocaleString()} on ${info.samples} samples (${info.letters.length} letters), ${Math.round(info.accuracy * 100)}% accuracy.`}
              </p>
            ) : (
              <p className="mt-1 text-muted">No model yet.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => downloadModel().catch((e) => setMessage({ tone: "danger", text: e.message }))} disabled={!info}>
                <DownloadIcon className="h-4 w-4" /> Download model
              </Button>
              <Button variant="ghost" onClick={() => setConfirm("model")} disabled={!info}>
                <Trash2Icon className="h-4 w-4" /> Delete
              </Button>
            </div>
            <p className="mt-3 text-xs text-subtle">To share with every user, put the downloaded signlens-asl.json and .bin in public/model/ and deploy.</p>
          </section>

          <section className="rounded-2xl bg-surface p-6 text-sm ring-1 ring-line">
            <h2 className="text-base font-semibold text-ink">Dataset</h2>
            <p className="mt-1 text-muted">Export to back up, or import files from other signers to combine data.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => exportDataset(dataset)} disabled={!total}>
                <DownloadIcon className="h-4 w-4" /> Export
              </Button>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <UploadIcon className="h-4 w-4" /> Import
              </Button>
              <Button variant="ghost" onClick={() => setConfirm("data")} disabled={!total}>
                <Trash2Icon className="h-4 w-4" /> Clear
              </Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
            </div>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        danger
        title={confirm === "model" ? "Delete the trained model?" : "Delete all recorded samples?"}
        body={confirm === "model" ? "Recognition stops working until you train again." : "All samples in this browser will be removed. Export first if you want a backup."}
        confirmLabel="Delete"
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          if (confirm === "model") {
            await deleteModel();
            setInfo(null);
          } else {
            await clearDataset();
            setDataset({});
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}

function Stat({ k, v }: { k: string; v?: string }) {
  return (
    <div className="rounded-lg bg-canvas px-3 py-2">
      <p className="text-xs text-muted">{k}</p>
      <p className="font-semibold tabular-nums text-ink">{v ?? "—"}</p>
    </div>
  );
}
