"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { PageHeader } from "@/components/feature/feature-shell";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import {
  comparePeriods,
  ruleVerdict,
  severity,
  trendFor,
  TREND_LABEL,
  type ComparisonMode,
  type TrendStatus,
} from "@/lib/domain/trend";
import { fmtNum } from "@/lib/format";
import { MONITOR_POINTS } from "@/lib/monitor";
import { cn } from "@/lib/utils";

const PointsMap = dynamic(() => import("@/components/monitor/points-map").then((m) => m.PointsMap), {
  ssr: false,
  loading: () => <div className="h-[440px] w-full rounded-xl bg-[#E8EAED]" aria-hidden />,
});

const STATUS_COLOR: Record<TrendStatus, string> = {
  // Deep enough for white text/icons at 4.5:1 or better.
  improving: "#15803D",
  stable: "#2563EB",
  getting_worse: "#B45309",
  off_spec: "#DC2626",
};
const ORDER: TrendStatus[] = ["off_spec", "getting_worse", "stable", "improving"];

const ROWS = MONITOR_POINTS.map((m) => ({ ...m, trend: trendFor(m.history.results, DEFAULT_SPEC)! })).sort(
  (a, b) => severity(b.trend, DEFAULT_SPEC) - severity(a.trend, DEFAULT_SPEC),
);

const chartConfig = { bswPct: { label: "BS&W", color: "var(--chart-1)" } } satisfies ChartConfig;

function Dot({ status }: { status: TrendStatus }) {
  return <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: STATUS_COLOR[status] }} aria-hidden />;
}

export function MonitorClient() {
  const [selectedId, setSelectedId] = useState<string>(ROWS[0].point.id);
  const [mode, setMode] = useState<ComparisonMode>("dose_change");
  const [analysis, setAnalysis] = useState<{ key: string; source: "ai" | "rules"; text: string } | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const sel = ROWS.find((r) => r.point.id === selectedId) ?? ROWS[0];
  const cmp = comparePeriods(sel.history.results, mode, sel.history.doseChangeDate, sel.flowBblPerDay, sel.priceKdPerL);
  const key = `${sel.point.id}|${mode}`;
  const shown = analysis && analysis.key === key ? analysis : null;

  async function analyse() {
    setLoadingKey(key);
    const fallback = ruleVerdict(sel.trend, cmp, DEFAULT_SPEC, sel.history.doseChangeNote);
    try {
      const res = await fetch("/api/analyse-point", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pointId: sel.point.id, mode }),
      });
      const data = (await res.json()) as { source?: "ai" | "rules"; text?: string };
      setAnalysis(
        res.ok && data.text
          ? { key, source: data.source ?? "rules", text: data.text }
          : { key, source: "rules", text: fallback },
      );
    } catch {
      setAnalysis({ key, source: "rules", text: fallback });
    } finally {
      setLoadingKey((k) => (k === key ? null : k));
    }
  }

  const counts = Object.fromEntries(ORDER.map((s) => [s, ROWS.filter((r) => r.trend.status === s).length])) as Record<TrendStatus, number>;
  const attention = ROWS.filter((r) => r.trend.status === "off_spec" || r.trend.status === "getting_worse");

  const tableRows: { label: string; d: number; unit: string; get: (p: NonNullable<typeof cmp.before>) => number }[] = [
    { label: "BS&W", d: 2, unit: "% vol", get: (p) => p.bswPct },
    { label: "Salt", d: 1, unit: "PTB", get: (p) => p.saltPtb },
    { label: "Oil in water", d: 0, unit: "ppm", get: (p) => p.oilInWaterppm },
    { label: "Dose", d: 1, unit: "ppm", get: (p) => p.doseppm },
    { label: "Chemical cost", d: 0, unit: "KD/day", get: (p) => p.costKdPerDay },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Monitor"
        purpose="How every injection point is doing over the last 6 weeks of lab results. Click a point on the map to compare before and after, and get an AI analysis."
      />

      <section aria-label="Status counts" className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {ORDER.map((s) => (
          <div key={s} className="glass rounded-2xl p-5">
            <div className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <Dot status={s} />
              {TREND_LABEL[s]}
            </div>
            <div className="mt-2 text-[32px] leading-9 font-semibold tabular-nums">
              {counts[s]} <span className="text-sm font-medium text-muted-foreground">of {ROWS.length}</span>
            </div>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6 min-w-0">
          <section className="glass rounded-2xl p-3">
            <PointsMap
              points={ROWS.map((r) => ({
                id: r.point.id,
                name: r.point.name,
                lat: r.history.lat,
                lng: r.history.lng,
                color: STATUS_COLOR[r.trend.status],
                label: TREND_LABEL[r.trend.status],
              }))}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <ul className="flex flex-wrap gap-x-5 gap-y-1 px-3 pt-3 pb-1 text-xs text-muted-foreground" aria-label="Map legend">
              {ORDER.map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <Dot status={s} />
                  {TREND_LABEL[s]}
                </li>
              ))}
            </ul>
          </section>

          <section className="glass rounded-2xl p-6">
            <h2 className="text-[15px] font-semibold">Needs attention</h2>
            <p className="mt-1 text-xs text-muted-foreground">Off spec or getting worse, worst first. Select a point to open it.</p>
            <ul className="mt-3 divide-y divide-border">
              {(attention.length ? attention : ROWS).map((r) => (
                <li key={r.point.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(r.point.id)}
                    className={cn(
                      "grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-0.5 rounded-lg px-2 py-3 text-left text-sm hover:bg-surface-raised sm:grid-cols-[auto_1fr_auto_7rem]",
                      r.point.id === selectedId && "bg-primary-soft",
                    )}
                  >
                    <Dot status={r.trend.status} />
                    <span className="min-w-0 font-medium">{r.point.name}</span>
                    <span
                      className="text-right text-xs font-medium sm:order-last"
                      style={{ color: STATUS_COLOR[r.trend.status] }}
                    >
                      {TREND_LABEL[r.trend.status]}
                    </span>
                    <span className="col-start-2 col-span-2 tabular-nums text-xs text-muted-foreground sm:col-start-auto sm:col-span-1 sm:text-sm sm:text-right">
                      BS&amp;W {fmtNum(r.trend.latest.bswPct, 2)} % · salt {fmtNum(r.trend.latest.saltPtb, 1)} PTB
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="lg:col-span-5 min-w-0 glass rounded-2xl p-6 space-y-6" aria-label="Selected point">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-semibold">{sel.point.name}</h2>
              <p className="text-xs text-muted-foreground">
                Last dose change {sel.history.doseChangeDate}: {sel.history.doseChangeNote}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 h-7 text-xs font-semibold text-white" style={{ background: STATUS_COLOR[sel.trend.status] }}>
              {TREND_LABEL[sel.trend.status]}
            </span>
          </div>

          <div>
            <h3 className="text-[13px] font-semibold">BS&amp;W history (% vol)</h3>
            <ChartContainer config={chartConfig} className="mt-2 aspect-auto h-52 w-full">
              <LineChart data={sel.history.results} margin={{ top: 16, right: 48, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tickFormatter={(d: string) => d.slice(5)} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} width={40} domain={[0, (max: number) => Math.max(0.6, Math.ceil(max * 10) / 10)]} fontSize={11} />
                <ReferenceLine y={DEFAULT_SPEC.bswSpecPct} stroke="#DC2626" strokeDasharray="4 4" label={{ value: "Spec", position: "right", fontSize: 11, fill: "#DC2626" }} />
                <ReferenceLine x={sel.history.doseChangeDate} stroke="var(--tertiary)" strokeDasharray="3 3" label={{ value: "Dose change", position: "insideTopLeft", fontSize: 11 }} />
                <ChartTooltip
                  cursor={false}
                  content={({ payload }) => {
                    const p = payload?.[0]?.payload as (typeof sel.history.results)[number] | undefined;
                    if (!p) return null;
                    return (
                      <div className="rounded-lg bg-card px-3 py-2 text-xs shadow-lg ring-1 ring-border tabular-nums">
                        {p.date} · BS&amp;W {fmtNum(p.bswPct, 2)} % · salt {fmtNum(p.saltPtb, 1)} PTB · {fmtNum(p.doseppm, 1)} ppm
                      </div>
                    );
                  }}
                />
                <Line dataKey="bswPct" type="linear" stroke="var(--color-bswPct)" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
              </LineChart>
            </ChartContainer>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold">Before vs after</h3>
              <div role="tablist" aria-label="Comparison period" className="inline-flex rounded-lg bg-surface-raised p-1 text-xs">
                {(
                  [
                    ["dose_change", "Dose change"],
                    ["two_weeks", "Last 2 weeks"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={cn("h-7 rounded-md px-3 font-medium text-muted-foreground", mode === m && "bg-card text-foreground shadow-sm")}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <table className="mt-3 w-full text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="h-8 text-left font-medium">Average</th>
                  <th className="h-8 text-right font-medium">{cmp.labels[0]}</th>
                  <th className="h-8 text-right font-medium">{cmp.labels[1]}</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.label} className="border-b border-border h-9">
                    <td className="font-medium">{row.label}</td>
                    <td className="text-right">{cmp.before ? `${fmtNum(row.get(cmp.before), row.d)} ${row.unit}` : "–"}</td>
                    <td className="text-right">{cmp.after ? `${fmtNum(row.get(cmp.after), row.d)} ${row.unit}` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">
              Spec: BS&amp;W &lt; {fmtNum(DEFAULT_SPEC.bswSpecPct, 2)} % vol, salt &lt; {fmtNum(DEFAULT_SPEC.saltSpecPtb, 0)} PTB.
            </p>
          </div>

          <div className="rounded-xl ring-1 ring-border p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold">
                <Sparkles className="size-4 text-primary" aria-hidden />
                AI analysis
              </h3>
              <Button onClick={() => void analyse()} disabled={loadingKey === key} className="h-9 rounded-lg px-4 hover:bg-primary-hover">
                {loadingKey === key ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                Analyse
              </Button>
            </div>
            <div aria-live="polite">
              {shown ? (
                <p className="text-sm leading-[22px] text-pretty">{shown.text}</p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Click Analyse for a short read of what is happening, the likely reason and what to do next.
                </p>
              )}
            </div>
          </div>

          <Link
            href={`/dose-advisor?point=${encodeURIComponent(sel.point.id)}`}
            className={cn(buttonVariants({ variant: "secondary" }), "h-10 w-full rounded-lg bg-surface-raised hover:bg-surface-overlay")}
          >
            Recommend a dose for this point
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      </div>
    </div>
  );
}
