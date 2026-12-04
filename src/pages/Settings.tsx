import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckIcon, LogOutIcon } from "lucide-react";
import { PasswordField } from "../components/PasswordField";
import { CameraView } from "../components/CameraView";
import { Button, Field, Notice, PageHeader, Switch } from "../components/ui";
import { useSettings, type Settings as S } from "../store/settings";
import { languages } from "./Communicate";
import { useScreenInit } from "../useScreenInit.js";
import { addDemoMonth, removeDemoMonth } from "../lib/demoData";

type Section = "profile" | "password" | "notifications" | "accessibility" | "camera" | "language" | "demo";

const sections: { id: Section; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "password", label: "Change password" },
  { id: "notifications", label: "Notifications" },
  { id: "accessibility", label: "Accessibility" },
  { id: "camera", label: "Camera" },
  { id: "language", label: "Language" },
  { id: "demo", label: "Demo data" }
];

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The month before the current one, e.g. November when it's December. */
function previousMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

type BoolKey = { [K in keyof S]: S[K] extends boolean ? K : never }[keyof S];
const toggles: Record<"notifications" | "accessibility", { id: BoolKey; label: string; hint: string }[]> = {
  notifications: [
    { id: "dailyReminder", label: "Daily practice reminder", hint: "A gentle nudge each evening." },
    { id: "weeklySummary", label: "Weekly progress summary", hint: "Delivered by email on Sundays." }
  ],
  accessibility: [
    { id: "captions", label: "Always show captions", hint: "Show text captions in Talk and Translate." },
    { id: "reduceMotion", label: "Reduce motion", hint: "Turn off animations across the app." },
    { id: "highContrast", label: "High contrast", hint: "Black background, brighter text and controls." }
  ]
};

export function Settings() {
  const screenInit = useScreenInit() as { section?: Section };
  const [section, setSection] = useState<Section>(screenInit.section ?? "profile");
  const { settings, initials, update, changePassword, updateName, logout } = useSettings();
  const navigate = useNavigate();
  const [name, setName] = useState(settings.name);
  const email = settings.email;
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [msg, setMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [permission, setPermission] = useState<string>("unknown");
  const [testing, setTesting] = useState(false);
  const [demoMonth] = useState(previousMonth);
  const [demoUntilYesterday, setDemoUntilYesterday] = useState(true);

  useEffect(() => setMsg(null), [section]);
  useEffect(() => {
    if (section !== "camera") {
      setTesting(false);
      return;
    }
    let status: PermissionStatus | null = null;
    const loadDevices = () =>
      navigator.mediaDevices
        ?.enumerateDevices()
        .then((d) => setDevices(d.filter((x) => x.kind === "videoinput")))
        .catch(() => {});
    loadDevices();
    navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((s) => {
        status = s;
        setPermission(s.state);
        s.onchange = () => {
          setPermission(s.state);
          loadDevices();
        };
      })
      .catch(() => setPermission("unknown"));
    navigator.mediaDevices?.addEventListener?.("devicechange", loadDevices);
    return () => {
      if (status) status.onchange = null;
      navigator.mediaDevices?.removeEventListener?.("devicechange", loadDevices);
    };
  }, [section]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setMsg({ tone: "danger", text: "Please enter your name." });
    const err = await updateName(name.trim());
    if (err) return setMsg({ tone: "danger", text: err });
    setMsg({ tone: "success", text: "Profile saved." });
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!pw.current) return setMsg({ tone: "danger", text: "Enter your current password." });
    if (pw.next.length < 8) return setMsg({ tone: "danger", text: "New password must be at least 8 characters." });
    if (pw.next !== pw.confirm) return setMsg({ tone: "danger", text: "New passwords don't match." });
    if (pw.next === pw.current) return setMsg({ tone: "danger", text: "New password must be different from the current one." });
    const err = await changePassword(pw.current, pw.next);
    if (err) return setMsg({ tone: "danger", text: err });
    setPw({ current: "", next: "", confirm: "" });
    setMsg({ tone: "success", text: "Password updated." });
  }

  const permissionLabel: Record<string, string> = {
    granted: "Allowed",
    denied: "Blocked — allow it in your browser's site settings",
    prompt: "Not asked yet — your browser will ask when the camera starts",
    unknown: "Unknown (this browser doesn't report it)"
  };

  return (
    <div>
      <PageHeader title="Settings" />
      <div className="grid gap-10 md:grid-cols-[200px_1fr]">
        <nav aria-label="Settings" className="no-scrollbar flex gap-1 overflow-x-auto md:flex-col">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              aria-current={section === s.id ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors duration-150 ${section === s.id ? "bg-accent-soft font-medium text-ink" : "text-muted hover:text-ink"}`}
            >
              {s.label}
            </button>
          ))}
          <button
            onClick={async () => {
              await logout();
              navigate("/login", { replace: true });
            }}
            className="mt-2 inline-flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-danger hover:bg-danger/10 md:mt-6"
          >
            <LogOutIcon className="h-4 w-4" /> Log out
          </button>
        </nav>

        <div className="max-w-lg space-y-6">
          {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}

          {section === "profile" && (
            <form onSubmit={saveProfile} className="space-y-6" noValidate>
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-base font-semibold text-white">{initials}</span>
                <div>
                  <p className="font-medium text-ink">{name || "Your name"}</p>
                  <p className="text-sm text-muted">{email || "No email set"}</p>
                </div>
              </div>
              <Field id="name" label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
              <div className="space-y-1.5">
                <Field id="email" label="Email" type="email" value={settings.email} readOnly disabled className="opacity-70" />
                <p className="text-xs text-subtle">This is the email you log in with, so it can't be changed here.</p>
              </div>
              <SaveRow />
            </form>
          )}

          {section === "password" && (
            <form onSubmit={savePassword} className="space-y-6" noValidate>
              <PasswordField id="current" label="Current password" placeholder="Enter current password" value={pw.current} onChange={(v) => setPw((p) => ({ ...p, current: v }))} />
              <PasswordField id="new" label="New password" placeholder="At least 8 characters" value={pw.next} onChange={(v) => setPw((p) => ({ ...p, next: v }))} />
              <PasswordField id="confirm" label="Confirm new password" placeholder="Repeat the new password" value={pw.confirm} onChange={(v) => setPw((p) => ({ ...p, confirm: v }))} />
              {pw.next && pw.next.length < 8 && <p className="text-xs text-warning">{8 - pw.next.length} more characters needed.</p>}
              <SaveRow label="Update password" />
            </form>
          )}

          {(section === "notifications" || section === "accessibility") && (
            <ul className="divide-y divide-line border-y border-line">
              {toggles[section].map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-6 py-4">
                  <div>
                    <p id={`${t.id}-label`} className="text-sm font-medium text-ink">
                      {t.label}
                    </p>
                    <p className="text-sm text-muted">{t.hint}</p>
                  </div>
                  <Switch checked={settings[t.id]} onChange={(v) => update({ [t.id]: v } as Partial<S>)} labelledBy={`${t.id}-label`} />
                </li>
              ))}
            </ul>
          )}
          {section === "notifications" && <p className="text-xs text-subtle">Reminders are saved as your preference. Email delivery needs a backend server, which this version doesn't include.</p>}

          {section === "camera" && (
            <div className="space-y-6">
              <div>
                <p className="text-sm font-medium text-ink">Permission</p>
                <p className={`mt-1 text-sm ${permission === "denied" ? "text-danger" : permission === "granted" ? "text-success" : "text-muted"}`}>{permissionLabel[permission] ?? permission}</p>
              </div>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-ink">Default camera</span>
                <select
                  value={settings.cameraId}
                  onChange={(e) => update({ cameraId: e.target.value })}
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="">Front / default camera</option>
                  {devices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Camera ${i + 1}`}
                    </option>
                  ))}
                </select>
                {devices.length > 0 && !devices[0].label && <span className="mt-1 block text-xs text-subtle">Camera names appear after you allow access (press Test camera).</span>}
              </label>
              <div className="space-y-3">
                <Button variant={testing ? "secondary" : "primary"} onClick={() => setTesting((t) => !t)}>
                  {testing ? "Stop test" : "Test camera"}
                </Button>
                {testing && <CameraView key={settings.cameraId} active onReady={(v) => v && navigator.mediaDevices.enumerateDevices().then((d) => setDevices(d.filter((x) => x.kind === "videoinput")))} />}
              </div>
            </div>
          )}

          {section === "language" && (
            <div className="space-y-6">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-ink">Speech language for Talk</span>
                <select
                  value={settings.speechLang}
                  onChange={(e) => update({ speechLang: e.target.value })}
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {languages.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-xs text-subtle">Used for speech recognition and the speaking voice. Fingerspelling recognition is always ASL.</span>
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-ink">Speech speed: {settings.speechRate}×</span>
                <input type="range" min={0.5} max={1.75} step={0.25} value={settings.speechRate} onChange={(e) => update({ speechRate: Number(e.target.value) })} className="w-full accent-[rgb(var(--c-accent))]" />
              </label>
            </div>
          )}

          {section === "demo" && (
            <div className="space-y-6">
              <div>
                <p className="text-sm font-medium text-ink">
                  Sample progress for {MONTHS[demoMonth.month]} {demoMonth.year}
                </p>
                <p className="mt-1 text-sm text-muted">
                  Fills the month with realistic practice sessions, quiz scores and letters learned, for demos and presentations. It is saved to
                  your account like real progress.
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={demoUntilYesterday}
                  onChange={(e) => setDemoUntilYesterday(e.target.checked)}
                  className="h-4 w-4 rounded border-line accent-accent"
                />
                Continue until yesterday (keeps the streak going)
              </label>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => {
                    const r = addDemoMonth(demoMonth.year, demoMonth.month, demoUntilYesterday);
                    setMsg({ tone: "success", text: `Added ${r.days} study days, ${r.attempts} practice attempts and ${r.quizzes} quizzes.` });
                  }}
                >
                  Add sample progress
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (!window.confirm(`Remove all progress dated in ${MONTHS[demoMonth.month]}${demoUntilYesterday ? " up to yesterday" : ""}?`)) return;
                    removeDemoMonth(demoMonth.year, demoMonth.month, demoUntilYesterday);
                    setMsg({ tone: "success", text: "Sample progress removed." });
                  }}
                >
                  Remove it
                </Button>
              </div>
              <p className="text-xs text-subtle">Adding again replaces the sample instead of doubling it. Today's real progress is never touched.</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function SaveRow({ label = "Save changes" }: { label?: string }) {
  return (
    <div className="flex items-center gap-4 border-t border-line pt-6">
      <Button type="submit">
        <CheckIcon className="h-4 w-4" /> {label}
      </Button>
    </div>
  );
}
