import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { CameraOffIcon, RefreshCwIcon, SwitchCameraIcon } from "lucide-react";
import { HAND_CONNECTIONS, type HandResult } from "../lib/handModel";
import { useSettings } from "../store/settings";

type CameraViewProps = {
  active: boolean;
  className?: string;
  /** Called with the <video> once it is playing, and with null when it stops. */
  onReady?: (video: HTMLVideoElement | null) => void;
  /** Hand to draw as a skeleton overlay. */
  hand?: HandResult | null;
  /** Optional caption bar at the bottom of the feed. */
  caption?: string;
  /** Fingertip path (video pixels) to draw while tracing J or Z. */
  trail?: { x: number; y: number }[] | null;
  /** Label drawn on a box around the hand, e.g. "A: 98.2%". */
  handLabel?: { text: string; tone?: "match" | "default" | "warn" } | null;
  children?: React.ReactNode;
};

type CamState = "idle" | "starting" | "live" | "error";

function describeError(e: unknown): string {
  if (!window.isSecureContext) return "The camera needs a secure page. Open SignLens on https:// or http://localhost.";
  const name = (e as { name?: string })?.name;
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera permission was denied. Allow camera access in your browser's site settings, then try again.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No camera was found. Connect a webcam and try again.";
    case "NotReadableError":
    case "AbortError":
      return "Your camera is being used by another app or tab. Close it there and try again.";
    default:
      return "The camera couldn't start. Check your browser permissions and try again.";
  }
}

export const CameraView = forwardRef<HTMLVideoElement | null, CameraViewProps>(function CameraView(
  { active, className = "", onReady, hand, caption, handLabel, trail, children },
  ref
) {
  const { settings, update } = useSettings();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<CamState>("idle");
  const [error, setError] = useState("");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState(settings.cameraId);
  const [attempt, setAttempt] = useState(0);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useImperativeHandle(ref, () => videoRef.current as HTMLVideoElement, []);

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setDevices(list.filter((d) => d.kind === "videoinput"));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    const video = videoRef.current;

    const stop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      if (video) video.srcObject = null;
      onReadyRef.current?.(null);
    };

    if (!active) {
      setState("idle");
      stop();
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError(describeError(null));
      setState("error");
      return;
    }
    setState("starting");
    setError("");

    const video_: MediaTrackConstraints = deviceId
      ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
      : { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } };

    navigator.mediaDevices
      .getUserMedia({ video: video_, audio: false })
      .catch((e) => {
        // A saved camera that's been unplugged: fall back to the default camera once.
        if (deviceId && (e?.name === "OverconstrainedError" || e?.name === "NotFoundError")) {
          return navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        }
        throw e;
      })
      .then(async (s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (!video) return;
        video.srcObject = s;
        try {
          await video.play();
        } catch (e) {
          // Autoplay can be blocked; muted + playsInline normally avoids this.
          if ((e as { name?: string })?.name !== "AbortError") throw e;
        }
        if (cancelled) return;
        setState("live");
        onReadyRef.current?.(video);
        refreshDevices();
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn("camera error", e);
        setError(describeError(e));
        setState("error");
        stop();
      });

    return () => {
      cancelled = true;
      stop();
    };
  }, [active, deviceId, attempt, refreshDevices]);

  // Draw hand skeleton overlay.
  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!hand || state !== "live") return;
    const k = hand.keypoints;
    if (trail && trail.length > 2) {
      // J / Z path: older points fade out.
      const tw = Math.max(4, canvas.width / 110);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < trail.length; i++) {
        ctx.strokeStyle = `rgba(99,217,165,${(0.25 + 0.75 * (i / trail.length)).toFixed(2)})`;
        ctx.lineWidth = tw;
        ctx.beginPath();
        ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
        ctx.lineTo(trail[i].x, trail[i].y);
        ctx.stroke();
      }
    }
    const lw = Math.max(2, canvas.width / 220);
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(233,179,251,0.95)";
    ctx.lineWidth = lw;
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(k[a].x, k[a].y);
      ctx.lineTo(k[b].x, k[b].y);
      ctx.stroke();
    }
    for (let i = 0; i < k.length; i++) {
      ctx.beginPath();
      ctx.fillStyle = [4, 8, 12, 16, 20].includes(i) ? "#63D9A5" : "#6F00FF";
      ctx.arc(k[i].x, k[i].y, lw * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bounding box + "LETTER: 98.2%" label (like a detector demo).
    const pad = lw * 6;
    const xs = k.map((p) => p.x);
    const ys = k.map((p) => p.y);
    const x1 = Math.max(0, Math.min(...xs) - pad);
    const y1 = Math.max(0, Math.min(...ys) - pad);
    const x2 = Math.min(canvas.width, Math.max(...xs) + pad);
    const y2 = Math.min(canvas.height, Math.max(...ys) + pad);
    const boxColor = handLabel?.tone === "match" ? "#63D9A5" : handLabel?.tone === "warn" ? "#FFC457" : "#E040FB";
    ctx.strokeStyle = boxColor;
    ctx.lineWidth = lw;
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

    if (handLabel?.text) {
      const fs = Math.max(16, canvas.width / 26);
      ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`;
      const tw = ctx.measureText(handLabel.text).width;
      const bh = fs * 1.55;
      const bw = tw + fs;
      const by = y1 - bh >= 0 ? y1 - bh : y1;
      // The canvas is mirrored with CSS (selfie view), so un-mirror the text.
      ctx.save();
      ctx.translate(x2, by);
      ctx.scale(-1, 1);
      ctx.fillStyle = boxColor;
      ctx.fillRect(0, 0, bw, bh);
      ctx.fillStyle = "#0E0220";
      ctx.textBaseline = "middle";
      ctx.fillText(handLabel.text, fs / 2, bh / 2 + 1);
      ctx.restore();
    }
  }, [hand, state, handLabel?.text, handLabel?.tone, trail]);

  function switchCamera() {
    if (devices.length < 2) return;
    const current = (videoRef.current?.srcObject as MediaStream | null)?.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId;
    const i = devices.findIndex((d) => d.deviceId === current);
    const next = devices[(i + 1) % devices.length].deviceId;
    setDeviceId(next);
    update({ cameraId: next });
  }

  const live = state === "live";

  return (
    <div className={`relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-black ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 h-full w-full -scale-x-100 object-cover transition-opacity duration-200 ${live ? "opacity-100" : "opacity-0"}`}
      />
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover" />

      {["left-4 top-4 border-l border-t", "right-4 top-4 border-r border-t", "left-4 bottom-4 border-l border-b", "right-4 bottom-4 border-r border-b"].map((c) => (
        <span key={c} aria-hidden className={`absolute h-8 w-8 border-white/60 ${c}`} />
      ))}

      <div className="absolute left-4 top-4 ml-3 mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
        <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-success" : state === "error" ? "bg-danger" : "bg-subtle"}`} />
        {state === "starting" ? "Starting…" : live ? "Camera on" : state === "error" ? "Camera error" : "Camera off"}
      </div>

      {live && devices.length > 1 && (
        <button
          onClick={switchCamera}
          className="absolute right-4 top-4 mr-3 mt-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <SwitchCameraIcon className="h-3.5 w-3.5" /> Switch camera
        </button>
      )}

      {state === "idle" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-sm text-white/70">
          <CameraOffIcon className="h-8 w-8" strokeWidth={1.5} />
          Camera is off
        </div>
      )}

      {state === "starting" && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-label="Starting camera" />
        </div>
      )}

      {state === "error" && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-canvas/90 p-6 text-center">
          <CameraOffIcon className="h-8 w-8 text-danger" strokeWidth={1.5} />
          <p className="max-w-sm text-sm text-ink">{error}</p>
          <button
            onClick={() => setAttempt((a) => a + 1)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-ink hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RefreshCwIcon className="h-4 w-4" /> Try again
          </button>
        </div>
      )}

      {live && children}

      {live && caption !== undefined && caption !== "" && (
        <p className="absolute inset-x-4 bottom-4 truncate rounded-lg bg-black/70 px-3 py-2 text-center text-lg font-semibold tracking-wide text-white" aria-live="polite">
          {caption}
        </p>
      )}
    </div>
  );
});
