"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Info, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
  BandGauge,
  EmptyOutput,
  FeatureShell,
  Panel,
  QualityBar,
  StatusBadge,
  type Tone,
} from "@/components/feature/feature-shell";
import { NumberField, parseNumber } from "@/components/feature/number-field";
import {
  checkDose,
  STATUS_LABEL,
  validateDoseCheck,
  type DoseCheckInput,
  type DoseStatus,
} from "@/lib/domain/dose-check";
import type { QualityLevel } from "@/lib/domain/quality";
import { bswAimPct, DEFAULT_SPEC, saltAimPtb } from "@/lib/domain/settings";
import { AdvisorTabs, Notice, StepBar } from "@/components/workflow/step-bar";
import { DEFAULT_POINT_ID, POINTS, resolvePoint, SECOND_SAMPLE_POINT_ID, type Point } from "@/lib/points";
import { fmtNum } from "@/lib/format";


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

export function QuickCheckClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const urlPoint = searchParams.get("point");
  const [initial] = useState(() => resolvePoint(urlPoint));
  const [pointId, setPointId] = useState<string>(initial.point.id);
  // A link with ?point=… opens that point filled in; a bare link starts empty (Load sample fills it).
  const [fields, setFields] = useState<Fields>(() => (urlPoint && !initial.unknown ? fieldsFromPoint(initial.point) : EMPTY));
  const [unknownNotice, setUnknownNotice] = useState(initial.unknown);
  const point = POINTS.find((p) => p.id === pointId) ?? POINTS[0];

  const set = (k: keyof Fields) => (v: string) => setFields((f) => ({ ...f, [k]: v }));

  const selectPoint = (p: Point) => {
    setPointId(p.id);
    setFields(fieldsFromPoint(p));
    setUnknownNotice(false);
    router.replace(`${pathname}?point=${encodeURIComponent(p.id)}`, { scroll: false });
  };
  const loadSample = (id: string = DEFAULT_POINT_ID) => selectPoint(POINTS.find((x) => x.id === id)!);
  const choosePoint = (id: string) => {
    const p = POINTS.find((x) => x.id === id);
    if (p) selectPoint(p);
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
    <div className="space-y-6">
      <StepBar current={1} pointId={point.id} />
      <AdvisorTabs active="quick" pointId={point.id} />
      {unknownNotice ? <Notice>That injection point was not found, so the sample point {point.name} is shown.</Notice> : null}
    <FeatureShell
      title="Dose Advisor"
      purpose="Is this injection point getting the right amount of demulsifier? Enter the pump rate, crude flow and latest lab results to get the actual dose, its status and what it costs per year."
      input={
        <Panel
          title="Inputs"
          aside={
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setFields(EMPTY)}
                className="h-9 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay"
              >
                <RotateCcw className="size-4" aria-hidden />
                Clear
              </Button>
              <Button onClick={() => loadSample()} className="h-9 rounded-lg px-4 hover:bg-primary-hover">
                Load sample
              </Button>
            </div>
          }
        >
          <div className="space-y-7">
            <FieldGroup title="Injection point">
              <div className="space-y-2">
                <Label htmlFor="point" className="sr-only">
                  Injection point
                </Label>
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
            </FieldGroup>

            <FieldGroup title="Dosing">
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
                  label="Chemical price"
                  unit="KD/L"
                  value={fields.priceKdPerL}
                  onChange={set("priceKdPerL")}
                  error={showErrors ? errors.priceKdPerL : undefined}
                  placeholder="2.2"
                />
              </div>
            </FieldGroup>

            <FieldGroup title="Latest lab results">
              <div className="grid gap-4 sm:grid-cols-2 items-end">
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
              </div>
            </FieldGroup>

            <div className="rounded-lg bg-surface-raised p-4 space-y-2 text-xs leading-[18px] text-muted-foreground">
              <p>
                <span className="text-foreground font-medium">Dose (ppm)</span> = pump rate (L/day) ÷ (crude flow
                (bbl/day) × 158.99 L/bbl) × 1,000,000
              </p>
              <p>
                Spec: BS&amp;W &lt; {DEFAULT_SPEC.bswSpecPct} % vol, salt &lt; {DEFAULT_SPEC.saltSpecPtb} PTB. Aim with
                safety margin: BS&amp;W ≤ {fmtNum(bswAimPct(DEFAULT_SPEC), 2)} % vol, salt ≤{" "}
                {fmtNum(saltAimPtb(DEFAULT_SPEC), 0)} PTB. PTB = pounds of salt per 1,000 barrels.
              </p>
              <p>
                Second sample:{" "}
                <button
                  type="button"
                  onClick={() => loadSample(SECOND_SAMPLE_POINT_ID)}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  load GC-7 Manifold B
                </button>
              </p>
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
            <div className="space-y-8">
              <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] sm:items-end">
                <div>
                  <div className="text-[13px] font-medium text-muted-foreground">Actual dose</div>
                  <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                    <span className="text-[56px] leading-[56px] font-semibold tracking-[-0.03em]">
                      {fmtNum(result.doseppm, 1)}
                    </span>
                    <span className="text-base font-medium text-muted-foreground">ppm</span>
                  </div>
                </div>
                {point.band ? (
                  <BandGauge doseppm={result.doseppm} band={point.band} tone={STATUS_TONE[result.status]} />
                ) : (
                  <p className="text-xs text-muted-foreground">No validated band yet for this point.</p>
                )}
              </div>

              <div className="grid rounded-xl bg-surface-raised sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
                <div className="p-5">
                  <div className="text-[13px] font-medium text-muted-foreground">Annual chemical cost</div>
                  <div className="mt-1.5 text-[28px] leading-9 font-semibold tracking-[-0.02em] tabular-nums">
                    {fmtNum(result.annualCostKd, 0)}{" "}
                    <span className="text-sm font-medium tracking-normal text-muted-foreground">KD/yr</span>
                  </div>
                  <div className="mt-1 text-xs leading-4 text-muted-foreground">
                    {fmtNum(input.rateLPerDay, 0)} L/day × KD {input.priceKdPerL}/L × 365
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-[13px] font-medium text-muted-foreground">Potential saving</div>
                  <div className="mt-1.5 text-[28px] leading-9 font-semibold tracking-[-0.02em] tabular-nums">
                    {result.potentialSavingKdPerYear !== null ? fmtNum(result.potentialSavingKdPerYear, 0) : "–"}{" "}
                    {result.potentialSavingKdPerYear !== null ? (
                      <span className="text-sm font-medium tracking-normal text-muted-foreground">KD/yr</span>
                    ) : null}
                  </div>
                  <div className="mt-1 text-xs leading-4 text-muted-foreground">
                    {result.potentialSavingKdPerYear !== null
                      ? `Estimate if trimmed to the band top (${point.band?.maxppm} ppm, ${fmtNum(result.rateAtBandMaxLPerDay ?? 0, 0)} L/day), quality in spec. Find the evidence-based target in Sweet Spot.`
                      : "Only shown when overdosed and quality is in spec with margin."}
                  </div>
                </div>
              </div>

              <p className="flex gap-3 text-sm leading-[22px] text-pretty">
                <Info className="size-4 mt-[3px] shrink-0 text-primary-hover" aria-hidden />
                <span>{result.reason}</span>
              </p>

              <div className="space-y-6 border-t border-border pt-6">
                <h3 className="text-[13px] font-medium text-muted-foreground">Quality vs spec (lab result entered)</h3>
                {[
                  { name: "BS&W", unit: "% vol", m: result.quality.bsw, d: 2 },
                  { name: "Salt", unit: "PTB", m: result.quality.salt, d: 1 },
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

              {result.status === "overdosed" ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-primary-soft p-4 ring-1 ring-primary/20">
                  <p className="text-sm text-foreground">
                    Overdosed. Next step: find the lowest dose that still keeps quality in spec, from this point&apos;s lab history.
                  </p>
                  <Link
                    href={`/sweet-spot?point=${encodeURIComponent(point.id)}`}
                    className={cn(buttonVariants(), "h-10 shrink-0 rounded-lg px-4 hover:bg-primary-hover")}
                  >
                    Find sweet spot
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              ) : null}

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
    </div>
  );
}

function FieldGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 text-[13px] font-semibold text-foreground">{title}</legend>
      {children}
    </fieldset>
  );
}
