import { annualCostKd, rateForDoseLPerDay } from "./dose";

export type StepDownInput = {
  currentDoseppm: number;
  targetDoseppm: number;
  /** Engineer-set floor; the plan never goes below max(target, floor). */
  floorDoseppm: number;
  /** Fractional cut per step, e.g. 0.1 = −10 %. */
  stepFraction: number;
  holdDays: number;
  flowBblPerDay: number;
  priceKdPerL: number;
};

export type StepDownStep = {
  index: number;
  doseppm: number;
  rateLPerDay: number;
  startDay: number;
  endDay: number;
  /** Projected saving during this hold vs the starting dose (Potential). */
  holdSavingKd: number;
  cumulativeSavingKd: number;
};

export type StepDownPlan = {
  stopDoseppm: number;
  startRateLPerDay: number;
  steps: StepDownStep[];
  totalDays: number;
  /** Projected saving over the trial itself. */
  trialSavingKd: number;
  /** Projected yearly saving once the final step holds (Potential until the trial completes). */
  annualSavingAtEndKd: number;
};

export type StepDownErrors = Partial<Record<keyof StepDownInput, string>>;

export const MAX_STEPS = 20;

export function validateStepDown(i: StepDownInput): StepDownErrors {
  const e: StepDownErrors = {};
  const ok = (v: number, min: number, max: number) => Number.isFinite(v) && v >= min && v <= max;
  if (!ok(i.currentDoseppm, 0.1, 1000)) e.currentDoseppm = "Current dose must be above 0 and up to 1,000 ppm.";
  if (!ok(i.targetDoseppm, 0.1, 1000)) e.targetDoseppm = "Target dose must be above 0 and up to 1,000 ppm.";
  else if (!e.currentDoseppm && i.targetDoseppm >= i.currentDoseppm)
    e.targetDoseppm = "Target must be below the current dose.";
  if (!ok(i.floorDoseppm, 0, 1000)) e.floorDoseppm = "Floor must be from 0 to 1,000 ppm.";
  else if (!e.currentDoseppm && i.floorDoseppm >= i.currentDoseppm) e.floorDoseppm = "Floor must be below the current dose.";
  if (!ok(i.stepFraction, 0.01, 0.5)) e.stepFraction = "Step must be from 1 to 50 %.";
  if (!ok(i.holdDays, 1, 30) || !Number.isInteger(i.holdDays)) e.holdDays = "Hold time must be a whole number of days, 1 to 30.";
  if (!ok(i.flowBblPerDay, 1, 2_000_000)) e.flowBblPerDay = "Flow must be above 0 and up to 2,000,000 bbl/day.";
  if (!ok(i.priceKdPerL, 0, 100)) e.priceKdPerL = "Price must be from 0 to 100 KD/L.";
  if (Object.keys(e).length === 0) {
    const stop = Math.max(i.targetDoseppm, i.floorDoseppm);
    const n = Math.ceil(Math.log(stop / i.currentDoseppm) / Math.log(1 - i.stepFraction));
    if (!Number.isFinite(n) || n > MAX_STEPS) e.stepFraction = `That would take more than ${MAX_STEPS} steps. Use a bigger step.`;
  }
  return e;
}

export function planStepDown(i: StepDownInput): StepDownPlan {
  const stopDoseppm = Math.max(i.targetDoseppm, i.floorDoseppm);
  const startRateLPerDay = rateForDoseLPerDay(i.currentDoseppm, i.flowBblPerDay);
  const steps: StepDownStep[] = [];
  let dose = i.currentDoseppm;
  let cumulative = 0;
  while (dose > stopDoseppm + 1e-9 && steps.length < MAX_STEPS) {
    const next = dose * (1 - i.stepFraction);
    // A last step under 0.5 ppm is not worth a separate hold: go straight to the stop dose.
    dose = next - stopDoseppm < 0.5 ? stopDoseppm : next;
    const rate = rateForDoseLPerDay(dose, i.flowBblPerDay);
    const holdSavingKd = (startRateLPerDay - rate) * i.priceKdPerL * i.holdDays;
    cumulative += holdSavingKd;
    const index = steps.length + 1;
    steps.push({
      index,
      doseppm: dose,
      rateLPerDay: rate,
      startDay: (index - 1) * i.holdDays + 1,
      endDay: index * i.holdDays,
      holdSavingKd,
      cumulativeSavingKd: cumulative,
    });
  }
  const last = steps[steps.length - 1];
  return {
    stopDoseppm,
    startRateLPerDay,
    steps,
    totalDays: steps.length * i.holdDays,
    trialSavingKd: cumulative,
    annualSavingAtEndKd: last ? annualCostKd(startRateLPerDay - last.rateLPerDay, i.priceKdPerL) : 0,
  };
}
