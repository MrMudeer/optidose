"use client";

/**
 * KPI counter. Adapted from 21st.dev "Kpi Counter" (PrequelUI Animate, MIT,
 * https://prequeluianimate.terravidhal.me), restyled to DESIGN.md: white glass
 * card, status-coloured icon tile, count-up figure, share bar as the trend cue.
 */

import * as React from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

const subscribe = () => () => {};

/** Reduced-motion preference that is identical on server and first client render. */
export function useHydratedReducedMotion() {
  const reduce = useReducedMotion() ?? false;
  const mounted = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? reduce : false;
}

export type KpiCounterProps = React.ComponentProps<"div"> & {
  label: string;
  value: number;
  /** Small text after the number, e.g. "of 7". */
  suffix?: string;
  /** Small text before the number, e.g. "KD". */
  prefix?: string;
  /** One quiet line under the figure. */
  hint?: React.ReactNode;
  /** Shown top right instead of the caption, e.g. a confidence badge. */
  badge?: React.ReactNode;
  decimals?: number;
  icon?: React.ReactNode;
  /** Status colour for the icon tile and the progress bar. */
  accent?: string;
  /** 0–100, drawn as a thin bar under the figure. */
  progress?: number;
  progressLabel?: string;
  /** Right-aligned caption next to the icon, e.g. "43 % of points". */
  caption?: string;
  loading?: boolean;
  duration?: number;
};

export function KpiCounter({
  label,
  value,
  suffix,
  prefix,
  hint,
  badge,
  decimals = 0,
  icon,
  accent = "var(--primary)",
  progress,
  progressLabel = "Share",
  caption,
  loading = false,
  duration = 1.1,
  className,
  ...props
}: KpiCounterProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useHydratedReducedMotion();
  const fmt = React.useMemo(
    () => new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    [decimals],
  );
  const animated = useMotionValue(0);
  const shown = useTransform(animated, (v) => fmt.format(v));

  React.useEffect(() => {
    if (loading) return;
    if (reduce) {
      animated.jump(value);
      return;
    }
    if (!seen) return;
    const c = animate(animated, value, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [animated, duration, loading, reduce, seen, value]);

  const safe = progress === undefined ? undefined : Math.min(100, Math.max(0, progress));

  if (loading) {
    return (
      <div ref={ref} aria-busy="true" className={cn("glass flex flex-col gap-4 rounded-2xl p-5", className)} {...props}>
        <div className="flex items-start justify-between">
          <span className="skeleton block size-10 rounded-xl" />
          <span className="skeleton block h-3 w-20 rounded" />
        </div>
        <span className="skeleton block h-3.5 w-24 rounded" />
        <span className="skeleton block h-9 w-28 rounded-lg" />
        <span className="skeleton block h-1.5 w-full rounded-full" />
      </div>
    );
  }

  return (
    <div ref={ref} className={cn("glass flex flex-col rounded-2xl p-5", className)} {...props}>
      <div className="flex items-start justify-between gap-3">
        {icon ? (
          <span
            className="flex size-10 items-center justify-center rounded-xl"
            style={{ background: `color-mix(in srgb, ${accent} 9%, transparent)`, color: accent }}
            aria-hidden
          >
            {icon}
          </span>
        ) : null}
        {badge ?? (caption ? <span className="text-xs font-medium tabular-nums text-muted-foreground">{caption}</span> : null)}
      </div>
      <span className="mt-4 text-[13px] font-medium text-muted-foreground">{label}</span>
      <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-[28px] font-semibold leading-9 tracking-[-0.02em]">
        {prefix ? <span className="text-sm font-medium tracking-normal text-muted-foreground">{prefix}</span> : null}
        <motion.span className="tabular-nums" aria-hidden>
          {shown}
        </motion.span>
        <span className="sr-only">{fmt.format(value)}</span>
        {suffix ? <span className="text-sm font-medium tracking-normal text-muted-foreground">{suffix}</span> : null}
      </span>
      {hint ? <p className="mt-2 text-xs leading-[18px] text-muted-foreground text-pretty">{hint}</p> : null}
      {safe !== undefined ? (
        <span
          role="progressbar"
          aria-label={progressLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(safe)}
          className="mt-3 block h-1.5 w-full overflow-hidden rounded-full bg-surface-overlay"
        >
          <motion.span
            className="block h-full rounded-full"
            style={{ background: accent }}
            initial={{ width: 0 }}
            animate={{ width: seen || reduce ? `${safe}%` : 0 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 160, damping: 26, delay: 0.15 }}
          />
        </span>
      ) : null}
    </div>
  );
}

export default KpiCounter;
