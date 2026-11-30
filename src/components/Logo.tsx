import React from "react";
import { Link } from "react-router-dom";
import { HandIcon } from "lucide-react";

type LogoProps = {to?: string;};

export function Logo({ to = "/" }: LogoProps) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet to-deep text-ink shadow-[0_0_18px_-4px_rgba(111,0,255,1)]">
        <HandIcon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <span className="font-display text-2xl font-extrabold italic leading-none text-ink">SignLens</span>
    </Link>);

}