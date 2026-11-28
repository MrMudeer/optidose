"use client";

import { useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FlaskConical, History, Loader2, RotateCcw, Save, Sparkles, Trash2 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyOutput, FeatureShell, Panel, StatusBadge } from "@/components/feature/feature-shell";
import { NumberField, parseNumber } from "@/components/feature/number-field";
import { AdvisorTabs, Notice, StepBar } from "@/components/workflow/step-bar";
import { screenDose, validateScreening, type ScreeningInput, type ScreeningResult } from "@/lib/domain/screening";
import { fmtNum } from "@/lib/format";
import { DEFAULT_POINT_ID } from "@/lib/points";
import {
  historySnapshot,
  notifyHistoryChanged,
  parseHistory,
  saveHistory,
  serverHistorySnapshot,
  subscribeHistory,
  type SavedAnalysis,
} from "@/lib/sample-history";

type Fields = {
  company: string;
  oilfield: string;
  well: string;
  sampleId: string;
  sampleDate: string;
  inletWaterPct: string;
  viscosityCp: string;
  sampleTempC: string;
  waterSalinityMgL: string;
  apiGravity: string;
  productionBblPerDay: string;
  separatorTempC: string;
  separationTimeMin: string;
  currentDoseppm: string;
  priceKdPerL: string;
};

const EMPTY: Fields = {
  company: "",
  oilfield: "",
  well: "",
  sampleId: "",
  sampleDate: "",
  inletWaterPct: "",
  viscosityCp: "",
  sampleTempC: "",
  waterSalinityMgL: "",
  apiGravity: "",
  productionBblPerDay: "",
  separatorTempC: "",
  separationTimeMin: "",
  currentDoseppm: "",
  priceKdPerL: "",
};

const SAMPLE: Fields = {
  company: "Sample Oil Co. (illustrative)",
  oilfield: "North Field (illustrative)",
  well: "GC-4-W12",
  sampleId: "S-2026-1127-01",
  sampleDate: "2026-11-27",
  inletWaterPct: "35",
  viscosityCp: "45",
  sampleTempC: "40",
  waterSalinityMgL: "150,000",
  apiGravity: "24",
  productionBblPerDay: "40,000",
  separatorTempC: "55",
  separationTimeMin: "25",
  currentDoseppm: "45",
  priceKdPerL: "2.2",
};

type Analysis = { key: string; input: ScreeningInput; result: ScreeningResult; fields: Fields };
type AiState =
  | { status: "idle" }
  | { status: "loading"; key: string }
  | { status: "done"; key: string; explanation: string; considerations: string[] }
  | { status: "error"; key: string; message: string };

function toInput(f: Fields): ScreeningInput {
  return {
    inletWaterPct: parseNumber(f.inletWaterPct),
    viscosityCp: parseNumber(f.viscosityCp),
    sampleTempC: parseNumber(f.sampleTempC),
    waterSalinityMgL: parseNumber(f.waterSalinityMgL),
    apiGravity: parseNumber(f.apiGravity),
    productionBblPerDay: parseNumber(f.productionBblPerDay),
    separatorTempC: parseNumber(f.separatorTempC),
    separationTimeMin: parseNumber(f.separationTimeMin),
    // Blank current dose is an error, not zero: the engineer must say 0 explicitly.
    currentDoseppm: parseNumber(f.currentDoseppm),
    priceKdPerL: f.priceKdPerL.trim() === "" ? null : parseNumber(f.priceKdPerL),
  };
}
const keyOf = (i: ScreeningInput) => JSON.stringify(i);

const chartConfig = { separationPct: { label: "Water separation (model)", color: "var(--chart-1)" } } satisfies ChartConfig;

export function NewAnalysisClient() {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [ai, setAi] = useState<AiState>({ status: "idle" });
  const historyRaw = useSyncExternalStore(subscribeHistory, historySnapshot, serverHistorySnapshot);
  const history = useMemo(() => parseHistory(historyRaw), [historyRaw]);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const latestKey = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const set = (k: keyof Fields) => (v: string) => {
    setFields((f) => ({ ...f, [k]: v }));
    setSaveMsg(null);
  };

  const input = toInput(fields);
  const errors = validateScreening(input);
  const hasErrors = Object.keys(errors).length > 0;
  const showErrors = submitted;
  const stale = analysis !== null && analysis.key !== keyOf(input);

  async function requestExplanation(a: Analysis) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    latestKey.current = a.key;
    setAi({ status: "loading", key: a.key });
    try {
      const res = await fetch("/api/explain-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(a.input),
        signal: controller.signal,
      });
      const data = (await res.json()) as { explanation?: string; considerations?: string[]; error?: string };
      if (latestKey.current !== a.key) return; // inputs changed since the request: drop the stale answer
      if (!res.ok || !data.explanation) {
        setAi({ status: "error", key: a.key, message: data.error ?? "The AI explanation is not available right now." });
      } else {
        setAi({ status: "done", key: a.key, explanation: data.explanation, considerations: data.considerations ?? [] });
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      if (latestKey.current === a.key) {
        setAi({ status: "error", key: a.key, message: "Could not reach the AI service. The prediction above still stands." });
      }
    }
  }

  function runPrediction(f: Fields = fields) {
    setSubmitted(true);
    const i = toInput(f);
    if (Object.keys(validateScreening(i)).length > 0) return;
    const a: Analysis = { key: keyOf(i), input: i, result: screenDose(i), fields: f };
    setAnalysis(a);
    setSaveMsg(null);
    void requestExplanation(a);
  }

  function loadSample() {
    setFields(SAMPLE);
    runPrediction(SAMPLE);
  }

  function clear() {
    abortRef.current?.abort();
    latestKey.current = null;
    setFields(EMPTY);
    setSubmitted(false);
    setAnalysis(null);
    setAi({ status: "idle" });
    setSaveMsg(null);
  }

  function save() {
    if (!analysis || stale) return;
    const entry: SavedAnalysis = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      savedAt: new Date().toISOString(),
      fields: analysis.fields,
      summary: {
        sampleId: analysis.fields.sampleId || "(no sample ID)",
        well: analysis.fields.well || "(no well ID)",
        currentDoseppm: analysis.input.currentDoseppm,
        suggestedDoseppm: analysis.result.suggestedDoseppm,
      },
    };
    const next = saveHistory([entry, ...history]);
    if (next) {
      notifyHistoryChanged();
      setSaveMsg("Saved to sample history in this browser.");
    } else {
      setSaveMsg("This browser blocked saving (private mode or storage off). Nothing was saved.");
    }
  }

  function loadEntry(e: SavedAnalysis) {
    const f = { ...EMPTY, ...e.fields } as Fields;
    setFields(f);
    runPrediction(f);
  }

  function deleteEntry(id: string) {
    const next = saveHistory(history.filter((h) => h.id !== id));
    if (next) notifyHistoryChanged();
  }

  const r = analysis?.result;
  const showResult = analysis && r && !stale;

  return (
    <div className="space-y-6">
      <StepBar current={1} pointId={DEFAULT_POINT_ID} />
      <AdvisorTabs active="new" pointId={DEFAULT_POINT_ID} />
      <FeatureShell
        title="New analysis"
        purpose="Enter a new crude sample's details and operating conditions to get a suggested starting dose for a bottle test, the expected chemical use, and an AI explanation of why."
        input={
          <Panel
            title="Sample details"
            aside={
              <div className="flex gap-2">
                <Button variant="secondary" onClick={clear} className="h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay">
                  <RotateCcw className="size-4" aria-hidden />
                  Clear
                </Button>
                <Button onClick={loadSample} className="h-9 rounded-lg px-4 hover:bg-primary-hover">
                  Load sample
                </Button>
              </div>
            }
          >
            <form
              className="space-y-7"
              onSubmit={(e) => {
                e.preventDefault();
                runPrediction();
              }}
              noValidate
            >
              <Group title="1. Extraction point">
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Oil company" value={fields.company} onChange={set("company")} />
                  <TextField label="Oilfield" value={fields.oilfield} onChange={set("oilfield")} />
                  <TextField label="Well / extraction point ID" value={fields.well} onChange={set("well")} />
                  <TextField label="Sample ID" value={fields.sampleId} onChange={set("sampleId")} />
                  <TextField label="Sample collection date" type="date" value={fields.sampleDate} onChange={set("sampleDate")} />
                </div>
              </Group>

              <Group title="2. Crude oil properties">
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberField label="Water content of the sample (inlet BS&W)" unit="% vol" value={fields.inletWaterPct} onChange={set("inletWaterPct")} error={showErrors ? errors.inletWaterPct : undefined} placeholder="35" />
                  <NumberField label="Crude viscosity" unit="cP" value={fields.viscosityCp} onChange={set("viscosityCp")} error={showErrors ? errors.viscosityCp : undefined} placeholder="45" />
                  <NumberField label="Sample temperature" unit="°C" value={fields.sampleTempC} onChange={set("sampleTempC")} error={showErrors ? errors.sampleTempC : undefined} placeholder="40" />
                  <NumberField label="Produced-water salinity" unit="mg/L" value={fields.waterSalinityMgL} onChange={set("waterSalinityMgL")} error={showErrors ? errors.waterSalinityMgL : undefined} placeholder="150,000" />
                  <NumberField label="Oil density (API gravity)" unit="°API" value={fields.apiGravity} onChange={set("apiGravity")} error={showErrors ? errors.apiGravity : undefined} placeholder="24" />
                </div>
              </Group>

              <Group title="3. Production and operating conditions">
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberField label="Production rate (wet crude)" unit="bbl/day" value={fields.productionBblPerDay} onChange={set("productionBblPerDay")} error={showErrors ? errors.productionBblPerDay : undefined} placeholder="40,000" />
                  <NumberField label="Separator temperature" unit="°C" value={fields.separatorTempC} onChange={set("separatorTempC")} error={showErrors ? errors.separatorTempC : undefined} placeholder="55" />
                  <NumberField label="Separation time" unit="min" value={fields.separationTimeMin} onChange={set("separationTimeMin")} error={showErrors ? errors.separationTimeMin : undefined} placeholder="25" />
                  <NumberField label="Current demulsifier dosage (0 if none)" unit="ppm" value={fields.currentDoseppm} onChange={set("currentDoseppm")} error={showErrors ? errors.currentDoseppm : undefined} placeholder="45" />
                  <NumberField label="Chemical price (optional)" unit="KD/L" value={fields.priceKdPerL} onChange={set("priceKdPerL")} error={showErrors ? errors.priceKdPerL : undefined} placeholder="2.2" />
                </div>
              </Group>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Button type="submit" className="h-10 rounded-lg px-5 hover:bg-primary-hover">
                  <Sparkles className="size-4" aria-hidden />
                  Get AI prediction
                </Button>
                {showErrors && hasErrors ? <p className="text-xs text-overdosed">Fix the highlighted fields first.</p> : null}
              </div>
              <p className="rounded-lg bg-surface-raised p-4 text-xs leading-[18px] text-muted-foreground">
                The dose and curve come from the OPTIDOSE screening model (uncalibrated, illustrative). The AI only explains
                those computed results; it does not produce numbers. Inlet water content and salinity describe the sample, not
                the outlet quality spec.
              </p>
            </form>
          </Panel>
        }
        output={
          <Panel
            title="AI results"
            aside={showResult ? <StatusBadge tone="neutral">Screening estimate</StatusBadge> : null}
          >
            {!analysis ? (
              <EmptyOutput>Enter the sample details and click Get AI prediction, or load a sample.</EmptyOutput>
            ) : stale ? (
              <EmptyOutput>Inputs changed. Click Get AI prediction again to update the results.</EmptyOutput>
            ) : showResult ? (
              <div className="space-y-8">
                <div className="grid rounded-xl bg-surface-raised sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                  <Figure
                    label="Current dose"
                    value={fmtNum(analysis.input.currentDoseppm, 1)}
                    unit="ppm"
                    hint={analysis.input.currentDoseppm > 0 ? "As entered" : "No demulsifier yet"}
                  />
                  <Figure
                    label="Predicted starting dose"
                    value={fmtNum(r.suggestedDoseppm, 1)}
                    unit="ppm"
                    hint={
                      r.changePct === null
                        ? `Bottle-test range ${fmtNum(r.testRange.fromppm, 1)}–${fmtNum(r.testRange.toppm, 1)} ppm`
                        : `${r.changePct >= 0 ? "+" : "−"}${fmtNum(Math.abs(r.changePct), 0)} % vs current · test ${fmtNum(r.testRange.fromppm, 1)}–${fmtNum(r.testRange.toppm, 1)} ppm`
                    }
                  />
                  <Figure
                    label="Daily chemical use"
                    value={fmtNum(r.suggestedRateLPerDay, 0)}
                    unit="L/day"
                    hint={`Now ${fmtNum(r.currentRateLPerDay, 0)} L/day${r.suggestedCostKdPerDay !== null && r.currentCostKdPerDay !== null ? ` · KD ${fmtNum(r.suggestedCostKdPerDay, 0)}/day vs ${fmtNum(r.currentCostKdPerDay, 0)}/day` : ""}`}
                  />
                </div>

                <div>
                  <h3 className="text-[15px] font-semibold">Dosage vs water separation</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Illustrative model curve, not a measurement. Separation peaks near {fmtNum(r.suggestedDoseppm, 1)} ppm; less
                    under-treats, more can over-treat.
                  </p>
                  <ChartContainer config={chartConfig} className="mt-4 aspect-auto h-64 w-full">
                    <LineChart data={r.curve} margin={{ top: 20, right: 24, bottom: 8, left: 0 }}>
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
                      <ReferenceArea
                        x1={r.testRange.fromppm}
                        x2={r.testRange.toppm}
                        fill="var(--primary)"
                        fillOpacity={0.08}
                      />
                      {analysis.input.currentDoseppm > 0 ? (
                        <ReferenceLine x={analysis.input.currentDoseppm} stroke="var(--tertiary)" strokeDasharray="3 3" />
                      ) : null}
                      <ReferenceLine
                        x={r.suggestedDoseppm}
                        stroke="var(--primary)"
                        strokeWidth={1.5}
                      />
                      <Line dataKey="separationPct" type="monotone" stroke="var(--color-separationPct)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ChartContainer>
                  <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground" aria-label="Chart legend">
                    <li className="flex items-center gap-2">
                      <span className="h-3 w-0.5 bg-primary" aria-hidden />
                      Predicted {fmtNum(r.suggestedDoseppm, 1)} ppm
                    </li>
                    {analysis.input.currentDoseppm > 0 ? (
                      <li className="flex items-center gap-2">
                        <span className="h-3 w-0 border-l border-dashed border-tertiary" aria-hidden />
                        Current {fmtNum(analysis.input.currentDoseppm, 1)} ppm
                      </li>
                    ) : null}
                    <li className="flex items-center gap-2">
                      <span className="h-3 w-4 rounded-sm bg-primary/10" aria-hidden />
                      Bottle-test range {fmtNum(r.testRange.fromppm, 1)}–{fmtNum(r.testRange.toppm, 1)} ppm
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="text-[15px] font-semibold">How each property moved the dose</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Base dose {fmtNum(r.baseDoseppm, 0)} ppm at reference conditions.</p>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-sm tabular-nums">
                      <thead className="text-xs text-muted-foreground">
                        <tr className="border-b border-border">
                          <th className="h-9 text-left font-medium">Property</th>
                          <th className="h-9 text-right font-medium">Value</th>
                          <th className="h-9 pl-4 text-right font-medium">Reference</th>
                          <th className="h-9 pl-4 text-left font-medium">Effect</th>
                        </tr>
                      </thead>
                      <tbody>
                        {r.factors.map((f) => (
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
                </div>

                <div className="rounded-xl ring-1 ring-border p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-[15px] font-semibold">
                      <Sparkles className="size-4 text-primary" aria-hidden />
                      AI explanation
                    </h3>
                    <StatusBadge tone="neutral">Uses computed results only</StatusBadge>
                  </div>
                  {ai.status === "loading" && ai.key === analysis.key ? (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                      Writing the explanation…
                    </p>
                  ) : ai.status === "done" && ai.key === analysis.key ? (
                    <>
                      <p className="text-sm leading-[22px] text-pretty">{ai.explanation}</p>
                      {ai.considerations.length ? (
                        <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                          {ai.considerations.map((c, i) => (
                            <li key={i}>{c}</li>
                          ))}
                        </ul>
                      ) : null}
                    </>
                  ) : ai.status === "error" && ai.key === analysis.key ? (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">{ai.message} The table above shows how the dose was worked out.</p>
                      <Button variant="secondary" onClick={() => void requestExplanation(analysis)} className="h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay">
                        Try again
                      </Button>
                    </div>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    Confirm with a bottle test on this sample before any change. Engineer approval required.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <Button onClick={save} className="h-10 rounded-lg px-4 hover:bg-primary-hover">
                    <Save className="size-4" aria-hidden />
                    Save analysis to sample history
                  </Button>
                  {saveMsg ? (
                    <p role="status" className="text-sm text-muted-foreground">
                      {saveMsg}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </Panel>
        }
      />

      <section className="glass rounded-2xl p-6" aria-labelledby="history-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="history-title" className="flex items-center gap-2 text-[15px] font-semibold">
            <History className="size-4 text-primary" aria-hidden />
            Sample history
          </h2>
          <span className="text-xs text-muted-foreground">Saved in this browser only</span>
        </div>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No saved analyses yet. Run a prediction and click Save.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="h-9 text-left font-medium">Saved</th>
                  <th className="h-9 text-left font-medium">Sample ID</th>
                  <th className="h-9 text-left font-medium">Well / point</th>
                  <th className="h-9 text-right font-medium">Current (ppm)</th>
                  <th className="h-9 text-right font-medium">Predicted (ppm)</th>
                  <th className="h-9 w-40">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-border h-11">
                    <td>{new Date(h.savedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{h.summary.sampleId}</td>
                    <td>{h.summary.well}</td>
                    <td className="text-right">{fmtNum(h.summary.currentDoseppm, 1)}</td>
                    <td className="text-right">{fmtNum(h.summary.suggestedDoseppm, 1)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="secondary" onClick={() => loadEntry(h)} className="h-8 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay">
                          <FlaskConical className="size-4" aria-hidden />
                          Load
                        </Button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(h.id)}
                          className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground"
                          aria-label={`Delete ${h.summary.sampleId}`}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Notice>Illustrative data: the screening model is not calibrated to any real field.</Notice>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[13px] font-semibold text-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "date";
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        maxLength={80}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-lg border-input bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary"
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
