"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { EmptyOutput, FeatureShell, KeyFigure, Panel, StatusBadge, type Tone } from "@/components/feature/feature-shell";
import { NumberField, parseNumber } from "@/components/feature/number-field";
import seed from "@/data/injection-points.json";
import {
  checkDose,
  STATUS_LABEL,
  validateDoseCheck,
  type DoseCheckInput,
  type DoseStatus,
} from "@/lib/domain/dose-check";
import type { QualityLevel } from "@/lib/domain/quality";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { fmtKd, fmtNum } from "@/lib/format";

type Point = (typeof seed.points)[number];
const POINTS: Point[] = seed.points;
const SAMPLE_POINT_ID = "gc7-manifold-b";

type Fields = {
  rateLPerDay: string;
  flowBblPerDay: string;
  bswPct: string;
  saltPtb: string;
  priceKdPerL: string;
};

const EMPTY: Fields = { rateLPerDay: "", flowBblPerDay: "", bswPct: "", saltPtb: "", priceKdPerL: "" };

function fieldsFromPoint(p: Point): Fields {
  return {
    rateLPerDay: String(p.latest.rateLPerDay),
    flowBblPerDay: fmtNum(p.latest.flowBblPerDay),
    bswPct: String(p.latest.bswPct),
    saltPtb: String(p.latest.saltPtb),
    priceKdPerL: String(p.latest.priceKdPerL),
  };
}

const STATUS_TONE: Record<DoseStatus, Tone> = {
  on_target: "ok",
  overdosed: "bad",
  underdosed: "bad",
  over_treat_suspected: "warn",
  wrong_rate_for_flow: "warn",
  check_process: "warn",
  unclassified: "muted",
};

const toFigureTone = (t: Tone) => (t === "muted" ? "default" : t);

const QUALITY_TONE: Record<QualityLevel, Tone> = { ok: "ok", marginal: "warn", off: "bad" };
const QUALITY_LABEL: Record<QualityLevel, string> = { ok: "In spec", marginal: "Near limit", off: "Off spec" };

export function DoseCheckClient() {
  const [pointId, setPointId] = useState<string>(SAMPLE_POINT_ID);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const point = POINTS.find((p) => p.id === pointId) ?? POINTS[0];

  const set = (k: keyof Fields) => (v: string) => setFields((f) => ({ ...f, [k]: v }));

  const loadSample = () => {
    const p = POINTS.find((x) => x.id === SAMPLE_POINT_ID)!;
    setPointId(p.id);
    setFields(fieldsFromPoint(p));
  };

  const choosePoint = (id: string) => {
    const p = POINTS.find((x) => x.id === id);
    if (!p) return;
    setPointId(id);
    setFields(fieldsFromPoint(p));
  };

  const isEmpty = Object.values(fields).every((v) => v.trim() === "");

  const { input, errors, result } = useMemo(() => {
    const input: DoseCheckInput = {
      rateLPerDay: parseNumber(fields.rateLPerDay),
      flowBblPerDay: parseNumber(fields.flowBblPerDay),
      bswPct: parseNumber(fields.bswPct),
      saltPtb: parseNumber(fields.saltPtb),
      priceKdPerL: parseNumber(fields.priceKdPerL),
      band: point.band,
      referenceFlowBblPerDay: point.referenceFlowBblPerDay,
    };
    const errors = validateDoseCheck(input);
    const result = Object.keys(errors).length === 0 ? checkDose(input, DEFAULT_SPEC) : null;
    return { input, errors, result };
  }, [fields, point]);

  const showErrors = !isEmpty;

  return (
    <FeatureShell
      title="Dose Check"
      purpose="Is this injection point getting the right amount of demulsifier? Enter the pump rate, crude flow and latest lab results to get the actual dose, its status and what it costs per year."
      actions={
        <>
          <Button onClick={loadSample} className="rounded-sm">
            Load sample
          </Button>
          <Button variant="outline" onClick={() => setFields(EMPTY)} className="rounded-sm">
            Clear
          </Button>
        </>
      }
      input={
        <Panel title="Input">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="point" className="text-xs text-muted-foreground font-normal">
                  Injection point
                </Label>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-primary">Illustrative data</span>
              </div>
              <select
                id="point"
                value={pointId}
                onChange={(e) => choosePoint(e.target.value)}
                className="h-9 w-full rounded-sm border border-input bg-muted px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {POINTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                {point.band ? (
                  <>
                    Dose band (illustrative):{" "}
                    <span className="font-mono text-foreground">
                      {point.band.minppm}–{point.band.maxppm} ppm
                    </span>
                    {point.referenceFlowBblPerDay ? (
                      <>
                        {" "}
                        · pump last set for{" "}
                        <span className="font-mono text-foreground">
                          {fmtNum(point.referenceFlowBblPerDay)} bbl/day
                        </span>
                      </>
                    ) : null}
                  </>
                ) : (
                  "No validated dose band yet for this point."
                )}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField
                label="Demulsifier pump rate"
                unit="L/day"
                value={fields.rateLPerDay}
                onChange={set("rateLPerDay")}
                error={showErrors ? errors.rateLPerDay : undefined}
                placeholder="200"
              />
              <NumberField
                label="Wet-crude flow"
                unit="bbl/day"
                value={fields.flowBblPerDay}
                onChange={set("flowBblPerDay")}
                error={showErrors ? errors.flowBblPerDay : undefined}
                placeholder="35,000"
              />
              <NumberField
                label="Outlet BS&W (water & sediment)"
                unit="% vol"
                value={fields.bswPct}
                onChange={set("bswPct")}
                error={showErrors ? errors.bswPct : undefined}
                placeholder="0.12"
              />
              <NumberField
                label="Outlet salt"
                unit="PTB"
                value={fields.saltPtb}
                onChange={set("saltPtb")}
                error={showErrors ? errors.saltPtb : undefined}
                placeholder="4"
              />
              <NumberField
                label="Chemical price"
                unit="KD/L"
                value={fields.priceKdPerL}
                onChange={set("priceKdPerL")}
                error={showErrors ? errors.priceKdPerL : undefined}
                placeholder="2.2"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Spec: BS&amp;W &lt; {DEFAULT_SPEC.bswSpecPct} %, salt &lt; {DEFAULT_SPEC.saltSpecPtb} PTB. Safety margin{" "}
              {DEFAULT_SPEC.safetyMarginFraction * 100} % below spec. PTB = pounds of salt per 1,000 barrels.
            </p>
          </div>
        </Panel>
      }
      output={
        <Panel
          title="Output"
          aside={result ? <StatusBadge tone={STATUS_TONE[result.status]}>{STATUS_LABEL[result.status]}</StatusBadge> : null}
        >
          {isEmpty ? (
            <EmptyOutput>
              Click <span className="text-primary">Load sample</span> or pick an injection point to see its dose check.
            </EmptyOutput>
          ) : !result ? (
            <EmptyOutput>Fix the highlighted inputs to see the result.</EmptyOutput>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <KeyFigure
                  label="Actual dose"
                  value={fmtNum(result.doseppm, 2)}
                  unit="ppm"
                  tone={toFigureTone(STATUS_TONE[result.status])}
                  hint={point.band ? `Band ${point.band.minppm}–${point.band.maxppm} ppm` : "No band"}
                />
                <KeyFigure
                  label="Chemical cost per year"
                  value={fmtKd(result.annualCostKd)}
                  hint={`${fmtNum(input.rateLPerDay, 0)} L/day × KD ${input.priceKdPerL}/L × 365`}
                />
                <KeyFigure
                  label="Potential saving per year"
                  value={result.potentialSavingKdPerYear !== null ? fmtKd(result.potentialSavingKdPerYear) : "—"}
                  tone={result.potentialSavingKdPerYear ? "primary" : "default"}
                  hint={
                    result.potentialSavingKdPerYear !== null
                      ? `If trimmed to ${point.band?.maxppm} ppm (${fmtNum(result.rateAtBandMaxLPerDay ?? 0, 0)} L/day), quality kept in spec. Not yet proven: needs a step-down trial.`
                      : "Only shown when overdosed and quality is in spec with margin."
                  }
                />
              </div>

              <div className="rounded-sm border border-border bg-background/40 p-3 text-sm">
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground mr-2">Why</span>
                {result.reason}
              </div>

              <div>
                <div className="text-xs text-muted-foreground mb-2">Quality vs spec (lab result entered above)</div>
                <table className="w-full text-sm border border-border">
                  <thead className="bg-muted text-xs text-muted-foreground">
                    <tr>
                      <th className="text-left font-normal px-3 h-8">Metric</th>
                      <th className="text-right font-normal px-3 h-8">Result</th>
                      <th className="text-right font-normal px-3 h-8">Spec</th>
                      <th className="text-right font-normal px-3 h-8">Aim (with margin)</th>
                      <th className="text-right font-normal px-3 h-8">Status</th>
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {[
                      { name: "BS&W", unit: "%", m: result.quality.bsw, d: 2 },
                      { name: "Salt", unit: "PTB", m: result.quality.salt, d: 1 },
                    ].map((row) => (
                      <tr key={row.name} className="border-t border-border h-8">
                        <td className="px-3 font-sans">{row.name}</td>
                        <td className="px-3 text-right">
                          {fmtNum(row.m.value, row.d)} {row.unit}
                        </td>
                        <td className="px-3 text-right text-muted-foreground">
                          &lt; {fmtNum(row.m.spec, row.d)}
                        </td>
                        <td className="px-3 text-right text-muted-foreground">
                          ≤ {fmtNum(row.m.target, row.d)}
                        </td>
                        <td className="px-3 text-right">
                          <StatusBadge tone={QUALITY_TONE[row.m.level]}>{QUALITY_LABEL[row.m.level]}</StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.rateAtBandMidLPerDay !== null ? (
                <p className="text-xs text-muted-foreground">
                  Pump rate for the middle of the band at this flow:{" "}
                  <span className="font-mono text-foreground">{fmtNum(result.rateAtBandMidLPerDay, 0)} L/day</span>. OPTIDOSE
                  recommends; the engineer approves any change.
                </p>
              ) : null}
            </div>
          )}
        </Panel>
      }
    />
  );
}
