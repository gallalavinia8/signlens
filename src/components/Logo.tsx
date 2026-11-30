import React from "react";
import { Link } from "react-router-dom";

type LogoProps = { to?: string; size?: "sm" | "md" };

/** SignLens logo (public/logo.png) + wordmark. */
export function Logo({ to = "/", size = "md" }: LogoProps) {
  const img = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <img src="/logo.png" alt="" className={`${img} rounded-full shadow-[0_0_18px_-4px_rgba(111,0,255,1)]`} />
      <span className="font-display text-2xl font-extrabold italic leading-none text-ink">SignLens</span>
    </Link>
  );
}

/** Large logo mark for hero / auth screens. */
export function LogoMark({ className = "" }: { className?: string }) {
  return <img src="/logo.png" alt="SignLens – Sign Language Communicate" className={`rounded-full shadow-[0_24px_70px_-18px_rgba(111,0,255,0.8)] ${className}`} />;
}
