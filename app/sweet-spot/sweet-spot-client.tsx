"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Info, Plus, RotateCcw, Trash2 } from "lucide-react";
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, Scatter, XAxis, YAxis } from "recharts";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Label } from "@/components/ui/label";
import { EmptyOutput, FeatureShell, Panel, QualityBar, StatusBadge } from "@/components/feature/feature-shell";
import { NumberField, parseNumber } from "@/components/feature/number-field";
import { Notice, StepBar } from "@/components/workflow/step-bar";
import { assessQuality } from "@/lib/domain/quality";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { findSweetSpot, validateHistoryRows, type HistoryRow } from "@/lib/domain/sweet-spot";
import { fmtNum } from "@/lib/format";
import { currentFor, DEFAULT_POINT_ID, historyFor, POINTS, resolvePoint, type Point } from "@/lib/points";

type RowFields = { dose: string; bsw: string; salt: string };
type Ctx = { current: string; flow: string; price: string };

function rowsFor(point: Point): RowFields[] {
  return historyFor(point.id).rows.map((r) => ({ dose: String(r.doseppm), bsw: String(r.bswPct), salt: String(r.saltPtb) }));
}
function ctxFor(point: Point): Ctx {
  const c = currentFor(point);
  return { current: fmtNum(c.doseppm, 1), flow: fmtNum(c.flowBblPerDay, 0), price: String(c.priceKdPerL) };
}

const QUALITY_TONE = { ok: "on-target", marginal: "neutral", off: "overdosed" } as const;
const QUALITY_LABEL = { ok: "In spec", marginal: "Near limit", off: "Off spec" } as const;

const chartConfig = {
  meanBswPct: { label: "BS&W (mean per dose)", color: "var(--chart-1)" },
  bswPct: { label: "BS&W (lab result)", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function SweetSpotClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [initial] = useState(() => resolvePoint(searchParams.get("point")));
  const [pointId, setPointId] = useState(initial.point.id);
  const [rows, setRows] = useState<RowFields[]>(() => rowsFor(initial.point));
  const [ctx, setCtx] = useState<Ctx>(() => ctxFor(initial.point));
  const [unknownNotice, setUnknownNotice] = useState(initial.unknown);
  const point = POINTS.find((p) => p.id === pointId) ?? POINTS[0];
  const history = historyFor(point.id);

  const selectPoint = (p: Point) => {
    setPointId(p.id);
    setRows(rowsFor(p));
    setCtx(ctxFor(p));
    setUnknownNotice(false);
    router.replace(`${pathname}?point=${encodeURIComponent(p.id)}`, { scroll: false });
  };
  const loadSample = () => selectPoint(POINTS.find((p) => p.id === DEFAULT_POINT_ID)!);

  const setRow = (i: number, k: keyof RowFields, v: string) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  const computed = (() => {
    const used = rows
      .map((r, index) => ({ r, index }))
      .filter(({ r }) => r.dose.trim() || r.bsw.trim() || r.salt.trim());
    const parsed: HistoryRow[] = used.map(({ r }) => ({
      doseppm: parseNumber(r.dose),
      bswPct: parseNumber(r.bsw),
      saltPtb: parseNumber(r.salt),
    }));
    const rowErrors = new Map(validateHistoryRows(parsed).map((e) => [used[e.index].index, e.message]));
    const current = parseNumber(ctx.current);
    const flow = parseNumber(ctx.flow);
    const price = parseNumber(ctx.price);
    const ctxErrors = {
      current: Number.isFinite(current) && current > 0 && current <= 1000 ? undefined : "Enter a current dose above 0 ppm.",
      flow: Number.isFinite(flow) && flow > 0 && flow <= 2_000_000 ? undefined : "Enter a crude flow above 0 bbl/day.",
      price: Number.isFinite(price) && price >= 0 && price <= 100 ? undefined : "Enter a price from 0 to 100 KD/L.",
    };
    const ctxOk = !ctxErrors.current && !ctxErrors.flow && !ctxErrors.price;
    const result = ctxOk
      ? findSweetSpot(parsed, DEFAULT_SPEC, {
          injectionPointId: point.id,
          currentDoseppm: current,
          flowBblPerDay: flow,
          priceKdPerL: price,
          bottleTest: history.bottleTest,
        })
      : null;
    return { parsed, rowErrors, ctxErrors, ctxOk, result, current };
  })();

  const { parsed, rowErrors, ctxErrors, result, current } = computed;
  const validPoints = parsed.filter((r) => Number.isFinite(r.doseppm) && Number.isFinite(r.bswPct));
  const groups = result?.groups ?? [];
  const maxDose = Math.max(...validPoints.map((p) => p.doseppm), Number.isFinite(current) ? current : 0, 10);
  const maxBsw = Math.max(...validPoints.map((p) => p.bswPct), DEFAULT_SPEC.bswSpecPct * 1.3);

  const recQuality = result?.ok
    ? assessQuality(result.qualityAtRecommended.bswPct, result.qualityAtRecommended.saltPtb, DEFAULT_SPEC)
    : null;
  const stepDownQuery = result?.ok
    ? `point=${encodeURIComponent(point.id)}&doseppm=${result.recommendedDoseppm}&current=${current}&flow=${parseNumber(ctx.flow)}&price=${parseNumber(ctx.price)}`
    : undefined;

  return (
    <div className="space-y-6">
      <StepBar current={2} pointId={point.id} stepDownQuery={stepDownQuery} />
      {unknownNotice ? <Notice>That injection point was not found, so the sample point {point.name} is shown.</Notice> : null}
      <FeatureShell
        title="Sweet Spot"
        purpose="Find the lowest dose that reliably keeps BS&W and salt within the safety margin, from this point's lab history. Too little demulsifier leaves water in the oil; too much can make separation worse."
        input={
          <Panel
            title="Inputs"
            aside={
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setRows([{ dose: "", bsw: "", salt: "" }])}
                  className="h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay"
                >
                  <RotateCcw className="size-4" aria-hidden />
                  Clear
                </Button>
                <Button onClick={loadSample} className="h-9 rounded-lg px-4 hover:bg-primary-hover">
                  Load sample
                </Button>
              </div>
            }
          >
            <div className="space-y-7">
              <fieldset className="space-y-2">
                <legend className="mb-3 text-[13px] font-semibold text-foreground">Injection point</legend>
                <Label htmlFor="ss-point" className="sr-only">
                  Injection point
                </Label>
                <select
                  id="ss-point"
                  value={point.id}
                  onChange={(e) => selectPoint(POINTS.find((p) => p.id === e.target.value)!)}
                  className="h-10 w-full rounded-lg border border-input bg-surface-raised px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {POINTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <StatusBadge tone="neutral">Illustrative data</StatusBadge>
                  {history.rows.length ? `${history.rows.length} lab results on file` : "No lab history on file: enter results below."}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-3 text-[13px] font-semibold text-foreground">Current operation</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberField label="Current dose" unit="ppm" value={ctx.current} onChange={(v) => setCtx((c) => ({ ...c, current: v }))} error={ctxErrors.current} />
                  <NumberField label="Wet-crude flow" unit="bbl/day" value={ctx.flow} onChange={(v) => setCtx((c) => ({ ...c, flow: v }))} error={ctxErrors.flow} />
                  <NumberField label="Price" unit="KD/L" value={ctx.price} onChange={(v) => setCtx((c) => ({ ...c, price: v }))} error={ctxErrors.price} />
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-3 text-[13px] font-semibold text-foreground">Dose vs outlet lab results</legend>
                <div className="max-h-[420px] overflow-y-auto rounded-lg ring-1 ring-border">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-surface-raised text-xs text-muted-foreground">
                      <tr>
                        <th className="h-9 px-3 text-left font-medium">Dose (ppm)</th>
                        <th className="h-9 px-3 text-left font-medium">BS&amp;W (% vol)</th>
                        <th className="h-9 px-3 text-left font-medium">Salt (PTB)</th>
                        <th className="h-9 w-10">
                          <span className="sr-only">Remove</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => (
                        <tr key={i} className="border-t border-border align-top">
                          {(["dose", "bsw", "salt"] as const).map((k) => (
                            <td key={k} className="px-2 py-1.5">
                              <input
                                aria-label={`Row ${i + 1} ${k === "dose" ? "dose" : k === "bsw" ? "BS&W" : "salt"}`}
                                inputMode="decimal"
                                value={r[k]}
                                onChange={(e) => setRow(i, k, e.target.value)}
                                aria-invalid={rowErrors.has(i) || undefined}
                                className="h-9 w-full rounded-md border border-input bg-card px-2 tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-primary aria-invalid:border-overdosed"
                              />
                            </td>
                          ))}
                          <td className="px-1 py-1.5">
                            <button
                              type="button"
                              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                              className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground"
                              aria-label={`Remove row ${i + 1}`}
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {rowErrors.size ? (
                  <p className="mt-2 text-xs text-overdosed">
                    {[...rowErrors.entries()].map(([i, m]) => `Row ${i + 1}: ${m}`).join(" ")}
                  </p>
                ) : null}
                <Button
                  variant="secondary"
                  onClick={() => setRows((rs) => [...rs, { dose: "", bsw: "", salt: "" }])}
                  className="mt-3 h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay"
                >
                  <Plus className="size-4" aria-hidden />
                  Add row
                </Button>
              </fieldset>

              <div className="rounded-lg bg-surface-raised p-4 text-xs leading-[18px] text-muted-foreground">
                A dose passes only if every result at that dose keeps BS&amp;W ≤ {fmtNum(result?.aimBswPct ?? 0.3, 2)} % vol
                and salt ≤ {fmtNum(result?.aimSaltPtb ?? 8, 0)} PTB. Recommended dose = the lowest passing dose whose next
                tested dose (within 5 ppm) also passes. Only tested doses are recommended.
              </div>
            </div>
          </Panel>
        }
        output={
          <Panel
            title="Result"
            aside={result?.ok ? <StatusBadge tone="neutral">{result.confidence} confidence</StatusBadge> : null}
          >
            {!result ? (
              <EmptyOutput>Fix the highlighted inputs to see the result.</EmptyOutput>
            ) : (
              <div className="space-y-8">
                {groups.length ? (
                  <div>
                    <h3 className="text-[15px] font-semibold">Dose response</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {result.ok
                        ? `Lowest dose that meets spec with margin: ${fmtNum(result.recommendedDoseppm, 1)} ppm.${result.uShaped ? " Results get worse again above " + fmtNum(result.passingRun.toppm, 0) + " ppm (over-treat)." : " No over-treat seen in the tested range."}`
                        : "Measured results per dose. No recommendation yet."}
                    </p>
                    <ChartContainer config={chartConfig} className="mt-4 aspect-auto h-72 w-full">
                      <ComposedChart margin={{ top: 16, right: 72, bottom: 8, left: 0 }}>
                        <CartesianGrid vertical={false} />
                        <XAxis
                          type="number"
                          dataKey="doseppm"
                          domain={[0, Math.ceil(maxDose / 5) * 5 + 5]}
                          tickLine={false}
                          axisLine={false}
                          label={{ value: "Dose (ppm)", position: "insideBottom", offset: -4, fontSize: 12 }}
                          height={40}
                        />
                        <YAxis
                          type="number"
                          domain={[0, Math.ceil(maxBsw * 10) / 10]}
                          tickLine={false}
                          axisLine={false}
                          width={48}
                          label={{ value: "BS&W (% vol)", angle: -90, position: "insideLeft", fontSize: 12 }}
                        />
                        {result.ok ? (
                          <ReferenceArea
                            x1={result.passingRun.fromppm}
                            x2={result.passingRun.toppm}
                            fill="var(--primary)"
                            fillOpacity={0.08}
                            stroke="var(--primary)"
                            strokeOpacity={0.3}
                            label={{ value: "Passes", position: "insideTop", fontSize: 12, fill: "var(--primary)" }}
                          />
                        ) : null}
                        <ReferenceLine
                          y={DEFAULT_SPEC.bswSpecPct}
                          stroke="var(--chart-spec)"
                          strokeDasharray="4 4"
                          label={{ value: `Spec ${fmtNum(DEFAULT_SPEC.bswSpecPct, 2)}`, position: "right", fontSize: 12 }}
                        />
                        <ReferenceLine
                          y={result.aimBswPct}
                          stroke="var(--tertiary)"
                          strokeDasharray="2 4"
                          label={{ value: `Aim ${fmtNum(result.aimBswPct, 2)}`, position: "right", fontSize: 12 }}
                        />
                        {Number.isFinite(current) ? (
                          <ReferenceLine x={current} stroke="var(--tertiary)" strokeDasharray="3 3" label={{ value: "Current", position: "top", fontSize: 12 }} />
                        ) : null}
                        {result.ok ? (
                          <ReferenceLine
                            x={result.recommendedDoseppm}
                            stroke="var(--primary)"
                            strokeWidth={1.5}
                            label={{ value: `${fmtNum(result.recommendedDoseppm, 0)} ppm`, position: "top", fontSize: 12, fill: "var(--primary)" }}
                          />
                        ) : null}
                        <Scatter data={validPoints} dataKey="bswPct" fill="var(--color-bswPct)" isAnimationActive={false} />
                        <Line
                          data={groups}
                          dataKey="meanBswPct"
                          type="linear"
                          stroke="var(--color-meanBswPct)"
                          strokeWidth={1.5}
                          dot={{ r: 3 }}
                          isAnimationActive={false}
                        />
                        <ChartTooltip
                          cursor={false}
                          content={({ payload }) => {
                            const p = payload?.[0]?.payload as { doseppm?: number; bswPct?: number; meanBswPct?: number } | undefined;
                            if (!p || p.doseppm === undefined) return null;
                            return (
                              <div className="rounded-lg bg-card px-3 py-2 text-xs shadow-lg ring-1 ring-border tabular-nums">
                                {fmtNum(p.doseppm, 1)} ppm · BS&amp;W {fmtNum(p.bswPct ?? p.meanBswPct ?? 0, 2)} % vol
                              </div>
                            );
                          }}
                        />
                      </ComposedChart>
                    </ChartContainer>
                  </div>
                ) : null}

                {!result.ok ? (
                  <EmptyOutput>{result.reason}</EmptyOutput>
                ) : (
                  <>
                    <div className="grid rounded-xl bg-surface-raised sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                      <Figure label="Recommended dose" value={fmtNum(result.recommendedDoseppm, 1)} unit="ppm" hint={`${fmtNum(result.recommendedRateLPerDay, 0)} L/day at this flow`} />
                      <Figure label="Current dose" value={fmtNum(current, 1)} unit="ppm" hint={`${fmtNum(result.currentRateLPerDay, 0)} L/day`} />
                      <Figure
                        label="Potential saving"
                        value={fmtNum(result.potentialSavingKdPerYear, 0)}
                        unit="KD/yr"
                        hint={result.potentialSavingKdPerYear > 0 ? "Potential until a step-down trial proves it." : "Current dose is already at or below the recommendation."}
                      />
                    </div>

                    <p className="flex gap-3 text-sm leading-[22px] text-pretty">
                      <Info className="size-4 mt-[3px] shrink-0 text-primary-hover" aria-hidden />
                      <span>
                        {fmtNum(result.recommendedDoseppm, 1)} ppm is the lowest tested dose where every result kept BS&amp;W and
                        salt within the safety margin
                        {result.supportingDoses.length ? `, and ${result.supportingDoses.map((d) => fmtNum(d, 0)).join(", ")} ppm also pass` : ""}
                        . Doses from {fmtNum(result.passingRun.fromppm, 0)} to {fmtNum(result.passingRun.toppm, 0)} ppm pass.{" "}
                        {result.confidence} confidence: {result.confidenceReason}
                      </span>
                    </p>

                    {recQuality ? (
                      <div className="space-y-6 border-t border-border pt-6">
                        <h3 className="text-[13px] font-medium text-muted-foreground">
                          Quality at {fmtNum(result.recommendedDoseppm, 1)} ppm (measured, worst result)
                        </h3>
                        {[
                          { name: "BS&W", unit: "% vol", m: recQuality.bsw, d: 2 },
                          { name: "Salt", unit: "PTB", m: recQuality.salt, d: 1 },
                        ].map((row) => (
                          <QualityBar
                            key={row.name}
                            name={row.name}
                            value={fmtNum(row.m.value, row.d)}
                            unit={row.unit}
                            numeric={row.m.value}
                            spec={row.m.spec}
                            target={row.m.target}
                            specText={`< ${fmtNum(row.m.spec, row.d)}`}
                            aimText={`≤ ${fmtNum(row.m.target, row.d)}`}
                            tone={QUALITY_TONE[row.m.level]}
                            badge={<StatusBadge tone={QUALITY_TONE[row.m.level]}>{QUALITY_LABEL[row.m.level]}</StatusBadge>}
                          />
                        ))}
                      </div>
                    ) : null}

                    {result.potentialSavingKdPerYear > 0 && stepDownQuery ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-primary-soft p-4 ring-1 ring-primary/20">
                        <p className="text-sm text-foreground">
                          Next step: a careful step-down trial from {fmtNum(current, 1)} to {fmtNum(result.recommendedDoseppm, 1)} ppm.
                        </p>
                        <Link
                          href={`/step-down?${stepDownQuery}`}
                          className={cn(buttonVariants(), "h-10 shrink-0 rounded-lg px-4 hover:bg-primary-hover")}
                        >
                          Plan step-down
                          <ArrowRight className="size-4" aria-hidden />
                        </Link>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            )}
          </Panel>
        }
      />
    </div>
  );
}

function Figure({ label, value, unit, hint }: { label: string; value: string; unit: string; hint: string }) {
  return (
    <div className="p-5 min-w-0">
      <div className="text-[13px] font-medium text-muted-foreground">{label}</div>
      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 text-[28px] leading-9 font-semibold tracking-[-0.02em] tabular-nums">
        <span>{value}</span>
        <span className="text-sm font-medium tracking-normal text-muted-foreground">{unit}</span>
      </div>
      <div className="mt-1 text-xs leading-4 text-muted-foreground">{hint}</div>
    </div>
  );
}
