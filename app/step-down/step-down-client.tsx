"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, RotateCcw, Undo2, FlaskConical, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { EmptyOutput, FeatureShell, Panel, StatusBadge } from "@/components/feature/feature-shell";
import { NumberField, parseNumber } from "@/components/feature/number-field";
import { Notice, StepBar } from "@/components/workflow/step-bar";
import { bswAimPct, DEFAULT_SPEC, saltAimPtb } from "@/lib/domain/settings";
import { planStepDown, validateStepDown, type StepDownInput } from "@/lib/domain/step-down";
import { findSweetSpot } from "@/lib/domain/sweet-spot";
import { fmtNum } from "@/lib/format";
import { currentFor, DEFAULT_POINT_ID, historyFor, POINTS, resolvePoint, type Point } from "@/lib/points";

type Fields = { current: string; target: string; floor: string; step: string; hold: string; flow: string; price: string };

/** The target Sweet Spot supports for a point's seeded history, or null. */
function supportedTarget(point: Point): number | null {
  const h = historyFor(point.id);
  const c = currentFor(point);
  const r = findSweetSpot(h.rows, DEFAULT_SPEC, {
    injectionPointId: point.id,
    currentDoseppm: c.doseppm,
    flowBblPerDay: c.flowBblPerDay,
    priceKdPerL: c.priceKdPerL,
    bottleTest: h.bottleTest,
  });
  return r.ok ? r.recommendedDoseppm : null;
}

type Overrides = { target: number | null; current: number | null; flow: number | null; price: number | null };
const NO_OVERRIDES: Overrides = { target: null, current: null, flow: null, price: null };

function fieldsFor(point: Point, o: Overrides): Fields {
  const c = currentFor(point);
  const t = o.target ?? supportedTarget(point);
  return {
    current: fmtNum(o.current ?? c.doseppm, 1),
    target: t !== null ? String(t) : "",
    floor: t !== null ? String(t) : "",
    step: "10",
    hold: "3",
    flow: fmtNum(o.flow ?? c.flowBblPerDay, 0),
    price: String(o.price ?? c.priceKdPerL),
  };
}

/** URL numbers are unverified input: accept only finite positive values in range. */
function urlNumber(v: string | null, max = 1000): number | null {
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n <= max ? n : null;
}

export function StepDownClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [initial] = useState(() => {
    const r = resolvePoint(searchParams.get("point"));
    // Values from the link are only used for a known point (they come from Sweet Spot); otherwise start from the sample.
    const o: Overrides = r.unknown
      ? NO_OVERRIDES
      : {
          target: urlNumber(searchParams.get("doseppm")),
          current: urlNumber(searchParams.get("current")),
          flow: urlNumber(searchParams.get("flow"), 2_000_000),
          price: urlNumber(searchParams.get("price"), 100),
        };
    return { ...r, o };
  });
  const [pointId, setPointId] = useState(initial.point.id);
  const [fields, setFields] = useState<Fields>(() => fieldsFor(initial.point, initial.o));
  const [unknownNotice, setUnknownNotice] = useState(initial.unknown);
  const point = POINTS.find((p) => p.id === pointId) ?? POINTS[0];
  const set = (k: keyof Fields) => (v: string) => setFields((f) => ({ ...f, [k]: v }));

  const selectPoint = (p: Point) => {
    setPointId(p.id);
    setFields(fieldsFor(p, NO_OVERRIDES));
    setUnknownNotice(false);
    router.replace(`${pathname}?point=${encodeURIComponent(p.id)}`, { scroll: false });
  };
  const loadSample = () => selectPoint(POINTS.find((p) => p.id === DEFAULT_POINT_ID)!);

  const { input, errors, plan } = (() => {
    const input: StepDownInput = {
      currentDoseppm: parseNumber(fields.current),
      targetDoseppm: parseNumber(fields.target),
      floorDoseppm: parseNumber(fields.floor),
      stepFraction: parseNumber(fields.step) / 100,
      holdDays: parseNumber(fields.hold),
      flowBblPerDay: parseNumber(fields.flow),
      priceKdPerL: parseNumber(fields.price),
    };
    const errors = validateStepDown(input);
    return { input, errors, plan: Object.keys(errors).length === 0 ? planStepDown(input) : null };
  })();

  const supported = supportedTarget(point);
  const targetVerified = supported !== null && Number.isFinite(input.targetDoseppm) && Math.abs(supported - input.targetDoseppm) < 1e-9;
  const aimBsw = bswAimPct(DEFAULT_SPEC);
  const aimSalt = saltAimPtb(DEFAULT_SPEC);
  const stepDownQuery = `point=${encodeURIComponent(point.id)}${Number.isFinite(input.targetDoseppm) ? `&doseppm=${input.targetDoseppm}` : ""}`;

  return (
    <div className="space-y-6">
      <StepBar current={3} pointId={point.id} stepDownQuery={stepDownQuery} />
      {unknownNotice ? <Notice>That injection point was not found, so the sample point {point.name} is shown.</Notice> : null}
      <FeatureShell
        title="Step-Down Plan"
        purpose="A safe, step-by-step trial to bring the dose down to the target, with lab sampling, success criteria and a roll-back rule at every step. OPTIDOSE recommends; the engineer approves and runs the trial."
        input={
          <Panel
            title="Inputs"
            aside={
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setFields({ current: "", target: "", floor: "", step: "10", hold: "3", flow: "", price: "" })}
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
                <Label htmlFor="sd-point" className="sr-only">
                  Injection point
                </Label>
                <select
                  id="sd-point"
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
                <StatusBadge tone="neutral">Illustrative data</StatusBadge>
              </fieldset>
              <fieldset>
                <legend className="mb-3 text-[13px] font-semibold text-foreground">Doses</legend>
                <div className="grid gap-4 sm:grid-cols-3">
                  <NumberField label="Current dose" unit="ppm" value={fields.current} onChange={set("current")} error={errors.currentDoseppm} />
                  <NumberField label="Target dose" unit="ppm" value={fields.target} onChange={set("target")} error={errors.targetDoseppm} />
                  <NumberField label="Engineer floor" unit="ppm" value={fields.floor} onChange={set("floor")} error={errors.floorDoseppm} />
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-3 text-[13px] font-semibold text-foreground">Trial settings</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <NumberField label="Cut per step" unit="%" value={fields.step} onChange={set("step")} error={errors.stepFraction} />
                  <NumberField label="Hold per step" unit="days" value={fields.hold} onChange={set("hold")} error={errors.holdDays} />
                  <NumberField label="Wet-crude flow" unit="bbl/day" value={fields.flow} onChange={set("flow")} error={errors.flowBblPerDay} />
                  <NumberField label="Price" unit="KD/L" value={fields.price} onChange={set("price")} error={errors.priceKdPerL} />
                </div>
              </fieldset>
              <p className="rounded-lg bg-surface-raised p-4 text-xs leading-[18px] text-muted-foreground">
                The plan never goes below the higher of the target and the engineer floor. Each step cuts the dose by the set
                percentage and holds it while the lab checks quality.
              </p>
            </div>
          </Panel>
        }
        output={
          <Panel
            title="Result"
            aside={
              plan ? (
                targetVerified ? (
                  <StatusBadge tone="on-target">Target supported by Sweet Spot</StatusBadge>
                ) : (
                  <StatusBadge tone="neutral">Unverified target</StatusBadge>
                )
              ) : null
            }
          >
            {!plan ? (
              <EmptyOutput>Fix the highlighted inputs to see the plan.</EmptyOutput>
            ) : (
              <div className="space-y-8">
                {!targetVerified ? (
                  <Notice>
                    This target is not confirmed by {point.name}&apos;s lab history
                    {supported !== null ? ` (Sweet Spot supports ${fmtNum(supported, 1)} ppm)` : " (no supported target on file)"}.
                    Check it in Sweet Spot before trialling.
                  </Notice>
                ) : null}

                <div className="grid rounded-xl bg-surface-raised sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
                  <Figure label="Steps" value={String(plan.steps.length)} unit={`× ${fmtNum(input.holdDays, 0)} days`} hint={`${fmtNum(input.currentDoseppm, 1)} → ${fmtNum(plan.stopDoseppm, 1)} ppm`} />
                  <Figure label="Trial length" value={String(plan.totalDays)} unit="days" hint={`Projected saving during trial: ${fmtNum(plan.trialSavingKd, 0)} KD (potential)`} />
                  <Figure label="Potential saving" value={fmtNum(plan.annualSavingAtEndKd, 0)} unit="KD/yr" hint="Once the final step holds in spec. Achieved only after the trial completes." />
                </div>

                <div>
                  <h3 className="text-[15px] font-semibold">Steps</h3>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-sm tabular-nums">
                      <thead className="text-xs text-muted-foreground">
                        <tr className="border-b border-border">
                          <th className="h-9 text-left font-medium">Step</th>
                          <th className="h-9 text-right font-medium">Dose (ppm)</th>
                          <th className="h-9 text-right font-medium">Pump rate (L/day)</th>
                          <th className="h-9 pl-4 text-right font-medium">Days</th>
                          <th className="h-9 text-right font-medium">Cumulative saving (KD)</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="border-b border-border h-11 text-muted-foreground">
                          <td>Start (current dose)</td>
                          <td className="text-right">{fmtNum(input.currentDoseppm, 1)}</td>
                          <td className="text-right">{fmtNum(plan.startRateLPerDay, 0)}</td>
                          <td className="text-right">–</td>
                          <td className="text-right">–</td>
                        </tr>
                        {plan.steps.map((s) => (
                          <tr key={s.index} className="border-b border-border h-11">
                            <td className="font-medium">Step {s.index}</td>
                            <td className="text-right">{fmtNum(s.doseppm, 1)}</td>
                            <td className="text-right">{fmtNum(s.rateLPerDay, 0)}</td>
                            <td className="pl-4 text-right">
                              {s.startDay}–{s.endDay}
                            </td>
                            <td className="text-right">{fmtNum(s.cumulativeSavingKd, 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Rule icon={FlaskConical} title="Sampling">
                    Outlet BS&amp;W and salt twice a day at every step (morning and afternoon), same sample point and method.
                  </Rule>
                  <Rule icon={CheckCircle2} title="Move to the next step">
                    Only when every scheduled sample in the hold has BS&amp;W ≤ {fmtNum(aimBsw, 2)} % vol and salt ≤{" "}
                    {fmtNum(aimSalt, 0)} PTB.
                  </Rule>
                  <Rule icon={Undo2} title="Roll back">
                    Any sample above the aim → go back one step. Any sample at or above spec (BS&amp;W {fmtNum(DEFAULT_SPEC.bswSpecPct, 2)} %, salt{" "}
                    {fmtNum(DEFAULT_SPEC.saltSpecPtb, 0)} PTB) → go back one step at once and alert the engineer. A roll-back
                    from step 1 returns to the current dose.
                  </Rule>
                </div>

                <p className="flex items-start gap-3 rounded-xl bg-surface-raised p-4 text-sm">
                  <ShieldAlert className="size-4 mt-[3px] shrink-0 text-primary-hover" aria-hidden />
                  <span>
                    <span className="font-medium">Engineer approval required.</span> OPTIDOSE does not control pumps. Savings stay
                    &quot;potential&quot; until the trial is completed and its lab results are recorded.
                  </span>
                </p>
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

function Rule({ icon: Icon, title, children }: { icon: typeof CheckCircle2; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl ring-1 ring-border p-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-primary" aria-hidden />
        {title}
      </div>
      <p className="mt-2 text-xs leading-[18px] text-muted-foreground">{children}</p>
    </div>
  );
}
