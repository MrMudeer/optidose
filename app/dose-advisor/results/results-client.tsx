"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Equal, Loader2, Repeat, Save, ShieldAlert, Sparkles } from "lucide-react";
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, Scatter, XAxis, YAxis } from "recharts";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { EmptyOutput, PageHeader, QualityBar, StatusBadge, type Tone } from "@/components/feature/feature-shell";
import { fieldsFromQuery, fieldsToQuery, toRecommendInput } from "@/lib/analysis-fields";
import type { QualityLevel } from "@/lib/domain/quality";
import { costPer1000BblKd } from "@/lib/domain/dose";
import { recommendDose, type DoseAction } from "@/lib/domain/recommend";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { fmtNum } from "@/lib/format";
import { historySnapshot, newEntry, notifyHistoryChanged, parseHistory, saveHistory } from "@/lib/sample-history";
import { cn } from "@/lib/utils";

type Ai =
  | { key: string; status: "done"; explanation: string; nextSteps: string[] }
  | { key: string; status: "error"; message: string };

const QUALITY_TONE: Record<QualityLevel, Tone> = { ok: "on-target", marginal: "neutral", off: "overdosed" };
const QUALITY_LABEL: Record<QualityLevel, string> = { ok: "In spec", marginal: "Near limit", off: "Off spec" };
const ACTION: Record<DoseAction, { label: string; tone: Tone; icon: typeof Equal }> = {
  reduce: { label: "Reduce dose", tone: "on-target", icon: ArrowDownRight },
  increase: { label: "Increase dose", tone: "underdosed", icon: ArrowUpRight },
  hold: { label: "Hold dose", tone: "neutral", icon: Equal },
  switch: { label: "Switch product (trial)", tone: "neutral", icon: Repeat },
};

const chartConfig = {
  meanBswPct: { label: "BS&W (average per dose)", color: "var(--chart-1)" },
  bswPct: { label: "BS&W (lab result)", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function ResultsClient() {
  const searchParams = useSearchParams();
  const fields = fieldsFromQuery(new URLSearchParams(searchParams.toString()));
  const query = fieldsToQuery(fields);
  const { input, point, product, evidence } = toRecommendInput(fields);
  const rec = input ? recommendDose(input, DEFAULT_SPEC) : null;

  const [ai, setAi] = useState<Ai | null>(null);
  const [retry, setRetry] = useState(0);
  const [saved, setSaved] = useState<{ key: string; message: string } | null>(null);
  const canExplain = Boolean(rec?.ok);

  // Ask for the AI explanation whenever the readings (the URL) change. Answers for older readings are ignored.
  useEffect(() => {
    if (!canExplain) return;
    const key = `${query}#${retry}`;
    const controller = new AbortController();
    fetch("/api/explain-recommendation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fieldsFromQuery(new URLSearchParams(query))),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as { explanation?: string; nextSteps?: string[]; error?: string };
        if (controller.signal.aborted) return;
        setAi(
          res.ok && data.explanation
            ? { key, status: "done", explanation: data.explanation, nextSteps: data.nextSteps ?? [] }
            : { key, status: "error", message: data.error ?? "The AI explanation is not available right now." },
        );
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setAi({ key, status: "error", message: "Could not reach the AI service." });
      });
    return () => controller.abort();
  }, [query, canExplain, retry]);

  const aiNow = ai && ai.key === `${query}#${retry}` ? ai : null;
  const editHref = `/dose-advisor?${query}`;

  if (!input || !point || !rec || !product) {
    return (
      <div className="space-y-6">
        <PageHeader title="Recommended dose" purpose="The optimal dose for an injection point, from its readings." />
        <EmptyOutput>
          Some readings are missing or out of range.{" "}
          <Link href={editHref} className="font-medium text-primary underline-offset-4 hover:underline">
            Go back to the readings
          </Link>
          .
        </EmptyOutput>
      </div>
    );
  }

  function save() {
    if (!rec?.ok || !point || !input) return;
    const entry = newEntry(fields, {
      sampleId: fields.sampleId || "(no sample ID)",
      well: point.name,
      currentDoseppm: input.today.currentDoseppm,
      suggestedDoseppm: rec.recommendedDoseppm,
    });
    const next = saveHistory([entry, ...parseHistory(historySnapshot())]);
    if (next) notifyHistoryChanged();
    setSaved({ key: query, message: next ? "Saved to sample history." : "This browser blocked saving (private mode or storage turned off)." });
  }

  const header = (
    <PageHeader
      title={point.name}
      purpose={`Recommended dose · ${[fields.sampleId, fields.sampleDate, point.company, point.oilfield].filter(Boolean).join(" · ")}`}
      actions={
        <>
          <Link href={editHref} className={cn(buttonVariants({ variant: "secondary" }), "h-10 rounded-lg px-4 bg-surface-raised hover:bg-surface-overlay")}>
            <ArrowLeft className="size-4" aria-hidden />
            Edit readings
          </Link>
          {rec.ok ? (
            <Button onClick={save} className="h-10 rounded-lg px-4 hover:bg-primary-hover">
              <Save className="size-4" aria-hidden />
              Save to sample history
            </Button>
          ) : null}
        </>
      }
    />
  );

  if (!rec.ok) {
    return (
      <div className="space-y-6">
        {header}
        <EmptyOutput>
          {evidence
            ? `Not enough past readings to recommend a dose for ${product.name} here: ${rec.reason}`
            : `There are no field results or bottle tests for ${product.name} on this point's crude yet, so OPTIDOSE cannot recommend a dose for it.`}{" "}
          Run a bottle test across a range of doses and record the results.{" "}
          <Link href={editHref} className="font-medium text-primary underline-offset-4 hover:underline">
            Choose another product
          </Link>
          .
        </EmptyOutput>
      </div>
    );
  }

  const a = ACTION[rec.action];
  const ActionIcon = a.icon;
  const saving = rec.annualChangeKd;
  const ss = rec.sweetSpot;
  const points = input.history;
  const maxDose = Math.max(...points.map((p) => p.doseppm), input.today.currentDoseppm, rec.recommendedDoseppm) * 1.08;
  const maxBsw = Math.max(...points.map((p) => p.bswPct), DEFAULT_SPEC.bswSpecPct * 1.3);

  return (
    <div className="space-y-6">
      {header}
      {saved && saved.key === query ? (
        <p role="status" className="text-sm text-muted-foreground">
          {saved.message}{" "}
          <Link href="/history" className="font-medium text-primary underline-offset-4 hover:underline">
            View sample history
          </Link>
        </p>
      ) : null}

      {/* The answer */}
      <section className="glass rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge tone={a.tone}>
            <ActionIcon className="size-3.5" aria-hidden />
            {a.label}
          </StatusBadge>
          <StatusBadge tone="neutral">{ss.confidence} confidence</StatusBadge>
        </div>
        <div className="grid gap-6 sm:grid-cols-3 sm:items-end">
          <div>
            <div className="text-[13px] font-medium text-muted-foreground">Recommended dose · {product.name}</div>
            <div className="mt-1 flex items-baseline gap-2 tabular-nums">
              <span className="text-[52px] leading-[52px] font-semibold tracking-[-0.03em] text-primary">{fmtNum(rec.recommendedDoseppm, 1)}</span>
              <span className="text-base font-medium text-muted-foreground">ppm</span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {product.name} at {fmtNum(rec.recommendedDoseppm, 1)} ppm → {fmtNum(rec.recommendedRateLPerDay, 0)} L/day ·{" "}
              {fmtNum(costPer1000BblKd(rec.recommendedDoseppm, input.today.priceKdPerL), 2)} KD per 1,000 bbl
            </div>
          </div>
          <div>
            <div className="text-[13px] font-medium text-muted-foreground">Current dose</div>
            <div className="mt-1 text-[28px] leading-9 font-semibold tabular-nums">
              {fmtNum(input.today.currentDoseppm, 1)} <span className="text-sm font-medium text-muted-foreground">ppm</span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {input.switchingProduct ? "Product in use" : product.name} · {fmtNum(rec.currentRateLPerDay, 0)} L/day
            </div>
          </div>
          <div>
            <div className="text-[13px] font-medium text-muted-foreground">{saving >= 0 ? "Potential saving" : "Extra chemical cost"}</div>
            <div className="mt-1 text-[28px] leading-9 font-semibold tabular-nums">
              {fmtNum(Math.abs(saving), 0)} <span className="text-sm font-medium text-muted-foreground">KD/yr</span>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {saving > 0
                ? input.switchingProduct
                  ? "Potential until a field trial of this product proves it."
                  : "Potential until a step-down trial proves it."
                : saving < 0
                  ? input.switchingProduct
                    ? "This product costs more at its working dose."
                    : "Needed to bring quality back."
                  : "No change."}
            </div>
          </div>
        </div>
        <p className="text-sm leading-[22px] text-pretty border-t border-border pt-4">{rec.message}</p>
        <p className="text-xs text-muted-foreground">
          Based on {evidence?.source === "bottle test" ? `a bottle test of ${product.name} on this point's crude` : `this point's field results with ${product.name}`}.{" "}
          Could another product be cheaper?{" "}
          <Link
            href={`/vendors?point=${encodeURIComponent(point.id)}`}
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            Compare products
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6 min-w-0">
          {/* Quality next to the saving */}
          <section className="glass rounded-2xl p-6 space-y-6">
            <h2 className="text-[15px] font-semibold">Oil quality</h2>
            {[
              { title: "Today's outlet result", q: rec.currentQuality },
              { title: `Past results at ${fmtNum(rec.historyDoseppm, 1)} ppm (worst)`, q: rec.expectedQuality },
            ].map(({ title, q }) => (
              <div key={title} className="space-y-4">
                <h3 className="text-[13px] font-medium text-muted-foreground">{title}</h3>
                {[
                  { name: "BS&W", unit: "% vol", m: q.bsw, d: 2 },
                  { name: "Salt", unit: "PTB", m: q.salt, d: 1 },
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
            ))}
          </section>

          {/* Past readings */}
          <section className="glass rounded-2xl p-6">
            <h2 className="text-[15px] font-semibold">Past readings at this point</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Doses from {fmtNum(ss.passingRun.fromppm, 0)} to {fmtNum(ss.passingRun.toppm, 0)} ppm have kept the oil in spec with
              margin. {ss.uShaped ? "Higher doses made it worse again (over-treatment)." : ""}
            </p>
            <ChartContainer config={chartConfig} className="mt-4 aspect-auto h-72 w-full">
              <ComposedChart margin={{ top: 20, right: 64, bottom: 8, left: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  type="number"
                  dataKey="doseppm"
                  domain={[0, Math.ceil(maxDose / 5) * 5]}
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
                <ReferenceArea x1={ss.passingRun.fromppm} x2={ss.passingRun.toppm} fill="var(--primary)" fillOpacity={0.08} />
                <ReferenceLine y={DEFAULT_SPEC.bswSpecPct} stroke="var(--chart-spec)" strokeDasharray="4 4" label={{ value: "Spec", position: "right", fontSize: 12 }} />
                <ReferenceLine y={ss.aimBswPct} stroke="var(--tertiary)" strokeDasharray="2 4" label={{ value: "Aim", position: "right", fontSize: 12 }} />
                <ReferenceLine x={input.today.currentDoseppm} stroke="var(--tertiary)" strokeDasharray="3 3" />
                <ReferenceLine x={rec.recommendedDoseppm} stroke="var(--primary)" strokeWidth={2} />
                <Scatter data={points} dataKey="bswPct" fill="var(--color-bswPct)" isAnimationActive={false} />
                <Line data={ss.groups} dataKey="meanBswPct" type="linear" stroke="var(--color-meanBswPct)" strokeWidth={1.5} dot={{ r: 3 }} isAnimationActive={false} />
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
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground" aria-label="Chart legend">
              <li className="flex items-center gap-2">
                <span className="h-3 w-0.5 bg-primary" aria-hidden />
                Recommended {fmtNum(rec.recommendedDoseppm, 1)} ppm
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-0 border-l border-dashed border-tertiary" aria-hidden />
                Current {fmtNum(input.today.currentDoseppm, 1)} ppm
              </li>
              <li className="flex items-center gap-2">
                <span className="h-3 w-4 rounded-sm bg-primary/10" aria-hidden />
                In spec with margin
              </li>
            </ul>
          </section>

          {/* How to get there */}
          <section className="glass rounded-2xl p-6">
            <h2 className="text-[15px] font-semibold">How to get there</h2>
            {rec.stepDown ? (
              <>
                <p className="mt-1 text-sm text-muted-foreground">
                  Cut the dose in {rec.stepDown.steps.length} steps of about 10 %, holding each for 3 days ({rec.stepDown.totalDays} days in
                  total). Sample BS&amp;W and salt twice a day. Move on only if every sample stays within the aim; if any sample goes
                  above the aim, go back one step.
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm tabular-nums">
                    <thead className="text-xs text-muted-foreground">
                      <tr className="border-b border-border">
                        <th className="h-9 text-left font-medium">Step</th>
                        <th className="h-9 text-right font-medium">Dose (ppm)</th>
                        <th className="h-9 text-right font-medium">Pump rate (L/day)</th>
                        <th className="h-9 pl-4 text-right font-medium">Days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rec.stepDown.steps.map((s) => (
                        <tr key={s.index} className="border-b border-border h-10">
                          <td className="font-medium">Step {s.index}</td>
                          <td className="text-right">{fmtNum(s.doseppm, 1)}</td>
                          <td className="text-right">{fmtNum(s.rateLPerDay, 0)}</td>
                          <td className="pl-4 text-right">
                            {s.startDay}–{s.endDay}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                {rec.action === "switch"
                  ? `Run a field trial of ${product.name}: start at ${fmtNum(rec.recommendedDoseppm, 1)} ppm (about ${fmtNum(rec.recommendedRateLPerDay, 0)} L/day), sample BS&W and salt twice a day for a week, and switch back if any sample goes above the aim.`
                  : rec.action === "increase"
                    ? `Raise the pump to about ${fmtNum(rec.recommendedRateLPerDay, 0)} L/day and re-sample within 24 hours.`
                    : "No change to the pump. Keep sampling as usual."}
              </p>
            )}
            <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldAlert className="size-4 shrink-0 text-primary-hover" aria-hidden />
              Engineer approval required. OPTIDOSE does not control pumps.
            </p>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6 min-w-0">
          <section className="glass rounded-2xl p-6 space-y-3" aria-live="polite">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden />
              Why this dose
            </h2>
            {!aiNow ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                The AI is writing the explanation…
              </p>
            ) : aiNow.status === "done" ? (
              <>
                <p className="text-sm leading-[22px] text-pretty">{aiNow.explanation}</p>
                {aiNow.nextSteps.length ? (
                  <>
                    <h3 className="pt-2 text-[13px] font-semibold">Next steps</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {aiNow.nextSteps.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">{aiNow.message} The table below shows how today&apos;s crude changed the dose.</p>
                <Button variant="secondary" onClick={() => setRetry((n) => n + 1)} className="h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay">
                  Try again
                </Button>
              </div>
            )}
          </section>

          <section className="glass rounded-2xl p-6">
            <h2 className="text-[15px] font-semibold">Today vs usual</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Past readings point to {fmtNum(rec.historyDoseppm, 1)} ppm. Today&apos;s crude changes that by{" "}
              {fmtNum(Math.abs(rec.conditionMultiplier - 1) * 100, 0)} %
              {rec.conditionMultiplier >= 1 ? " up" : " down"}
              {rec.clampedToEvidence ? ", kept within the doses that have been seen to work" : ""}.
            </p>
            <table className="mt-3 w-full text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="h-9 text-left font-medium">Reading</th>
                  <th className="h-9 text-right font-medium">Today</th>
                  <th className="h-9 pl-3 text-right font-medium">Usual</th>
                </tr>
              </thead>
              <tbody>
                {rec.factors.map((f) => (
                  <tr key={f.key} className="border-b border-border">
                    <td className="py-2">
                      <div className="font-medium">{f.label}</div>
                      <div className="text-xs text-muted-foreground">{f.effect}</div>
                    </td>
                    <td className="py-2 text-right">{f.inputText}</td>
                    <td className="py-2 pl-3 text-right text-muted-foreground">{f.typicalText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </div>
  );
}
