"use client";

import { motion } from "motion/react";
import { useHydratedReducedMotion } from "@/components/ui/kpi-counter";

/*
 * Stylised dose-response curve for the hero. Purely illustrative: a fixed set of sample points
 * (dose ppm → residual BS&W % vol) drawn as a smooth U, with the spec line and two markers.
 * No domain maths happens here; the numbers are static illustration.
 */

const W = 520;
const H = 340;
const PAD = { l: 52, r: 20, t: 40, b: 44 };
const X_MAX = 60; // ppm
const Y_MAX = 1.6; // % vol

const x = (ppm: number) => PAD.l + (ppm / X_MAX) * (W - PAD.l - PAD.r);
const y = (pct: number) => H - PAD.b - (Math.min(pct, Y_MAX) / Y_MAX) * (H - PAD.t - PAD.b);

// [dose ppm, BS&W % vol]
const SAMPLE: [number, number][] = [
  [3, 1.55], [6, 1.12], [9, 0.8], [12, 0.58], [15, 0.43], [18, 0.34], [22, 0.27], [26, 0.24],
  [30, 0.24], [34, 0.26], [38, 0.31], [42, 0.37], [46, 0.45], [50, 0.54], [54, 0.65], [58, 0.78],
];
const SPEC = 0.5;
const RECOMMENDED = { ppm: 16, pct: 0.4 };
const CURRENT = { ppm: 38, pct: 0.31 };

/** Catmull-Rom → cubic Bézier through the sample points. */
function smoothPath(pts: [number, number][]) {
  const p = pts.map(([d, v]) => [x(d), y(v)] as const);
  let path = `M ${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return path;
}

const CURVE = smoothPath(SAMPLE);
const AREA = `${CURVE} L ${x(SAMPLE[SAMPLE.length - 1][0])} ${y(0)} L ${x(SAMPLE[0][0])} ${y(0)} Z`;
const EASE = [0.22, 1, 0.36, 1] as const;

export function DoseCurve() {
  const reduce = useHydratedReducedMotion();
  const t = (delay: number, duration = 0.6) => (reduce ? { duration: 0 } : { delay, duration, ease: EASE });

  const zones = [
    { from: 0, to: 13, label: "Under-treated" },
    { from: 13, to: 48, label: "Sweet spot" },
    { from: 48, to: X_MAX, label: "Over-treated" },
  ];

  return (
    <figure className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full normal-nums"
        role="img"
        aria-label="Illustrative dose-response curve: residual BS&W falls as dose rises, bottoms out, then rises again when over-treated. The recommended dose of 16 ppm is the lowest that stays under the 0.5 % spec with margin; the current dose is 38 ppm."
      >
        <defs>
          <linearGradient id="curve-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#4C8DFF" />
            <stop offset="0.5" stopColor="#2FD3F5" />
            <stop offset="1" stopColor="#4C8DFF" />
          </linearGradient>
          <linearGradient id="curve-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2FD3F5" stopOpacity="0.16" />
            <stop offset="1" stopColor="#2FD3F5" stopOpacity="0" />
          </linearGradient>
          <clipPath id="plot-clip">
            <rect x={PAD.l} y={PAD.t - 8} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b + 8} />
          </clipPath>
        </defs>

        {/* chart grid: horizontal guides only */}
        {[0, 0.4, 0.8, 1.2, 1.6].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(154,171,196,0.12)" />
            <text x={PAD.l - 10} y={y(v) + 4} textAnchor="end" className="fill-[#8395B2] text-[12px] tabular-nums">
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30, 40, 50, 60].map((d) => (
          <text key={d} x={x(d)} y={H - PAD.b + 20} textAnchor="middle" className="fill-[#8395B2] text-[12px] tabular-nums">
            {d}
          </text>
        ))}
        <text x={W - PAD.r} y={H - 6} textAnchor="end" className="fill-[#9AABC4] text-[12px] font-medium">
          Dose (ppm)
        </text>
        <text x={PAD.l - 10} y={PAD.t - 26} textAnchor="start" className="fill-[#9AABC4] text-[12px] font-medium">
          Residual BS&amp;W (% vol)
        </text>

        {/* zones */}
        {zones.map((z, i) => (
          <motion.g key={z.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(0.9 + i * 0.08)}>
            {z.label === "Sweet spot" ? (
              <rect x={x(z.from)} y={PAD.t} width={x(z.to) - x(z.from)} height={y(0) - PAD.t} fill="rgba(47,211,245,0.05)" />
            ) : null}
            <text
              x={(x(z.from) + x(z.to)) / 2}
              y={PAD.t - 6}
              textAnchor="middle"
              className={z.label === "Sweet spot" ? "fill-[#2FD3F5] text-[12px] font-medium" : "fill-[#8395B2] text-[12px]"}
            >
              {z.label}
            </text>
          </motion.g>
        ))}

        {/* spec line */}
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(0.5)}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(SPEC)} y2={y(SPEC)} stroke="#C9D4E5" strokeOpacity="0.7" strokeDasharray="4 5" />
          <text x={PAD.l + 8} y={y(SPEC) - 8} className="fill-[#C9D4E5] text-[13px] font-medium">
            Spec 0.5 %
          </text>
        </motion.g>

        <g clipPath="url(#plot-clip)">
          <motion.path d={AREA} fill="url(#curve-fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.1, 0.8)} />
          <motion.path
            d={CURVE}
            fill="none"
            stroke="url(#curve-stroke)"
            strokeWidth="2.5"
            strokeLinecap="round"
            initial={{ pathLength: reduce ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduce ? { duration: 0 } : { delay: 0.35, duration: 1.4, ease: EASE }}
          />
        </g>

        {/* current dose */}
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(1.5)}>
          <line x1={x(CURRENT.ppm)} x2={x(CURRENT.ppm)} y1={y(CURRENT.pct)} y2={y(0)} stroke="#9AABC4" strokeOpacity="0.45" strokeDasharray="2 4" />
          <circle cx={x(CURRENT.ppm)} cy={y(CURRENT.pct)} r="5" fill="#0B1526" stroke="#9AABC4" strokeWidth="2" />
          <text x={x(CURRENT.ppm) + 12} y={y(CURRENT.pct) + 26} className="fill-[#9AABC4] text-[13px]">
            Today
          </text>
          <text x={x(CURRENT.ppm) + 12} y={y(CURRENT.pct) + 44} className="fill-[#E6ECF5] text-[15px] font-semibold tabular-nums">
            38 ppm
          </text>
        </motion.g>

        {/* move arrow */}
        <motion.path
          d={`M ${x(CURRENT.ppm) - 4} ${y(CURRENT.pct) - 14} Q ${(x(CURRENT.ppm) + x(RECOMMENDED.ppm)) / 2} ${y(0.95)} ${x(RECOMMENDED.ppm) + 12} ${y(RECOMMENDED.pct) - 16}`}
          stroke="#2FD3F5"
          strokeOpacity="0.6"
          strokeWidth="1.5"
          fill="none"
          markerEnd="url(#arrow)"
          initial={{ pathLength: reduce ? 1 : 0, opacity: reduce ? 1 : 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={reduce ? { duration: 0 } : { delay: 1.8, duration: 0.7, ease: EASE }}
        />
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
            <path d="M 0 0 L 8 4 L 0 8 z" fill="#2FD3F5" fillOpacity="0.8" />
          </marker>
        </defs>

        {/* recommended dose */}
        <motion.g
          initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduce ? { duration: 0 } : { delay: 2.2, type: "spring", stiffness: 260, damping: 18 }}
          style={{ transformOrigin: `${x(RECOMMENDED.ppm)}px ${y(RECOMMENDED.pct)}px` }}
        >
          <line x1={x(RECOMMENDED.ppm)} x2={x(RECOMMENDED.ppm)} y1={y(RECOMMENDED.pct)} y2={y(0)} stroke="#2FD3F5" strokeOpacity="0.5" strokeDasharray="2 4" />
          <circle cx={x(RECOMMENDED.ppm)} cy={y(RECOMMENDED.pct)} r="11" fill="#2FD3F5" fillOpacity="0.14" />
          <circle cx={x(RECOMMENDED.ppm)} cy={y(RECOMMENDED.pct)} r="5.5" fill="#2FD3F5" stroke="#0B1526" strokeWidth="2" />
          <text x={x(RECOMMENDED.ppm) - 14} y={y(RECOMMENDED.pct) + 26} textAnchor="end" className="fill-[#9AABC4] text-[13px]">
            Recommended
          </text>
          <text x={x(RECOMMENDED.ppm) - 14} y={y(RECOMMENDED.pct) + 44} textAnchor="end" className="fill-[#2FD3F5] text-[15px] font-semibold tabular-nums">
            16 ppm
          </text>
        </motion.g>
      </svg>
    </figure>
  );
}
