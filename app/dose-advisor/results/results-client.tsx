"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Save, Sparkles } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { EmptyOutput, PageHeader } from "@/components/feature/feature-shell";
import { StepBar } from "@/components/workflow/step-bar";
import { fieldsFromQuery, fieldsToQuery, hasAnyField, matchPoint, toScreeningInput } from "@/lib/analysis-fields";
import { screenDose, validateScreening } from "@/lib/domain/screening";
import { fmtNum } from "@/lib/format";
import { DEFAULT_POINT_ID } from "@/lib/points";
import { historySnapshot, newEntry, notifyHistoryChanged, parseHistory, saveHistory } from "@/lib/sample-history";
import { cn } from "@/lib/utils";

type Ai =
  | { key: string; status: "done"; explanation: string; considerations: string[] }
  | { key: string; status: "error"; message: string };

const chartConfig = { separationPct: { label: "Water separation", color: "var(--chart-1)" } } satisfies ChartConfig;

export function ResultsClient() {
  const searchParams = useSearchParams();
  const fields = fieldsFromQuery(new URLSearchParams(searchParams.toString()));
  const query = fieldsToQuery(fields);
  const input = toScreeningInput(fields);
  const valid = hasAnyField(fields) && Object.keys(validateScreening(input)).length === 0;
  const result = valid ? screenDose(input) : null;
  const point = matchPoint(fields.well);

  const [ai, setAi] = useState<Ai | null>(null);
  const [retry, setRetry] = useState(0);
  const [saved, setSaved] = useState<{ key: string; message: string } | null>(null);

  // Ask for the AI explanation whenever the inputs (the URL) change. An answer for older inputs is ignored.
  useEffect(() => {
    if (!valid) return;
    const key = `${query}#${retry}`;
    const controller = new AbortController();
    fetch("/api/explain-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toScreeningInput(fieldsFromQuery(new URLSearchParams(query)))),
      signal: controller.signal,
    })
      .then(async (res) => {
        const data = (await res.json()) as { explanation?: string; considerations?: string[]; error?: string };
        setAi(
          res.ok && data.explanation
            ? { key, status: "done", explanation: data.explanation, considerations: data.considerations ?? [] }
            : { key, status: "error", message: data.error ?? "The AI explanation is not available right now." },
        );
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setAi({ key, status: "error", message: "Could not reach the AI service." });
      });
    return () => controller.abort();
  }, [query, valid, retry]);

  const aiKey = `${query}#${retry}`;
  const aiNow = ai && ai.key === aiKey ? ai : null;

  function save() {
    if (!result) return;
    const entry = newEntry(fields, {
      sampleId: fields.sampleId || "(no sample ID)",
      well: fields.well || "(no well ID)",
      currentDoseppm: input.currentDoseppm,
      suggestedDoseppm: result.suggestedDoseppm,
    });
    const next = saveHistory([entry, ...parseHistory(historySnapshot())]);
    if (next) notifyHistoryChanged();
    setSaved({
      key: query,
      message: next ? "Saved to sample history." : "This browser blocked saving (private mode or storage turned off).",
    });
  }

  const editHref = `/dose-advisor?${query}`;

  if (!result) {
    return (
      <div className="space-y-6">
        <StepBar current={1} pointId={point?.id ?? DEFAULT_POINT_ID} />
        <PageHeader title="Dose prediction" purpose="The predicted dose for a crude sample." />
        <EmptyOutput>
          {hasAnyField(fields) ? "Some inputs are missing or out of range." : "No sample details yet."}{" "}
          <Link href={editHref} className="font-medium text-primary underline-offset-4 hover:underline">
            Go to the Dose Advisor inputs
          </Link>
          .
        </EmptyOutput>
      </div>
    );
  }

  const title = [fields.sampleId, fields.well].filter(Boolean).join(" · ") || "Dose prediction";
  const meta = [fields.company, fields.oilfield, fields.sampleDate].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <StepBar current={1} pointId={point?.id ?? DEFAULT_POINT_ID} />
      <PageHeader
        title={title}
        purpose={meta ? `Dose prediction · ${meta}` : "Dose prediction"}
        actions={
          <>
            <Link href={editHref} className={cn(buttonVariants({ variant: "secondary" }), "h-10 rounded-lg px-4 bg-surface-raised hover:bg-surface-overlay")}>
              <ArrowLeft className="size-4" aria-hidden />
              Edit inputs
            </Link>
            <Button onClick={save} className="h-10 rounded-lg px-4 hover:bg-primary-hover">
              <Save className="size-4" aria-hidden />
              Save to sample history
            </Button>
          </>
        }
      />
      {saved && saved.key === query ? (
        <p role="status" className="text-sm text-muted-foreground">
          {saved.message}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          <section className="glass rounded-2xl p-6">
            <div className="grid rounded-xl bg-surface-raised sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
              <Figure
                label="Current dose"
                value={fmtNum(input.currentDoseppm, 1)}
                unit="ppm"
                hint={input.currentDoseppm > 0 ? `${fmtNum(result.currentRateLPerDay, 0)} L/day` : "No demulsifier yet"}
              />
              <Figure
                label="Predicted dose"
                value={fmtNum(result.suggestedDoseppm, 1)}
                unit="ppm"
                highlight
                hint={
                  result.changePct === null
                    ? `Test range ${fmtNum(result.testRange.fromppm, 1)}–${fmtNum(result.testRange.toppm, 1)} ppm`
                    : `${result.changePct >= 0 ? "+" : "−"}${fmtNum(Math.abs(result.changePct), 0)} % vs current`
                }
              />
              <Figure
                label="Daily chemical use"
                value={fmtNum(result.suggestedRateLPerDay, 0)}
                unit="L/day"
                hint={
                  result.suggestedCostKdPerDay !== null && result.currentCostKdPerDay !== null
                    ? `${fmtNum(result.suggestedCostKdPerDay, 0)} KD/day (now ${fmtNum(result.currentCostKdPerDay, 0)})`
                    : `Now ${fmtNum(result.currentRateLPerDay, 0)} L/day`
                }
              />
            </div>

            <h2 className="mt-8 text-[15px] font-semibold">Dosage vs water separation</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Separation peaks near {fmtNum(result.suggestedDoseppm, 1)} ppm. Less under-treats; more can over-treat.
            </p>
            <ChartContainer config={chartConfig} className="mt-4 aspect-auto h-64 w-full">
              <LineChart data={result.curve} margin={{ top: 12, right: 24, bottom: 8, left: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  type="number"
                  dataKey="doseppm"
                  domain={[0, "dataMax"]}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => fmtNum(v, 0)}
                  label={{ value: "Dose (ppm)", position: "insideBottom", offset: -4, fontSize: 12 }}
                  height={40}
                />
                <YAxis
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                  label={{ value: "Separation (%)", angle: -90, position: "insideLeft", fontSize: 12 }}
                />
                <ReferenceArea x1={result.testRange.fromppm} x2={result.testRange.toppm} fill="var(--primary)" fillOpacity={0.08} />
                {input.currentDoseppm > 0 ? (
                  <ReferenceLine x={input.currentDoseppm} stroke="var(--tertiary)" strokeDasharray="3 3" />
                ) : null}
                <ReferenceLine x={result.suggestedDoseppm} stroke="var(--primary)" strokeWidth={1.5} />
                <Line dataKey="separationPct" type="monotone" stroke="var(--color-separationPct)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ChartContainer>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground" aria-label="Chart legend">
              <li className="flex items-center gap-2">
                <span className="h-3 w-0.5 bg-primary" aria-hidden />
                Predicted {fmtNum(result.suggestedDoseppm, 1)} ppm
              </li>
              {input.currentDoseppm > 0 ? (
                <li className="flex items-center gap-2">
                  <span className="h-3 w-0 border-l border-dashed border-tertiary" aria-hidden />
                  Current {fmtNum(input.currentDoseppm, 1)} ppm
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <span className="h-3 w-4 rounded-sm bg-primary/10" aria-hidden />
                Bottle-test range {fmtNum(result.testRange.fromppm, 1)}–{fmtNum(result.testRange.toppm, 1)} ppm
              </li>
            </ul>
          </section>

          <section className="glass rounded-2xl p-6">
            <h2 className="text-[15px] font-semibold">How each property moved the dose</h2>
            <p className="mt-1 text-sm text-muted-foreground">Starting from {fmtNum(result.baseDoseppm, 0)} ppm at typical conditions.</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <thead className="text-xs text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="h-9 text-left font-medium">Property</th>
                    <th className="h-9 text-right font-medium">Value</th>
                    <th className="h-9 pl-4 text-right font-medium">Typical</th>
                    <th className="h-9 pl-4 text-left font-medium">Effect</th>
                  </tr>
                </thead>
                <tbody>
                  {result.factors.map((f) => (
                    <tr key={f.key} className="border-b border-border h-11">
                      <td className="font-medium">{f.label}</td>
                      <td className="text-right">{f.inputText}</td>
                      <td className="pl-4 text-right text-muted-foreground">{f.referenceText}</td>
                      <td className="pl-4 text-muted-foreground">{f.effect}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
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
                {aiNow.considerations.length ? (
                  <>
                    <h3 className="pt-2 text-[13px] font-semibold">For the bottle test</h3>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      {aiNow.considerations.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </>
                ) : null}
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  {aiNow.message} The table on this page shows how the dose was worked out.
                </p>
                <Button variant="secondary" onClick={() => setRetry((n) => n + 1)} className="h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay">
                  Try again
                </Button>
              </div>
            )}
            <p className="border-t border-border pt-3 text-xs text-muted-foreground">
              Confirm with a bottle test on this sample before changing the pump. Engineer approval required.
            </p>
          </section>

          <section className="glass rounded-2xl p-6 space-y-3">
            <h2 className="text-[15px] font-semibold">Next step</h2>
            {point ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Check {point.name}&apos;s lab history for the lowest dose that has kept the oil in spec, then plan a safe step-down.
                </p>
                <Link
                  href={`/sweet-spot?point=${encodeURIComponent(point.id)}`}
                  className={cn(buttonVariants(), "h-10 rounded-lg px-4 hover:bg-primary-hover")}
                >
                  Find sweet spot
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Run a bottle test around {fmtNum(result.suggestedDoseppm, 1)} ppm. For a known injection point, pick it in the
                Well / extraction point field to continue to Sweet Spot.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Figure({ label, value, unit, hint, highlight }: { label: string; value: string; unit: string; hint: string; highlight?: boolean }) {
  return (
    <div className="p-5 min-w-0">
      <div className="text-[13px] font-medium text-muted-foreground">{label}</div>
      <div
        className={cn(
          "mt-1.5 flex flex-wrap items-baseline gap-x-1.5 text-[28px] leading-9 font-semibold tracking-[-0.02em] tabular-nums",
          highlight && "text-primary",
        )}
      >
        <span>{value}</span>
        <span className="text-sm font-medium tracking-normal text-muted-foreground">{unit}</span>
      </div>
      <div className="mt-1 text-xs leading-4 text-muted-foreground">{hint}</div>
    </div>
  );
}
