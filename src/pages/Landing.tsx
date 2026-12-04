import React from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon } from "lucide-react";
import { Logo, LogoMark } from "../components/Logo";
import { ButtonLink } from "../components/ui";

const features = [
{ title: "Learn", text: "A clear guide to all 26 letters of the ASL alphabet, one hand shape at a time." },
{ title: "Practice", text: "Sign in front of your camera and get instant feedback on your hand position." },
{ title: "Communicate", text: "Turn signs into text, and speech into text, to bridge everyday conversations." }];


export function Landing() {
  return (
    <div className="min-h-full w-full">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <Link to="/login" className="rounded-md px-3 py-2 text-sm text-muted transition-colors duration-150 hover:text-ink">
            Log in
          </Link>
          <ButtonLink to="/register" className="h-9">
            Sign up
          </ButtonLink>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-12 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div>
            <h1 className="text-gradient text-7xl md:text-9xl">SignLens</h1>
            <p className="mt-5 text-xl font-medium text-ink md:text-2xl">Learn. Practice. Communicate.</p>
            <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
              A web-based sign language learning and communication support system for a more inclusive world.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink to="/register" className="h-11 px-6">
                Get started <ArrowRightIcon className="h-4 w-4" />
              </ButtonLink>
              <a
                href="#features"
                className="inline-flex h-11 items-center rounded-lg border border-line px-6 text-sm font-medium text-ink transition-colors duration-150 hover:border-subtle">
                
                Learn more
              </a>
            </div>
          </div>
          <div className="flex justify-center">
            <LogoMark className="w-full max-w-md ring-1 ring-lilac/40" />
          </div>
        </section>

        <section className="border-t border-line">
  <div className="mx-auto max-w-6xl px-5 py-16 md:px-8">
    <video
      className="w-full rounded-2xl ring-1 ring-lilac/40"
      src="/showreel.mp4"
      poster="/showreel-poster.jpg"
      autoPlay
      muted
      loop
      playsInline
      controls
      preload="metadata"
      aria-label="SignLens showreel: letters of the alphabet turning into ASL handshapes"
    />
  </div>
</section>
        <section id="features" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3 md:px-8">
            {features.map((f) =>
            <div key={f.title}>
                <h2 className="text-base font-semibold text-ink">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl justify-between px-5 py-6 text-xs text-subtle md:px-8">
          <span>© 2026 SignLens</span>
          <span>Sign language for a brighter connection.</span>
        </div>
      </footer>
    </div>);

}