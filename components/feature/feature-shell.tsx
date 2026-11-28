import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page title row used by every page. */
export function PageHeader({ title, purpose, actions }: { title: string; purpose: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div className="space-y-1.5">
        <h1 className="text-[28px] leading-9 font-semibold tracking-[-0.02em] text-balance">{title}</h1>
        <p className="text-sm leading-[22px] text-muted-foreground max-w-[68ch] text-pretty">{purpose}</p>
      </div>
      {actions ? <div className="flex gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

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
    <div className="space-y-8">
      <PageHeader title={title} purpose={purpose} actions={actions} />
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
    <section className={cn("glass glass-edge rounded-2xl p-6", className)}>
      <header className="mb-6 flex items-center justify-between gap-3 min-h-8">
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

/** KPI card (21st "Stat Card" structure, restyled to DESIGN.md 5.1). */
export function StatCard({
  label,
  value,
  unit,
  caption,
  badge,
  hero,
  children,
  className,
}: {
  label: string;
  value: string;
  unit?: string;
  caption?: ReactNode;
  badge?: ReactNode;
  hero?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("glass rounded-2xl p-6 min-w-0 flex flex-col overflow-hidden", className)}>
      <div className="flex items-start justify-between gap-3 min-h-6">
        <h2 className="text-[13px] font-medium leading-6 text-muted-foreground">{label}</h2>
        {badge}
      </div>
      <div
        className={cn(
          "mt-3 flex flex-wrap items-baseline gap-x-2 font-semibold tracking-[-0.02em] tabular-nums",
          hero ? "text-[44px] leading-[48px]" : "text-[32px] leading-9",
        )}
      >
        <span>{value}</span>
        {unit ? <span className="text-sm font-medium tracking-normal text-muted-foreground">{unit}</span> : null}
      </div>
      {caption ? <p className="mt-2 text-xs leading-[18px] text-muted-foreground text-pretty">{caption}</p> : null}
      {children ? <div className="mt-auto pt-5">{children}</div> : null}
    </section>
  );
}

/** Where a dose sits against its validated band: band shaded blue, marker at the dose. */
export function BandGauge({ doseppm, band, tone }: { doseppm: number; band: { minppm: number; maxppm: number }; tone: Tone }) {
  const max = Math.max(band.maxppm * 1.5, doseppm * 1.12);
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  return (
    <div aria-hidden className="pt-6 pb-1">
      <div className="relative h-2 rounded-full bg-surface-raised">
        <div
          className="absolute -inset-y-1 rounded-full bg-primary/35 ring-1 ring-primary/60"
          style={{ left: pct(band.minppm), width: `calc(${pct(band.maxppm)} - ${pct(band.minppm)})` }}
        />
        <div className="absolute -top-1.5 -translate-x-1/2" style={{ left: pct(doseppm) }}>
          <div className={cn("size-5 rounded-full border-[3px] border-card", TONE_BG[tone])} />
        </div>
        <div
          className="absolute -top-6 -translate-x-1/2 text-xs font-medium text-primary-hover whitespace-nowrap"
          style={{ left: `calc((${pct(band.minppm)} + ${pct(band.maxppm)}) / 2)` }}
        >
          Band {band.minppm}–{band.maxppm} ppm
        </div>
      </div>
      <div className="mt-2 flex justify-between text-xs text-tertiary">
        <span>0 ppm</span>
        <span>{Math.round(max)} ppm</span>
      </div>
    </div>
  );
}

/** Quality bar: value vs spec limit, with the aim (safety margin) and spec marked (DESIGN.md 5.1 spec meter). */
export function QualityBar({
  name,
  value,
  unit,
  specText,
  aimText,
  numeric,
  spec,
  target,
  tone,
  badge,
}: {
  name: string;
  value: string;
  unit: string;
  specText: string;
  aimText: string;
  numeric: number;
  spec: number;
  target: number;
  tone: Tone;
  badge: ReactNode;
}) {
  // Spec limit sits at 80 % of the track so off-spec values still show.
  const scaleMax = spec / 0.8;
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / scaleMax) * 100))}%`;
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="text-sm font-medium">{name}</span>
          <span className="text-xl leading-7 font-medium tracking-[-0.01em] tabular-nums">
            {value} <span className="text-sm text-muted-foreground font-medium tracking-normal">{unit}</span>
          </span>
        </div>
        {badge}
      </div>
      <div className="relative h-2 rounded-full bg-surface-raised" aria-hidden>
        <div className={cn("h-2 rounded-full", TONE_BG[tone])} style={{ width: pct(numeric) }} />
        <div className="absolute -top-1 h-4 w-px bg-muted-foreground/70" style={{ left: pct(target) }} />
        <div className="absolute -top-1.5 h-5 w-0.5 rounded-full bg-chart-spec" style={{ left: pct(spec) }} />
      </div>
      <div className="relative h-4 text-xs text-muted-foreground" aria-hidden>
        <span className="absolute -translate-x-full pr-2 whitespace-nowrap" style={{ left: pct(target) }}>
          Aim {aimText}
        </span>
        <span className="absolute pl-2 whitespace-nowrap text-foreground/80" style={{ left: pct(spec) }}>
          Spec {specText}
        </span>
      </div>
      <p className="sr-only">
        {name} {value} {unit}, spec {specText}, aim {aimText}.
      </p>
    </div>
  );
}
