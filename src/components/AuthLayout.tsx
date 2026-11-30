import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeftIcon } from "lucide-react";
import { Logo } from "./Logo";
import { images } from "../data/images";

type AuthLayoutProps = {
  tagline: string;
  children: React.ReactNode;
  backToLogin?: boolean;
};

export function AuthLayout({ tagline, children, backToLogin }: AuthLayoutProps) {
  return (
    <div className="grid min-h-full w-full lg:grid-cols-2">
      <aside className="hidden flex-col justify-between border-r border-line bg-deep/30 p-10 lg:flex">
        <Logo />
        <div className="mx-auto max-w-sm text-center">
          <div className="mx-auto w-64 overflow-hidden rounded-3xl bg-ink shadow-[0_24px_70px_-18px_rgba(111,0,255,0.8)]">
            <img src={images.auth} alt="" className="w-full mix-blend-multiply" />
          </div>
          <p className="mt-8 font-display text-3xl font-extrabold italic leading-none text-gradient">{tagline}</p>
        </div>
        <p className="text-xs text-subtle">© 2026 SignLens</p>
      </aside>
      <main className="flex flex-col px-6 py-8 md:px-12">
        <div className="flex items-center justify-between">
          <div className="lg:invisible">
            <Logo />
          </div>
          {backToLogin &&
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors duration-150 hover:text-ink">
              <ArrowLeftIcon className="h-4 w-4" /> Back to login
            </Link>
          }
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>);

}