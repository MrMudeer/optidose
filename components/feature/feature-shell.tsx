import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page frame for every feature (DESIGN.md 5.4): title row, then input panel 5/12 | output panel 7/12. */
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.015em]">{title}</h1>
          <p className="text-sm leading-[22px] text-muted-foreground max-w-3xl">{purpose}</p>
        </div>
        {actions ? <div className="flex gap-2 shrink-0">{actions}</div> : null}
      </div>
      <div className="grid gap-6 lg:grid-cols-12 items-start">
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
    <section className={cn("rounded-xl bg-card p-6", className)}>
      <header className="mb-5 flex items-center justify-between gap-3 min-h-6">
        <h2 className="text-[15px] font-semibold leading-[22px] tracking-[-0.005em]">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** KPI group: one raised block, cells split by hairlines (DESIGN.md 5.1). */
export function KeyFigureGroup({ children }: { children: ReactNode }) {
  return (
    <div className="grid rounded-xl bg-surface-raised divide-y divide-border sm:grid-cols-3 sm:divide-y-0 sm:divide-x lg:grid-cols-1 lg:divide-x-0 lg:divide-y xl:grid-cols-3 xl:divide-y-0 xl:divide-x">
      {children}
    </div>
  );
}

export function KeyFigure({
  label,
  value,
  unit,
  hint,
  badge,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="p-5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[13px] font-medium text-muted-foreground">{label}</div>
        {badge}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 text-[32px] leading-9 font-semibold tracking-[-0.02em] tabular-nums break-words">
        <span>{value}</span>
        {unit ? <span className="text-sm font-medium tracking-normal text-muted-foreground">{unit}</span> : null}
      </div>
      {hint ? <div className="mt-2 text-xs leading-4 text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

export type Tone = "on-target" | "overdosed" | "underdosed" | "overtreat" | "neutral";

const TONE_TEXT: Record<Tone, string> = {
  "on-target": "text-on-target",
  overdosed: "text-overdosed",
  underdosed: "text-underdosed",
  overtreat: "text-overtreat",
  neutral: "text-neutral",
};
const TONE_BG: Record<Tone, string> = {
  "on-target": "bg-on-target",
  overdosed: "bg-overdosed",
  underdosed: "bg-underdosed",
  overtreat: "bg-overtreat",
  neutral: "bg-neutral",
};

/** Pill with a dot and the status word written out (DESIGN.md 5.2). */
export function StatusBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium whitespace-nowrap isolate",
        TONE_TEXT[tone],
      )}
    >
      <span className={cn("absolute inset-0 -z-10 rounded-full opacity-[0.12]", TONE_BG[tone])} aria-hidden />
      <span className={cn("size-1.5 rounded-full", TONE_BG[tone])} aria-hidden />
      {children}
    </span>
  );
}

/** Thin meter: value as a share of the spec limit, with a tick at the limit (DESIGN.md 5.1). */
export function SpecMeter({ value, spec, tone }: { value: number; spec: number; tone: Tone }) {
  // Scale so the spec limit sits at 80 % of the track, leaving room to show off-spec values.
  const scaleMax = spec / 0.8;
  const fillPct = Math.max(0, Math.min(100, (value / scaleMax) * 100));
  return (
    <div className="relative h-1 w-full rounded-full bg-background" aria-hidden>
      <div className={cn("h-1 rounded-full", TONE_BG[tone])} style={{ width: `${fillPct}%` }} />
      <div className="absolute top-[-3px] h-2.5 w-px bg-chart-spec" style={{ left: "80%" }} />
    </div>
  );
}

export function EmptyOutput({ children }: { children: ReactNode }) {
  return <div className="rounded-lg bg-surface-raised p-6 text-sm text-muted-foreground">{children}</div>;
}
