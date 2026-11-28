"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowRight, CircleCheck, Gauge, LayoutDashboard, Wallet, type LucideIcon } from "lucide-react";
import { CountUp } from "@/components/motion/primitives";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { trendFor, TREND_LABEL, type TrendStatus } from "@/lib/domain/trend";
import { MONITOR_POINTS } from "@/lib/monitor";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const grid = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

function FeatureCard({
  href,
  icon: Icon,
  title,
  line,
  cta,
  className,
  wide = false,
  children,
}: {
  wide?: boolean;
  href: string;
  icon: LucideIcon;
  title: string;
  line: string;
  cta: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.div variants={item} className={cn("h-full", className)}>
      <Link
        href={href}
        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white p-6 shadow-[0_1px_2px_rgba(15,27,45,0.04),0_8px_24px_-14px_rgba(15,27,45,0.1)] transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_2px_4px_rgba(15,27,45,0.04),0_22px_44px_-20px_rgba(14,116,144,0.38)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-7"
      >
        {/* soft cyan wash that fades in on hover */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-[radial-gradient(closest-side,rgba(14,116,144,0.10),transparent)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        />
        <div className={cn("relative flex h-full flex-col", wide && "lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10")}>
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary ring-1 ring-inset ring-primary/15">
                <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <h3 className="text-[17px] font-semibold tracking-[-0.01em]">{title}</h3>
            </div>
            <p className="mt-3 max-w-[44ch] text-[15px] leading-6 text-muted-foreground">{line}</p>
            {wide ? <Cta label={cta} className="mt-6 hidden lg:inline-flex" /> : null}
          </div>
          <div className={cn("mt-6 flex-1", wide && "lg:mt-0")}>{children}</div>
          <Cta label={cta} className={cn("mt-6", wide && "lg:hidden")} />
        </div>
      </Link>
    </motion.div>
  );
}

function Cta({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold text-primary", className)}>
      {label}
      <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden />
    </span>
  );
}

function Tag() {
  return <span className="text-[11px] font-medium text-tertiary">Illustrative data</span>;
}

/** Today's readings → dose and pump setting, as a compact readout. */
function AdvisorPreview() {
  const readings = [
    ["BS&W", "0.62", "% vol"],
    ["Salt", "14", "PTB"],
    ["Wet crude", "40,000", "bbl/day"],
  ];
  return (
    <div className="rounded-xl bg-surface-raised p-4 ring-1 ring-inset ring-border">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">Today&apos;s readings</span>
        <Tag />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        {readings.map(([k, v, u]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">
              {v} <span className="text-xs font-medium text-muted-foreground">{u}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-inset ring-primary/20">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
          <ArrowRight className="size-4" aria-hidden />
        </span>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
          <span className="text-sm text-muted-foreground">
            Dose <span className="text-lg font-semibold text-foreground tabular-nums"><CountUp value={16} /></span> ppm
          </span>
          <span className="text-sm text-muted-foreground">
            Pump <span className="text-lg font-semibold text-foreground tabular-nums"><CountUp value={4.2} decimals={1} /></span> L/h
          </span>
        </div>
      </div>
      <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-on-target" aria-hidden />
        Expected BS&amp;W 0.40 % and salt 7 PTB: inside spec (0.5 % and 10 PTB) with margin.
      </p>
    </div>
  );
}

// Same data and trend rules as the Performance Monitor, so the counts match it.
const POINT_STATUS: TrendStatus[] = MONITOR_POINTS.map((m) => trendFor(m.history.results, DEFAULT_SPEC)?.status ?? "stable");
const DOT_POS = [
  [14, 30], [26, 58], [38, 22], [47, 70], [58, 40], [66, 64], [76, 28], [86, 54], [20, 80], [72, 82],
  [32, 42], [52, 20], [84, 78], [8, 60],
];
const ORDER: TrendStatus[] = ["improving", "stable", "getting_worse", "off_spec"];
const STATUS_COLOR: Record<TrendStatus, string> = {
  improving: "#15803D",
  stable: "#2563EB",
  getting_worse: "#B45309",
  off_spec: "#DC2626",
};

/** Injection points as status dots on a field panel. */
function MonitorPreview() {
  return (
    <div className="rounded-xl bg-surface-raised p-4 ring-1 ring-inset ring-border">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{POINT_STATUS.length} injection points</span>
        <Tag />
      </div>
      <div className="relative mt-3 h-[132px] overflow-hidden rounded-lg bg-[radial-gradient(120%_90%_at_30%_20%,#EAF3F7,#F5F7FA)] ring-1 ring-inset ring-border">
        {POINT_STATUS.map((s, i) => {
          const [left, top] = DOT_POS[i % DOT_POS.length];
          return (
            <span
              key={i}
              className={cn("absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white", s === "off_spec" && "home-ping")}
              style={{ left: `${left}%`, top: `${top}%`, background: STATUS_COLOR[s], ["--ping" as string]: STATUS_COLOR[s] }}
            />
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {ORDER.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: STATUS_COLOR[k] }} aria-hidden />
            {TREND_LABEL[k]} <span className="font-semibold text-foreground tabular-nums">{POINT_STATUS.filter((x) => x === k).length}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PRODUCTS = [
  { name: "Product A", perL: "1.20", per1k: 5.1 },
  { name: "Product B", perL: "1.45", per1k: 3.8, best: true },
  { name: "Product C", perL: "0.95", per1k: 4.6 },
];

/** Cost per 1,000 bbl treated to spec, not price per litre. */
function CostPreview() {
  const max = Math.max(...PRODUCTS.map((p) => p.per1k));
  return (
    <div className="rounded-xl bg-surface-raised p-4 ring-1 ring-inset ring-border">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-muted-foreground">KD per 1,000 bbl treated to spec</span>
        <Tag />
      </div>
      <ul className="mt-4 space-y-3">
        {PRODUCTS.map((p, i) => (
          <li key={p.name} className="grid grid-cols-[84px_1fr_auto] items-center gap-3 text-sm">
            <span className={cn("font-medium", p.best ? "text-foreground" : "text-muted-foreground")}>{p.name}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-surface-overlay">
              <motion.span
                className={cn("block h-full rounded-full", p.best ? "bg-primary" : "bg-[#94A3B8]")}
                initial={{ width: 0 }}
                whileInView={{ width: `${(p.per1k / max) * 100}%` }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: 0.2 + i * 0.1, duration: 0.9, ease: EASE }}
              />
            </span>
            <span className="w-12 text-right font-semibold tabular-nums">
              <CountUp value={p.per1k} decimals={1} />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground">
        <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-on-target" aria-hidden />
        All three meet BS&amp;W and salt spec. Product B costs most per litre (KD 1.45) but least to treat.
      </p>
    </div>
  );
}

export function Features() {
  return (
    <section aria-labelledby="features-title">
      <h2 id="features-title" className="sr-only">
        What OPTIDOSE does
      </h2>
      <motion.div
        className="grid gap-5 lg:grid-cols-12"
        variants={grid}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
      >
        <FeatureCard
          className="lg:col-span-7"
          href="/dose-advisor"
          icon={Gauge}
          title="Dose Advisor"
          line="Enter today's readings, get the optimal dose and pump setting."
          cta="Open Dose Advisor"
        >
          <AdvisorPreview />
        </FeatureCard>
        <FeatureCard
          className="lg:col-span-5"
          href="/monitor"
          icon={LayoutDashboard}
          title="Performance Monitor"
          line="See every injection point on the map: improving, stable or getting worse."
          cta="Open Field Monitor"
        >
          <MonitorPreview />
        </FeatureCard>
        <FeatureCard
          className="lg:col-span-12"
          wide
          href="/cost"
          icon={Wallet}
          title="Cost Intelligence"
          line="Cost per barrel treated, savings, and which product is really cheapest."
          cta="Open Cost Intelligence"
        >
          <CostPreview />
        </FeatureCard>
      </motion.div>
    </section>
  );
}
