import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page frame for every feature: title, purpose, actions; then input panel (left) and output panel (right). */
export function FeatureShell({
  title,
  purpose,
  actions,
  input,
  output,
}: {
  title: string;
  purpose: string;
  actions?: ReactNode;
  input: ReactNode;
  output: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground max-w-3xl">{purpose}</p>
        </div>
        {actions ? <div className="flex gap-2 shrink-0">{actions}</div> : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5">{input}</div>
        <div className="lg:col-span-7">{output}</div>
      </div>
    </div>
  );
}

export function Panel({
  title,
  children,
  className,
  aside,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <section className={cn("rounded-sm border border-border bg-card", className)}>
      <header className="flex items-center justify-between gap-2 border-b border-border px-4 h-10">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{title}</h2>
        {aside}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function KeyFigure({
  label,
  value,
  unit,
  tone = "default",
  hint,
}: {
  label: string;
  value: string;
  unit?: string;
  tone?: "default" | "ok" | "warn" | "bad" | "primary";
  hint?: ReactNode;
}) {
  const toneClass = {
    default: "text-foreground",
    ok: "text-ok",
    warn: "text-warn",
    bad: "text-bad",
    primary: "text-primary",
  }[tone];
  return (
    <div className="rounded-sm border border-border bg-background/40 p-3 min-w-0">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("mt-1 font-mono tabular-nums text-[28px] leading-tight font-medium truncate", toneClass)}>
        {value}
        {unit ? <span className="ml-1 text-sm text-muted-foreground font-normal">{unit}</span> : null}
      </div>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

export type Tone = "ok" | "warn" | "bad" | "muted";

export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  const toneClass = {
    ok: "border-ok text-ok",
    warn: "border-warn text-warn",
    bad: "border-bad text-bad",
    muted: "border-muted-foreground text-muted-foreground",
  }[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em]",
        toneClass,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyOutput({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sm border border-dashed border-border p-6 text-sm text-muted-foreground">{children}</div>
  );
}
