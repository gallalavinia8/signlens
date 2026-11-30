import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenIcon,
  CameraIcon,
  HomeIcon,
  LanguagesIcon,
  LibraryIcon,
  ListChecksIcon,
  LogOutIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  BrainCircuitIcon,
  SettingsIcon,
  TrendingUpIcon,
  UserIcon,
  XIcon } from
"lucide-react";
import { Logo } from "./Logo";
import { useSettings } from "../store/settings";

const navItems = [
{ to: "/dashboard", label: "Dashboard", short: "Home", icon: HomeIcon },
{ to: "/learn", label: "Learn", short: "Learn", icon: BookOpenIcon },
{ to: "/practice", label: "Practice", short: "Practice", icon: CameraIcon },
{ to: "/translate", label: "Translate", short: "Translate", icon: LanguagesIcon },
{ to: "/communicate", label: "Communicate", short: "Talk", icon: MessageSquareIcon },
{ to: "/dictionary", label: "Dictionary", short: "Dictionary", icon: LibraryIcon },
{ to: "/quiz", label: "Quiz", short: "Quiz", icon: ListChecksIcon },
{ to: "/progress", label: "Progress", short: "Progress", icon: TrendingUpIcon }];


// Mobile bottom bar shows the five main destinations; the rest live under "More".
const primaryMobile = navItems.slice(0, 5);
const moreMobile = navItems.slice(5);

const ease = [0.23, 1, 0.32, 1] as const;

function isActivePath(path: string, to: string) {
  return path === to || path.startsWith(to + "/");
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { settings, initials, logout } = useSettings();
  const user = { name: settings.name || "Guest learner", email: settings.email || "Not signed in" };
  const showTrainer = settings.devMode || import.meta.env.DEV;
  const doLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    setMenuOpen(false);
    setMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const moreActive = moreMobile.some((n) => isActivePath(location.pathname, n.to)) || isActivePath(location.pathname, "/settings");
  const settingsActive = isActivePath(location.pathname, "/settings");

  return (
    <div className="min-h-full w-full">
      {/* Desktop: side navigation */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface/60 px-4 py-6 backdrop-blur-xl lg:flex">
        <div className="px-2">
          <Logo to="/dashboard" />
        </div>

        <nav aria-label="Main" className="mt-10 flex-1 space-y-1 overflow-y-auto">
          {navItems.map((n) => {
            const Icon = n.icon;
            const active = isActivePath(location.pathname, n.to);
            return (
              <NavLink
                key={n.to}
                to={n.to}
                aria-current={active ? "page" : undefined}
                className="relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                
                {active &&
                <motion.span
                  layoutId="side-pill"
                  transition={{ duration: 0.28, ease }}
                  className="absolute inset-0 rounded-xl bg-accent shadow-[0_0_22px_-4px_rgba(111,0,255,0.95)]" />

                }
                <Icon className={`relative h-[18px] w-[18px] ${active ? "text-ink" : "text-muted"}`} strokeWidth={1.75} />
                <span className={`relative transition-colors duration-150 ${active ? "text-ink" : "text-muted hover:text-ink"}`}>{n.label}</span>
              </NavLink>);

          })}
        </nav>

        <div className="space-y-1 border-t border-line pt-4">
          {showTrainer &&
          <NavLink
            to="/train"
            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            isActivePath(location.pathname, "/train") ? "bg-accent-soft text-ink" : "text-muted hover:text-ink"}`
            }>
              <BrainCircuitIcon className="h-[18px] w-[18px]" strokeWidth={1.75} /> Train model
            </NavLink>
          }
          <NavLink
            to="/settings"
            aria-current={settingsActive ? "page" : undefined}
            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            settingsActive ? "bg-accent-soft text-ink" : "text-muted hover:text-ink"}`
            }>
            
            <SettingsIcon className="h-[18px] w-[18px]" strokeWidth={1.75} /> Settings
          </NavLink>
          <div className="flex items-center gap-3 rounded-xl px-3 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet to-deep text-xs font-semibold text-ink ring-1 ring-lilac/40">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button
              onClick={doLogout}
              aria-label="Log out"
              className="rounded-lg p-2 text-muted transition-colors duration-150 hover:bg-accent-soft hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              
              <LogOutIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / tablet: top bar */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/70 backdrop-blur-xl lg:hidden">
        <div className="flex h-16 items-center justify-between gap-4 px-5 md:px-8">
          <Logo to="/dashboard" />
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet to-deep text-xs font-semibold text-ink ring-1 ring-lilac/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
              
              {initials}
            </button>
            <AnimatePresence>
              {menuOpen &&
              <motion.div
                role="menu"
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: 0.16, ease }}
                className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-line bg-surface p-1.5 shadow-[0_20px_60px_-12px_rgba(111,0,255,0.55)]">
                
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium text-ink">{user.name}</p>
                    <p className="text-xs text-muted">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-line" />
                  <Link role="menuitem" to="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-accent-soft">
                    <UserIcon className="h-4 w-4 text-lilac" /> Profile
                  </Link>
                  <Link role="menuitem" to="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-accent-soft">
                    <SettingsIcon className="h-4 w-4 text-lilac" /> Settings
                  </Link>
                  <button
                  role="menuitem"
                  onClick={doLogout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-accent-soft">
                  
                    <LogOutIcon className="h-4 w-4 text-lilac" /> Log out
                  </button>
                </motion.div>
              }
            </AnimatePresence>
          </div>
        </div>
      </header>

      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-5 py-10 pb-32 md:px-8 md:py-12 lg:px-12 lg:pb-12">
          <Outlet />
        </main>
      </div>

      {/* Mobile / tablet: "More" sheet */}
      <AnimatePresence>
        {moreOpen &&
        <>
            <motion.button
            aria-label="Close menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMoreOpen(false)}
            className="fixed inset-0 z-40 bg-canvas/70 backdrop-blur-sm lg:hidden" />
          
            <motion.div
            role="menu"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease }}
            className="fixed inset-x-3 bottom-24 z-50 rounded-3xl border border-line bg-surface p-2 shadow-[0_20px_60px_-12px_rgba(111,0,255,0.6)] lg:hidden">
            
              {[...moreMobile, { to: "/settings", label: "Settings", short: "Settings", icon: SettingsIcon }, ...(showTrainer ? [{ to: "/train", label: "Train model", short: "Train", icon: BrainCircuitIcon }] : [])].map((n) => {
              const Icon = n.icon;
              const active = isActivePath(location.pathname, n.to);
              return (
                <Link
                  key={n.to}
                  role="menuitem"
                  to={n.to}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium ${
                  active ? "bg-accent text-ink" : "text-ink hover:bg-accent-soft"}`
                  }>
                  
                    <Icon className="h-5 w-5" strokeWidth={1.75} /> {n.label}
                  </Link>);

            })}
            </motion.div>
          </>
        }
      </AnimatePresence>

      {/* Mobile / tablet: bottom tab bar */}
      <nav
        aria-label="Main mobile"
        className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-full border border-line bg-surface/90 p-1.5 shadow-[0_16px_50px_-10px_rgba(111,0,255,0.6)] backdrop-blur-xl lg:hidden"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
        
        <ul className="grid grid-cols-6 gap-0.5">
          {primaryMobile.map((n) => {
            const Icon = n.icon;
            const active = isActivePath(location.pathname, n.to);
            return (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  aria-current={active ? "page" : undefined}
                  className="relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  
                  {active &&
                  <motion.span
                    layoutId="tab-pill"
                    transition={{ duration: 0.28, ease }}
                    className="absolute inset-0 rounded-full bg-accent shadow-[0_0_20px_-4px_rgba(111,0,255,0.95)]" />

                  }
                  <Icon className={`relative h-5 w-5 ${active ? "text-ink" : "text-muted"}`} strokeWidth={1.75} />
                  <span className={`relative ${active ? "text-ink" : "text-muted"}`}>{n.short}</span>
                </NavLink>
              </li>);

          })}
          <li>
            <button
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`relative flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              moreActive || moreOpen ? "bg-accent-soft text-ink" : "text-muted"}`
              }>
              
              {moreOpen ? <XIcon className="h-5 w-5" strokeWidth={1.75} /> : <MoreHorizontalIcon className="h-5 w-5" strokeWidth={1.75} />}
              More
            </button>
          </li>
        </ul>
      </nav>
    </div>);

}