import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

// Full-screen intro video that plays when SignLens opens, then goes to Login.
export function Intro() {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  const finish = () => {
    sessionStorage.setItem("introSeen", "1");
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    // Already watched in this browser session? Skip straight to Login.
    if (sessionStorage.getItem("introSeen")) {
      navigate("/login", { replace: true });
      return;
    }
    videoRef.current?.play().catch(() => {});
    // Safety net: move on even if the video never fires "ended".
    const timer = window.setTimeout(finish, 20000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#180636]">
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        src="/showreel.mp4"
        poster="/showreel-poster.jpg"
        autoPlay
        muted
        playsInline
        onEnded={finish}
        onError={finish}
        aria-label="SignLens intro: letters of the alphabet turning into ASL handshapes"
      />
      <div className="absolute bottom-6 right-6 flex gap-2">
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="rounded-lg border border-white/30 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10"
        >
          {muted ? "Sound on" : "Sound off"}
        </button>
        <button
          type="button"
          onClick={finish}
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-[#180636] transition-colors hover:bg-white/90"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
