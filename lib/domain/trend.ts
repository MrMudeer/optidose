import { rateForDoseLPerDay } from "./dose";
import type { SpecSettings } from "./settings";

export type LabResult = { date: string; doseppm: number; bswPct: number; saltPtb: number; oilInWaterppm: number };

export type TrendStatus = "improving" | "stable" | "getting_worse" | "off_spec";

export const TREND_LABEL: Record<TrendStatus, string> = {
  improving: "Improving",
  stable: "Stable",
  getting_worse: "Getting worse",
  off_spec: "Off spec",
};

/** BS&W change (percentage points) between the two 3-result windows that counts as a real trend. */
export const TREND_THRESHOLD_PCT_POINTS = 0.03;

export type Trend = {
  status: TrendStatus;
  /** Average BS&W of the last 3 results and of the 3 before them. */
  recentBswPct: number;
  previousBswPct: number;
  /** recent − previous (negative = better). */
  changePctPoints: number;
  latest: LabResult;
};

const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const byDate = (rs: LabResult[]) => [...rs].sort((a, b) => a.date.localeCompare(b.date));

/** Off spec (latest result at or above a spec limit) overrides everything; otherwise last 3 vs previous 3 BS&W averages. */
export function trendFor(results: LabResult[], spec: SpecSettings): Trend | null {
  const rs = byDate(results);
  if (rs.length < 6) return null;
  const latest = rs[rs.length - 1];
  const recentBswPct = avg(rs.slice(-3).map((r) => r.bswPct));
  const previousBswPct = avg(rs.slice(-6, -3).map((r) => r.bswPct));
  const changePctPoints = recentBswPct - previousBswPct;
  let status: TrendStatus;
  if (latest.bswPct >= spec.bswSpecPct || latest.saltPtb >= spec.saltSpecPtb) status = "off_spec";
  else if (changePctPoints <= -TREND_THRESHOLD_PCT_POINTS + 1e-9) status = "improving";
  else if (changePctPoints >= TREND_THRESHOLD_PCT_POINTS - 1e-9) status = "getting_worse";
  else status = "stable";
  return { status, recentBswPct, previousBswPct, changePctPoints, latest };
}

/** Severity for sorting "Needs attention" (higher = worse). */
export function severity(t: Trend, spec: SpecSettings): number {
  const base = { off_spec: 3, getting_worse: 2, stable: 1, improving: 0 }[t.status];
  return base * 10 + t.latest.bswPct / spec.bswSpecPct;
}

export type PeriodAverages = {
  from: string;
  to: string;
  count: number;
  bswPct: number;
  saltPtb: number;
  oilInWaterppm: number;
  doseppm: number;
  costKdPerDay: number;
};

export type ComparisonMode = "two_weeks" | "dose_change";

export type Comparison = { before: PeriodAverages | null; after: PeriodAverages | null; labels: [string, string] };

function averages(rs: LabResult[], flowBblPerDay: number, priceKdPerL: number): PeriodAverages | null {
  if (rs.length === 0) return null;
  const doseppm = avg(rs.map((r) => r.doseppm));
  return {
    from: rs[0].date,
    to: rs[rs.length - 1].date,
    count: rs.length,
    bswPct: avg(rs.map((r) => r.bswPct)),
    saltPtb: avg(rs.map((r) => r.saltPtb)),
    oilInWaterppm: avg(rs.map((r) => r.oilInWaterppm)),
    doseppm,
    costKdPerDay: rateForDoseLPerDay(doseppm, flowBblPerDay) * priceKdPerL,
  };
}

const DAY_MS = 86_400_000;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY_MS;

/**
 * two_weeks: last 14 days (up to the latest result) vs the 14 days before.
 * dose_change: results before the dose change date vs on/after it.
 */
export function comparePeriods(
  results: LabResult[],
  mode: ComparisonMode,
  doseChangeDate: string,
  flowBblPerDay: number,
  priceKdPerL: number,
): Comparison {
  const rs = byDate(results);
  if (rs.length === 0) return { before: null, after: null, labels: ["Before", "After"] };
  if (mode === "dose_change") {
    return {
      before: averages(rs.filter((r) => r.date < doseChangeDate), flowBblPerDay, priceKdPerL),
      after: averages(rs.filter((r) => r.date >= doseChangeDate), flowBblPerDay, priceKdPerL),
      labels: ["Before dose change", "After dose change"],
    };
  }
  const last = rs[rs.length - 1].date;
  const recent = rs.filter((r) => daysBetween(r.date, last) < 14);
  const previous = rs.filter((r) => daysBetween(r.date, last) >= 14 && daysBetween(r.date, last) < 28);
  return {
    before: averages(previous, flowBblPerDay, priceKdPerL),
    after: averages(recent, flowBblPerDay, priceKdPerL),
    labels: ["Previous 2 weeks", "Last 2 weeks"],
  };
}

const f = (n: number, d: number) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Rule-based verdict (used when the AI is unavailable): what is happening, likely reason, next step. */
export function ruleVerdict(t: Trend, c: Comparison, spec: SpecSettings, doseChangeNote: string): string {
  const doseMoved =
    c.before && c.after ? c.after.doseppm - c.before.doseppm : 0;
  const what = `BS&W averaged ${f(t.recentBswPct, 2)} % over the last 3 results vs ${f(t.previousBswPct, 2)} % before (spec < ${f(spec.bswSpecPct, 2)} %), so the point is ${TREND_LABEL[t.status].toLowerCase()}.`;
  let why: string;
  let next: string;
  switch (t.status) {
    case "off_spec":
      why =
        doseMoved < 0
          ? `The change came after the dose went down (${doseChangeNote}), so it is likely under-treated.`
          : doseMoved > 0
            ? `Quality got worse even with more chemical (${doseChangeNote}), which points to over-treatment or a process change.`
            : `The dose did not change, so a process change (flow, water, temperature) is the likely cause.`;
      next =
        doseMoved > 0
          ? "Run a bottle test before adding more chemical, and check the separator conditions."
          : "Review the dose in Dose Advisor and restore treatment, then re-sample within 24 hours.";
      break;
    case "getting_worse":
      why =
        doseMoved === 0
          ? `The dose did not change (${doseChangeNote}), so the crude or process has likely changed.`
          : `It follows the dose change (${doseChangeNote}).`;
      next = "Sample more often this week and re-check the dose before it goes off spec.";
      break;
    case "improving":
      why = `It follows the dose change (${doseChangeNote}).`;
      next = "Keep the current dose and confirm with the next two lab results.";
      break;
    default:
      why = `Results are steady after the last change (${doseChangeNote}).`;
      next = "No action needed; check the Sweet Spot to see if a lower dose would still keep it in spec.";
  }
  return `${what} ${why} ${next}`;
}
