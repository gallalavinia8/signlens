import React from "react";
import { Link } from "react-router-dom";
import { twMerge } from "tailwind-merge";

type Variant = "primary" | "secondary" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-ink shadow-[0_0_24px_-6px_rgba(111,0,255,0.9)] hover:bg-accent-hover",
  secondary: "bg-surface text-ink border border-line hover:border-subtle",
  ghost: "text-muted hover:text-ink hover:bg-accent-soft"
};

const base =
"inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?: Variant;};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return <button className={twMerge(base, variants[variant], className)} {...props} />;
}

type ButtonLinkProps = {to: string;variant?: Variant;className?: string;children: React.ReactNode;};

export function ButtonLink({ to, variant = "primary", className, children }: ButtonLinkProps) {
  return (
    <Link to={to} className={twMerge(base, variants[variant], className)}>
      {children}
    </Link>);

}

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & {label: string;id: string;trailing?: React.ReactNode;};

export function Field({ label, id, trailing, className, ...props }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className={twMerge(
            "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-subtle transition-colors duration-150 focus:border-lilac focus:outline-none focus:ring-2 focus:ring-violet/40",
            trailing ? "pr-10" : "",
            className
          )}
          {...props} />
        
        {trailing && <div className="absolute inset-y-0 right-0 flex items-center pr-2">{trailing}</div>}
      </div>
    </div>);

}

type ProgressBarProps = {value: number;className?: string;tone?: "accent" | "success";};

export function ProgressBar({ value, className, tone = "accent" }: ProgressBarProps) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      className={twMerge("h-1.5 w-full overflow-hidden rounded-full bg-accent-soft", className)}>
      
      <div
        className={twMerge(
          "h-full rounded-full transition-[width] duration-300 ease-out",
          tone === "success" ? "bg-success" : "bg-gradient-to-r from-violet to-lilac"
        )}
        style={{ width: `${value}%` }} />
      
    </div>);

}

type PageHeaderProps = {title: string;subtitle?: string;action?: React.ReactNode;};

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-4xl text-ink md:text-5xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>);

}

type SegmentedProps<T extends string> = {
  options: {value: T;label: string;}[];
  value: T;
  onChange: (v: T) => void;
  label: string;
};

export function Segmented<T extends string>({ options, value, onChange, label }: SegmentedProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-lg bg-accent-soft p-1">
      {options.map((o) =>
      <button
        key={o.value}
        role="tab"
        aria-selected={value === o.value}
        onClick={() => onChange(o.value)}
        className={twMerge(
          "h-8 whitespace-nowrap rounded-md px-4 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          value === o.value ? "bg-accent text-ink shadow-sm" : "text-muted hover:text-ink"
        )}>
        
          {o.label}
        </button>
      )}
    </div>);

}
type Tone = "info" | "warning" | "danger" | "success";
const toneClass: Record<Tone, string> = {
  info: "bg-accent-soft text-ink ring-line",
  warning: "bg-warning/10 text-warning ring-warning/40",
  danger: "bg-danger/10 text-danger ring-danger/40",
  success: "bg-success/10 text-success ring-success/40"
};

export function Notice({ tone = "info", children, className, action }: { tone?: Tone; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={twMerge("flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm ring-1", toneClass[tone], className)}>
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

export function Switch({ checked, onChange, labelledBy, label }: { checked: boolean; onChange: (v: boolean) => void; labelledBy?: string; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${checked ? "bg-accent" : "bg-line"}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
  danger
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="dlg-title" className="text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-2 text-sm text-muted">{body}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} autoFocus>Cancel</Button>
          <Button onClick={onConfirm} className={danger ? "bg-danger shadow-none hover:bg-danger/90" : ""}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

/** Highlights the first case-insensitive match of `query` in `text`. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="hl">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
