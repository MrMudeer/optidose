"use client";

/**
 * Partition bar. Adapted from 21st.dev "Partition Bar" (8starlabs): proportional segments of a
 * whole with a title and value under each one. Restyled to DESIGN.md; segments grow in on load
 * (instant with reduced motion via the app's MotionConfig).
 */

import type { ReactNode } from "react";
import { motion } from "motion/react";

export type PartitionSegment = { key: string; value: number; color: string; title: ReactNode; detail: ReactNode };

export function PartitionBar({ segments }: { segments: PartitionSegment[] }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const shown = segments.filter((s) => s.value > 0);
  return (
    <ul className="flex w-full gap-1.5">
      {shown.map((s, i) => {
        const pct = total > 0 ? (s.value / total) * 100 : 0;
        return (
          <li key={s.key} className="flex min-w-0 flex-col" style={{ flexBasis: `${pct}%`, flexGrow: 0, flexShrink: 0 }}>
            <motion.div
              className="h-3 w-full origin-left rounded-full"
              style={{ background: s.color }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 + i * 0.12 }}
              aria-hidden
            />
            <div className="mt-3 flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold tabular-nums">{s.title}</span>
              <span className="text-xs text-muted-foreground">{s.detail}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default PartitionBar;
