import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader, StatCard, StatusBadge, type Tone } from "@/components/feature/feature-shell";
import seed from "@/data/injection-points.json";
import { checkDose, STATUS_LABEL, type DoseStatus } from "@/lib/domain/dose-check";
import type { QualityLevel } from "@/lib/domain/quality";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { fmtNum } from "@/lib/format";
import { NAV_ITEMS } from "@/lib/nav";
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
const QUALITY_WORD: Record<QualityLevel, string> = { ok: "in spec", marginal: "near limit", off: "off spec" };
const DOT_BG: Record<Tone, string> = {
  "on-target": "bg-on-target",
  overdosed: "bg-overdosed",
  underdosed: "bg-underdosed",
  overtreat: "bg-overtreat",
  neutral: "bg-neutral",
};

// Each point's latest lab result run through the same Dose Check logic as the feature page.
const ROWS = seed.points.map((p) => ({
  point: p,
  result: checkDose({ ...p.latest, band: p.band, referenceFlowBblPerDay: p.referenceFlowBblPerDay }, DEFAULT_SPEC),
}));

export default function Home() {
  const savingKd = ROWS.reduce((s, r) => s + (r.result.potentialSavingKdPerYear ?? 0), 0);
  const savingPoints = ROWS.filter((r) => r.result.potentialSavingKdPerYear).length;
  const overdosed = ROWS.filter((r) => r.result.status === "overdosed").length;
  const bswInSpec = ROWS.filter((r) => r.result.quality.bsw.level !== "off").length;
  const worstBsw = ROWS.reduce((w, r) => (r.result.quality.bsw.value > w.result.quality.bsw.value ? r : w));
  const spendKd = ROWS.reduce((s, r) => s + r.result.annualCostKd, 0);
  const bswScaleMax = Math.max(DEFAULT_SPEC.bswSpecPct * 2, worstBsw.result.quality.bsw.value * 1.1);
  const bswPct = (v: number) => `${Math.min(100, (v / bswScaleMax) * 100)}%`;

  return (
    <div className="space-y-10">
      <PageHeader
        title={`Gathering Centre ${seed.gatheringCentre}`}
        purpose={`${ROWS.length} injection points, checked against spec (BS&W < ${DEFAULT_SPEC.bswSpecPct} % vol, salt < ${DEFAULT_SPEC.saltSpecPtb} PTB) from their latest lab results. OPTIDOSE finds the lowest dose and cheapest product that keep the oil in spec.`}
        actions={
          <Link
            href="/dose-check"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Check a dose
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      />

      <section aria-label="Key figures" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          hero
          label="Potential saving"
          value={fmtNum(savingKd, 0)}
          unit="KD/yr"
          badge={<StatusBadge tone="neutral">Potential</StatusBadge>}
          caption={`From ${savingPoints} overdosed point${savingPoints === 1 ? "" : "s"} with quality in spec. Needs step-down trials to prove.`}
        >
          <ul className="space-y-1 text-xs leading-[18px] text-muted-foreground">
            {ROWS.filter((r) => r.result.potentialSavingKdPerYear).map((r) => (
              <li key={r.point.id}>
                <span className="text-foreground font-medium">{r.point.name.replace(`${seed.gatheringCentre} `, "")}</span>
                {" · "}BS&amp;W {fmtNum(r.result.quality.bsw.value, 2)} % vol (spec &lt; {fmtNum(r.result.quality.bsw.spec, 2)})
                {" · "}salt {fmtNum(r.result.quality.salt.value, 1)} PTB (spec &lt; {fmtNum(r.result.quality.salt.spec, 1)})
              </li>
            ))}
          </ul>
        </StatCard>
        <StatCard
          label="Points overdosed"
          value={String(overdosed)}
          unit={`of ${ROWS.length}`}
          caption="Classified Overdosed by Dose Check. Above-band points with poor quality show as Over-treat instead."
        >
          <div className="flex gap-1.5" aria-hidden>
            {ROWS.map((r) => (
              <span key={r.point.id} className={cn("h-2 flex-1 rounded-full", DOT_BG[STATUS_TONE[r.result.status]])} />
            ))}
          </div>
        </StatCard>
        <StatCard
          label="BS&W vs spec"
          value={`${bswInSpec}`}
          unit={`of ${ROWS.length} in spec`}
          caption={`Spec < ${fmtNum(DEFAULT_SPEC.bswSpecPct, 2)} % vol · worst ${fmtNum(worstBsw.result.quality.bsw.value, 2)} % vol (${worstBsw.point.name.replace(`${seed.gatheringCentre} `, "")})`}
        >
          <div className="relative h-5" aria-hidden>
            <div className="absolute inset-x-0 top-2 h-1 rounded-full bg-surface-raised" />
            <div className="absolute -top-0.5 h-6 w-0.5 rounded-full bg-chart-spec" style={{ left: bswPct(DEFAULT_SPEC.bswSpecPct) }} />
            {ROWS.map((r) => (
              <span
                key={r.point.id}
                className={cn("absolute top-1 size-3 -translate-x-1/2 rounded-full ring-2 ring-card", QUALITY_DOT[r.result.quality.bsw.level])}
                style={{ left: bswPct(r.result.quality.bsw.value) }}
              />
            ))}
          </div>
        </StatCard>
        <StatCard
          label="Chemical spend"
          value={fmtNum(spendKd, 0)}
          unit="KD/yr"
          caption="Current pump rates × price × 365, all points."
        />
      </section>

      <section className="rounded-xl bg-card">
        <header className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6 pb-4">
          <div className="space-y-1">
            <h2 className="text-[15px] font-semibold leading-[22px]">Injection points</h2>
            <p className="text-xs text-muted-foreground">Latest lab result per point · dose band is illustrative</p>
          </div>
          <Link href="/dose-check" className="text-sm font-medium text-primary-hover hover:underline underline-offset-4">
            Open Dose Check
          </Link>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead>
              <tr className="border-y border-border text-xs font-medium text-muted-foreground">
                <th className="h-10 pl-6 text-left font-medium">Injection point</th>
                <th className="h-10 px-4 text-right font-medium">Dose (ppm)</th>
                <th className="h-10 px-4 text-right font-medium">Band (ppm)</th>
                <th className="h-10 px-4 text-right font-medium">BS&amp;W (% vol)</th>
                <th className="h-10 px-4 text-right font-medium">Salt (PTB)</th>
                <th className="h-10 px-4 text-right font-medium">Chemical cost (KD/yr)</th>
                <th className="h-10 px-4 text-right font-medium">Potential saving (KD/yr)</th>
                <th className="h-10 pr-6 pl-4 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ point, result }) => (
                <tr key={point.id} className="h-14 border-b border-border last:border-b-0 transition-colors duration-150 ease-out hover:bg-surface-raised/60">
                  <td className="pl-6 font-medium">{point.name}</td>
                  <td className="px-4 text-right text-[15px] font-medium">{fmtNum(result.doseppm, 1)}</td>
                  <td className="px-4 text-right text-muted-foreground">
                    {point.band ? `${point.band.minppm}–${point.band.maxppm}` : "–"}
                  </td>
                  <td className="px-4 text-right">
                    <QualityCell value={fmtNum(result.quality.bsw.value, 2)} level={result.quality.bsw.level} />
                  </td>
                  <td className="px-4 text-right">
                    <QualityCell value={fmtNum(result.quality.salt.value, 1)} level={result.quality.salt.level} />
                  </td>
                  <td className="px-4 text-right">{fmtNum(result.annualCostKd, 0)}</td>
                  <td className="px-4 text-right">
                    {result.potentialSavingKdPerYear ? (
                      <span className="text-foreground font-medium">{fmtNum(result.potentialSavingKdPerYear, 0)}</span>
                    ) : (
                      <span className="text-tertiary">–</span>
                    )}
                  </td>
                  <td className="pr-6 pl-4">
                    <StatusBadge tone={STATUS_TONE[result.status]}>{STATUS_LABEL[result.status]}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-label="Tools" className="grid rounded-xl bg-card sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 divide-border">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group p-6 transition-colors duration-150 ease-out hover:bg-surface-raised/60 focus-visible:outline-2 focus-visible:outline-primary first:rounded-l-xl last:rounded-r-xl"
          >
            <div className="flex items-center justify-between gap-2 text-[15px] font-semibold">
              {item.short}
              <ArrowRight className="size-4 text-tertiary transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:text-primary-hover" aria-hidden />
            </div>
            <p className="mt-2 text-xs leading-[18px] text-muted-foreground">{item.purpose}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

function QualityCell({ value, level }: { value: string; level: QualityLevel }) {
  return (
    <span className="inline-flex items-center justify-end gap-2">
      <span className={cn("size-1.5 rounded-full", QUALITY_DOT[level])} aria-hidden />
      <span className={level === "off" ? "text-foreground font-medium" : undefined}>{value}</span>
      <span className={level === "ok" ? "sr-only" : "text-xs text-muted-foreground"}>{QUALITY_WORD[level]}</span>
    </span>
  );
}
