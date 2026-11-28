"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  EmptyOutput,
  FeatureShell,
  KeyFigure,
  KeyFigureGroup,
  Panel,
  SpecMeter,
  StatusBadge,
  type Tone,
} from "@/components/feature/feature-shell";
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
import { fmtNum } from "@/lib/format";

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
  on_target: "on-target",
  overdosed: "overdosed",
  underdosed: "underdosed",
  over_treat_suspected: "overtreat",
  wrong_rate_for_flow: "neutral",
  check_process: "neutral",
  unclassified: "neutral",
};

const QUALITY_TONE: Record<QualityLevel, Tone> = { ok: "on-target", marginal: "neutral", off: "overdosed" };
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
          <Button onClick={loadSample} className="h-10 rounded-lg px-4 hover:bg-primary-hover">
            Load sample
          </Button>
          <Button
            variant="secondary"
            onClick={() => setFields(EMPTY)}
            className="h-10 rounded-lg px-4 bg-surface-raised hover:bg-surface-overlay"
          >
            Clear
          </Button>
        </>
      }
      input={
        <Panel title="Inputs">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="point" className="text-[13px] font-medium text-muted-foreground">
                  Injection point
                </Label>
                <StatusBadge tone="neutral">Illustrative data</StatusBadge>
              </div>
              <select
                id="point"
                value={pointId}
                onChange={(e) => choosePoint(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-surface-raised px-3 text-sm outline-none transition-shadow duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary"
              >
                {POINTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <p className="text-xs leading-4 text-muted-foreground">
                {point.band ? (
                  <>
                    Dose band (illustrative):{" "}
                    <span className="text-foreground">
                      {point.band.minppm}–{point.band.maxppm} ppm
                    </span>
                    {point.referenceFlowBblPerDay ? (
                      <>
                        {" "}
                        · pump last set for{" "}
                        <span className="text-foreground">{fmtNum(point.referenceFlowBblPerDay)} bbl/day</span>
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

            <div className="border-t border-border pt-4 space-y-3">
              <p className="text-xs leading-4 text-muted-foreground">
                Spec: BS&amp;W &lt; {DEFAULT_SPEC.bswSpecPct} % vol, salt &lt; {DEFAULT_SPEC.saltSpecPtb} PTB. Safety margin{" "}
                {DEFAULT_SPEC.safetyMarginFraction * 100} % below spec. PTB = pounds of salt per 1,000 barrels.
              </p>
              <div className="rounded-lg bg-surface-raised px-3 py-2.5 text-xs leading-4 text-muted-foreground">
                Dose (ppm) = pump rate (L/day) ÷ (crude flow (bbl/day) × 158.99 L/bbl) × 1,000,000
              </div>
            </div>
          </div>
        </Panel>
      }
      output={
        <Panel
          title="Result"
          aside={result ? <StatusBadge tone={STATUS_TONE[result.status]}>{STATUS_LABEL[result.status]}</StatusBadge> : null}
        >
          {isEmpty ? (
            <EmptyOutput>Enter values or load a sample to see the result.</EmptyOutput>
          ) : !result ? (
            <EmptyOutput>Fix the highlighted inputs to see the result.</EmptyOutput>
          ) : (
            <div className="space-y-6">
              <KeyFigureGroup>
                <KeyFigure
                  label="Actual dose"
                  value={fmtNum(result.doseppm, 1)}
                  unit="ppm"
                  hint={point.band ? `Band ${point.band.minppm}–${point.band.maxppm} ppm` : "No band yet"}
                />
                <KeyFigure
                  label="Chemical cost"
                  value={fmtNum(result.annualCostKd, 0)}
                  unit="KD/yr"
                  hint={`${fmtNum(input.rateLPerDay, 0)} L/day × KD ${input.priceKdPerL}/L × 365`}
                />
                <KeyFigure
                  label="Potential saving"
                  value={result.potentialSavingKdPerYear !== null ? fmtNum(result.potentialSavingKdPerYear, 0) : "–"}
                  unit={result.potentialSavingKdPerYear !== null ? "KD/yr" : undefined}
                  hint={
                    result.potentialSavingKdPerYear !== null
                      ? `If trimmed to ${point.band?.maxppm} ppm (${fmtNum(result.rateAtBandMaxLPerDay ?? 0, 0)} L/day) with quality in spec. Needs a step-down trial to prove.`
                      : "Only shown when overdosed and quality is in spec with margin."
                  }
                />
              </KeyFigureGroup>

              <p className="text-sm leading-[22px]">{result.reason}</p>

              <div>
                <h3 className="text-[13px] font-medium text-muted-foreground mb-2">Quality vs spec (lab result entered)</h3>
                <table className="w-full text-sm">
                  <thead className="text-xs font-medium text-muted-foreground">
                    <tr className="border-b border-border">
                      <th className="text-left font-medium h-9">Metric</th>
                      <th className="text-right font-medium h-9">Result</th>
                      <th className="text-right font-medium h-9 hidden sm:table-cell">Spec</th>
                      <th className="text-right font-medium h-9 hidden sm:table-cell">Aim (with margin)</th>
                      <th className="w-28 h-9 pl-4 hidden sm:table-cell">
                        <span className="sr-only">Meter</span>
                      </th>
                      <th className="text-right font-medium h-9">Status</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {[
                      { name: "BS&W", unit: "% vol", m: result.quality.bsw, d: 2 },
                      { name: "Salt", unit: "PTB", m: result.quality.salt, d: 1 },
                    ].map((row) => (
                      <tr key={row.name} className="border-b border-border h-11">
                        <td className="font-medium">{row.name}</td>
                        <td className="text-right">
                          {fmtNum(row.m.value, row.d)} <span className="text-muted-foreground">{row.unit}</span>
                          <div className="sm:hidden text-xs leading-4 text-muted-foreground">
                            spec &lt; {fmtNum(row.m.spec, row.d)} · aim ≤ {fmtNum(row.m.target, row.d)}
                          </div>
                        </td>
                        <td className="text-right text-muted-foreground hidden sm:table-cell">
                          &lt; {fmtNum(row.m.spec, row.d)}
                        </td>
                        <td className="text-right text-muted-foreground hidden sm:table-cell">
                          ≤ {fmtNum(row.m.target, row.d)}
                        </td>
                        <td className="pl-4 hidden sm:table-cell">
                          <SpecMeter value={row.m.value} spec={row.m.spec} tone={QUALITY_TONE[row.m.level]} />
                        </td>
                        <td className="text-right">
                          <StatusBadge tone={QUALITY_TONE[row.m.level]}>{QUALITY_LABEL[row.m.level]}</StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.rateAtBandMidLPerDay !== null ? (
                <p className="text-xs leading-4 text-muted-foreground">
                  Pump rate for the middle of the band at this flow:{" "}
                  <span className="text-foreground">{fmtNum(result.rateAtBandMidLPerDay, 0)} L/day</span>. Engineer
                  approval required.
                </p>
              ) : null}
            </div>
          )}
        </Panel>
      }
    />
  );
}
