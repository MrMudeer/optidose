import Link from "next/link";
import type { ReactNode } from "react";
import { AlertTriangle, ArrowRight, Coins, Droplets, Factory, Gauge, type LucideIcon } from "lucide-react";
import { StatusBadge, type Tone } from "@/components/feature/feature-shell";
import { PointsExplorer, type PointRow } from "@/components/overview/points-explorer";
import seed from "@/data/injection-points.json";
import { checkDose, STATUS_LABEL, type DoseStatus } from "@/lib/domain/dose-check";
import type { QualityLevel } from "@/lib/domain/quality";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_TONE: Record<DoseStatus, Tone> = {
  on_target: "on-target",
  overdosed: "overdosed",
  underdosed: "underdosed",
  over_treat_suspected: "overtreat",
  wrong_rate_for_flow: "neutral",
  check_process: "neutral",
  unclassified: "neutral",
};
const QUALITY_DOT: Record<QualityLevel, string> = { ok: "bg-on-target", marginal: "bg-neutral", off: "bg-overdosed" };
const DOT_BG: Record<Tone, string> = {
  "on-target": "bg-on-target",
  overdosed: "bg-overdosed",
  underdosed: "bg-underdosed",
  overtreat: "bg-overtreat",
  neutral: "bg-neutral",
};

// Each point's latest lab result run through the dose check logic (lib/domain/dose-check).
const ROWS = seed.points.map((p) => ({
  point: p,
  result: checkDose({ ...p.latest, band: p.band, referenceFlowBblPerDay: p.referenceFlowBblPerDay }, DEFAULT_SPEC),
}));
// Names stay in full: GC-4 and GC-7 both have a "Manifold A".
const short = (name: string) => name;

export default function Home() {
  const savingKd = ROWS.reduce((s, r) => s + (r.result.potentialSavingKdPerYear ?? 0), 0);
  const savers = ROWS.filter((r) => r.result.potentialSavingKdPerYear);
  const overdosed = ROWS.filter((r) => r.result.status === "overdosed");
  const bswInSpec = ROWS.filter((r) => r.result.quality.bsw.level !== "off").length;
  const worstBsw = ROWS.reduce((w, r) => (r.result.quality.bsw.value > w.result.quality.bsw.value ? r : w));
  const spendKd = ROWS.reduce((s, r) => s + r.result.annualCostKd, 0);
  const bswScaleMax = Math.max(DEFAULT_SPEC.bswSpecPct * 2, worstBsw.result.quality.bsw.value * 1.1);
  const bswPct = (v: number) => `${Math.min(100, (v / bswScaleMax) * 100)}%`;
  const attention = savers[0] ?? overdosed[0];

  const rows: PointRow[] = ROWS.map(({ point, result }) => ({
    id: point.id,
    name: point.name,
    shortName: short(point.name),
    band: point.band,
    doseppm: result.doseppm,
    bsw: { value: result.quality.bsw.value, spec: result.quality.bsw.spec, level: result.quality.bsw.level },
    salt: { value: result.quality.salt.value, spec: result.quality.salt.spec, level: result.quality.salt.level },
    annualCostKd: result.annualCostKd,
    potentialSavingKd: result.potentialSavingKdPerYear,
    statusLabel: STATUS_LABEL[result.status],
    tone: STATUS_TONE[result.status],
    reason: result.reason,
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-[32px] leading-10 font-semibold tracking-[-0.025em]">Overview</h1>
          <p className="text-sm leading-[22px] text-muted-foreground max-w-[68ch]">
            {ROWS.length} injection points at gathering centres {seed.gatheringCentre}, checked against spec (BS&amp;W &lt;{" "}
            {DEFAULT_SPEC.bswSpecPct} % vol, salt &lt; {DEFAULT_SPEC.saltSpecPtb} PTB) from their latest lab results.
          </p>
        </div>
      </div>

      <section aria-label="Key figures" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          icon={Coins}
          label="Potential saving"
          value={fmtNum(savingKd, 0)}
          unit="KD/yr"
          highlight
          badge={<StatusBadge tone="neutral">Potential</StatusBadge>}
          caption={
            savers.length
              ? savers
                  .map(
                    (r) =>
                      `${short(r.point.name)}: BS&W ${fmtNum(r.result.quality.bsw.value, 2)} % vol, salt ${fmtNum(r.result.quality.salt.value, 1)} PTB, in spec`,
                  )
                  .join(" · ") + ". Needs a step-down trial to prove."
              : "No overdosed point with quality in spec."
          }
          decor={<BarsDecor />}
        />
        <Kpi
          icon={Gauge}
          label="Points overdosed"
          value={String(overdosed.length)}
          unit={`of ${ROWS.length}`}
          caption="Dose above the point's validated band with quality in spec. Above-band points with poor quality show as Over-treat."
        >
          <div className="flex gap-1.5" aria-hidden>
            {ROWS.map((r) => (
              <span key={r.point.id} className={cn("h-1.5 flex-1 rounded-full", DOT_BG[STATUS_TONE[r.result.status]])} />
            ))}
          </div>
        </Kpi>
        <Kpi
          icon={Droplets}
          label="BS&W vs spec"
          value={String(bswInSpec)}
          unit={`of ${ROWS.length} in spec`}
          caption={`Spec < ${fmtNum(DEFAULT_SPEC.bswSpecPct, 2)} % vol · worst ${fmtNum(worstBsw.result.quality.bsw.value, 2)} % vol (${short(worstBsw.point.name)})`}
        >
          <div className="relative h-5" aria-hidden>
            <div className="absolute inset-x-0 top-2 h-1 rounded-full bg-surface-overlay" />
            <div className="absolute -top-0.5 h-6 w-0.5 rounded-full bg-chart-spec" style={{ left: bswPct(DEFAULT_SPEC.bswSpecPct) }} />
            {ROWS.map((r) => (
              <span
                key={r.point.id}
                className={cn("absolute top-1 size-3 -translate-x-1/2 rounded-full ring-2 ring-white", QUALITY_DOT[r.result.quality.bsw.level])}
                style={{ left: bswPct(r.result.quality.bsw.value) }}
              />
            ))}
          </div>
        </Kpi>
        <Kpi
          icon={Factory}
          label="Chemical spend"
          value={fmtNum(spendKd, 0)}
          unit="KD/yr"
          caption="Current pump rates × price × 365, all points."
          decor={<SkylineDecor />}
        />
      </section>

      {attention ? (
        <section
          aria-label="Needs attention"
          className="glass rounded-2xl flex flex-col sm:flex-row sm:items-center gap-4 px-6 py-5 border-overdosed/20! bg-[linear-gradient(90deg,rgba(220,38,38,0.06),#FFFFFF_60%)]!"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-overdosed/10 text-overdosed ring-1 ring-overdosed/20">
            <AlertTriangle className="size-5" strokeWidth={1.75} aria-hidden />
          </span>
          <div className="flex-1 min-w-0">
            <h2 className="text-[15px] font-semibold">Your attention is needed</h2>
            <p className="mt-0.5 text-sm text-muted-foreground text-pretty">
              {attention.point.name} is <span className="text-overdosed font-medium">overdosed</span>:{" "}
              {fmtNum(attention.result.doseppm, 1)} ppm against a band of {attention.point.band?.minppm}–
              {attention.point.band?.maxppm} ppm
              {attention.result.potentialSavingKdPerYear
                ? `, with BS&W ${fmtNum(attention.result.quality.bsw.value, 2)} % vol (spec < ${fmtNum(attention.result.quality.bsw.spec, 2)}) and salt ${fmtNum(attention.result.quality.salt.value, 1)} PTB (spec < ${fmtNum(attention.result.quality.salt.spec, 1)}) in spec. Potential saving about ${fmtNum(attention.result.potentialSavingKdPerYear, 0)} KD/yr.`
                : "."}
            </p>
          </div>
          <Link
            href={`/sweet-spot?point=${encodeURIComponent(attention.point.id)}`}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium ring-1 ring-border transition-colors duration-150 ease-out hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-primary"
          >
            Find its sweet spot
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      ) : null}

      <PointsExplorer rows={rows} initialId={(attention ?? ROWS[0]).point.id} />
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  unit,
  caption,
  badge,
  highlight,
  decor,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
  caption?: string;
  badge?: ReactNode;
  highlight?: boolean;
  decor?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={cn("glass rounded-2xl p-6 flex flex-col overflow-hidden min-w-0", false)}>
      {decor ? <div className="pointer-events-none absolute right-0 bottom-0 w-32 opacity-90 hidden sm:block">{decor}</div> : null}
      <div className="relative flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex size-11 items-center justify-center rounded-xl ring-1",
            highlight
              ? "bg-primary-soft text-primary ring-primary/20"
              : "bg-surface-raised text-muted-foreground ring-border",
          )}
        >
          <Icon className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        {badge}
      </div>
      <h2 className="relative mt-5 text-[13px] font-medium text-muted-foreground">{label}</h2>
      <div
        className={cn(
          "relative mt-1.5 flex flex-wrap items-baseline gap-x-2 text-[34px] leading-10 font-semibold tracking-[-0.025em]",
          false,
        )}
      >
        <span>{value}</span>
        {unit ? <span className="text-sm font-medium tracking-normal text-muted-foreground">{unit}</span> : null}
      </div>
      {caption ? <p className="relative mt-2 text-xs leading-[18px] text-muted-foreground text-pretty">{caption}</p> : null}
      {children ? <div className="relative mt-auto pt-5">{children}</div> : null}
    </section>
  );
}

function BarsDecor() {
  return (
    <svg viewBox="0 0 160 70" className="w-full text-primary" aria-hidden>
      {[14, 22, 30, 42, 56].map((h, i) => (
        <rect key={i} x={70 + i * 18} y={70 - h} width="11" height={h} rx="2" fill="currentColor" opacity={0.08 + i * 0.05} />
      ))}
    </svg>
  );
}

function SkylineDecor() {
  return (
    <svg viewBox="0 0 160 70" className="w-full text-primary" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <g opacity="0.3" strokeLinejoin="round">
        <rect x="62" y="38" width="18" height="32" rx="2" />
        <rect x="84" y="28" width="14" height="42" rx="2" />
        <path d="M108 70 V18 M104 70 l4 -52 l4 52" />
        <rect x="120" y="44" width="30" height="26" rx="3" />
        <path d="M40 69.5 H160" />
      </g>
    </svg>
  );
}
