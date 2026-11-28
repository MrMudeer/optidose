"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Coins, Droplets, PiggyBank, ShieldCheck, Trophy } from "lucide-react";
import { KpiCounter } from "@/components/ui/kpi-counter";
import { PartitionBar } from "@/components/ui/partition-bar";
import { LiftCard, Reveal, Stagger } from "@/components/motion/primitives";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { EmptyOutput, PageHeader, StatusBadge, type Tone } from "@/components/feature/feature-shell";
import { costRows, SAMPLE_VENDORS, trialSavings, type CostRow } from "@/lib/cost";
import {
  averageCostPer1000BblKd,
  compareVendors,
  savingsConfidence,
  savingsSplit,
  topOpportunities,
  type VendorComparison,
} from "@/lib/domain/cost";
import type { QualityLevel } from "@/lib/domain/quality";
import { bswAimPct, DEFAULT_SPEC } from "@/lib/domain/settings";
import { fmtKd, fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";

const QUALITY: Record<QualityLevel, { tone: Tone; text: string }> = {
  ok: { tone: "on-target", text: "In spec ✓" },
  marginal: { tone: "underdosed", text: "In spec, near limit" },
  off: { tone: "overdosed", text: "Off spec" },
};
const QUALITY_RANK: Record<QualityLevel, number> = { ok: 0, marginal: 1, off: 2 };

const VENDOR_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];

type SortKey = "name" | "annualCostKd" | "costPer1000BblKd" | "potentialSavingKdPerYear" | "quality";

export function CostClient() {
  const rows = useMemo(() => costRows(), []);
  const trials = useMemo(() => trialSavings(), []);
  const [vendorsLoaded, setVendorsLoaded] = useState(false);
  const comparison = useMemo(
    () =>
      compareVendors(
        SAMPLE_VENDORS.vendors,
        {
          flowBblPerDay: SAMPLE_VENDORS.flowBblPerDay,
          currentProductId: SAMPLE_VENDORS.currentProductId,
          injectionPointId: SAMPLE_VENDORS.injectionPointId,
        },
        DEFAULT_SPEC,
      ),
    [],
  );

  const totalAnnual = rows.reduce((s, r) => s + r.annualCostKd, 0);
  const validated = trials.reduce((s, t) => s + t.savingKdPerYear, 0);
  const countedTrials = trials.filter((t) => t.counted).length;
  const doseSavings = rows.reduce((s, r) => s + r.potentialSavingKdPerYear, 0);
  const productSavings = vendorsLoaded ? comparison.annualSavingVsCurrentKd : 0;
  const split = savingsSplit(doseSavings, productSavings);
  const confidence = savingsConfidence(
    rows.map((r) => ({ savingKdPerYear: r.potentialSavingKdPerYear, confidence: r.confidence })),
  );
  const avgPer1000 = averageCostPer1000BblKd(rows);
  const opportunityPoints = rows.filter((r) => r.potentialSavingKdPerYear > 0).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cost Intelligence"
        purpose="What demulsifier costs today, what has been saved, what could still be saved, and which product is really cheapest per barrel. Savings are always shown with quality."
        actions={<StatusBadge tone="neutral">Illustrative data</StatusBadge>}
      />

      {/* 1. KPIs */}
      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LiftCard className="rounded-2xl">
          <KpiCounter
            className="h-full"
            label="Annual chemical cost"
            prefix="KD"
            value={totalAnnual}
            suffix="/ year"
            icon={<Coins className="size-5" strokeWidth={1.75} />}
            accent="var(--chart-2)"
            hint={`Pump rate × 365 × price, across ${rows.length} injection points.`}
          />
        </LiftCard>
        <LiftCard className="rounded-2xl">
          <KpiCounter
            className="h-full"
            label="Validated savings"
            prefix="KD"
            value={validated}
            suffix="/ year"
            icon={<ShieldCheck className="size-5" strokeWidth={1.75} />}
            accent="var(--status-on-target)"
            hint={
              <>
                <span className="font-medium text-foreground">Run-rate, not cash realised.</span> From {countedTrials}{" "}
                completed step-downs that stayed in spec.
              </>
            }
          />
        </LiftCard>
        <LiftCard className="rounded-2xl">
          <KpiCounter
            className="h-full ring-1 ring-primary/25"
            label="Potential savings"
            prefix="KD"
            value={split.totalKd}
            suffix="/ year"
            icon={<PiggyBank className="size-5" strokeWidth={1.75} />}
            accent="var(--primary)"
            badge={confidence ? <StatusBadge tone="neutral">{confidence} confidence</StatusBadge> : undefined}
            hint={
              `From Dose Advisor recommendations at ${opportunityPoints} points` +
              (vendorsLoaded ? ", plus the product switch below." : ". Load the vendor sample to add product savings.")
            }
          />
        </LiftCard>
        <LiftCard className="rounded-2xl">
          <KpiCounter
            className="h-full"
            label="Average cost per 1,000 bbl"
            prefix="KD"
            value={avgPer1000}
            decimals={2}
            icon={<Droplets className="size-5" strokeWidth={1.75} />}
            accent="var(--chart-3)"
            hint="Total chemical cost ÷ barrels treated (flow-weighted)."
          />
        </LiftCard>
      </Stagger>

      {/* 2. Savings split */}
      <section className="glass rounded-2xl p-6" aria-labelledby="split-h">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="split-h" className="text-[15px] font-semibold">
            Where the potential savings come from
          </h2>
          <p className="text-sm tabular-nums text-muted-foreground">
            Dose {fmtKd(split.doseKd)} + Product {fmtKd(split.productKd)} ={" "}
            <span className="font-semibold text-foreground">{fmtKd(split.totalKd)} / year</span>
          </p>
        </div>
        <div className="mt-5">
          <PartitionBar
            segments={[
              {
                key: "dose",
                value: split.doseKd,
                color: "var(--primary)",
                title: `${fmtKd(split.doseKd)} · dose`,
                detail: `${fmtNum(split.doseShare * 100, 0)} % of potential`,
              },
              {
                key: "product",
                value: split.productKd,
                color: "var(--chart-2)",
                title: `${fmtKd(split.productKd)} · product`,
                detail: `${fmtNum((1 - split.doseShare) * 100, 0)} % of potential`,
              },
            ]}
          />
          {split.totalKd <= 0 ? <div className="h-3 w-full rounded-full bg-surface-raised" aria-hidden /> : null}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-primary" /> Dose savings: lower doses that past readings show still keep
            spec
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-chart-2" /> Product savings: switching to the cheapest product per barrel
          </li>
        </ul>
      </section>

      {/* 3. Vendor comparison */}
      <VendorSection loaded={vendorsLoaded} onLoad={() => setVendorsLoaded(true)} comparison={comparison} />

      {/* 4. Breakdown */}
      <Breakdown rows={rows} />
    </div>
  );
}

function VendorSection({
  loaded,
  onLoad,
  comparison,
}: {
  loaded: boolean;
  onLoad: () => void;
  comparison: VendorComparison;
}) {
  const aim = bswAimPct(DEFAULT_SPEC);
  const ranked = comparison.vendors.filter((v) => v.ok).sort((a, b) => a.rank! - b.rank!);
  const best = comparison.cheapest;
  const priciestPerL = Math.max(...comparison.vendors.map((v) => v.priceKdPerL));
  const chartConfig: ChartConfig = Object.fromEntries(
    SAMPLE_VENDORS.vendors.map((v, i) => [v.id, { label: v.name, color: VENDOR_COLORS[i % VENDOR_COLORS.length] }]),
  );
  const doses = [...new Set(SAMPLE_VENDORS.vendors.flatMap((v) => v.bottleTest.map((r) => r.doseppm)))].sort(
    (a, b) => a - b,
  );
  const curveData = doses.map((d) => ({
    doseppm: d,
    ...Object.fromEntries(
      SAMPLE_VENDORS.vendors.map((v) => [v.id, v.bottleTest.find((r) => r.doseppm === d)?.bswPct ?? null]),
    ),
  }));

  return (
    <section className="glass rounded-2xl p-6 space-y-6" aria-labelledby="vendors-h" id="vendors">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 id="vendors-h" className="text-[15px] font-semibold">
            Which product is really cheapest?
          </h2>
          <p className="text-sm text-muted-foreground max-w-[68ch]">
            Input: one bottle test of each product on the same crude. Output: each product&apos;s sweet spot (lowest dose
            with water in oil ≤ {fmtNum(aim, 2)} %) and its cost per 1,000 barrels treated at that dose.
          </p>
        </div>
        <Button onClick={onLoad} variant={loaded ? "outline" : "default"}>
          {loaded ? "Sample loaded" : "Load sample"}
        </Button>
      </div>

      {!loaded ? (
        <EmptyOutput>Press “Load sample” to compare three demulsifiers from one bottle test (illustrative data).</EmptyOutput>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Sample: {SAMPLE_VENDORS.sample}, {fmtNum(SAMPLE_VENDORS.flowBblPerDay)} bbl/day. Illustrative data.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums [&_td]:whitespace-nowrap">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b border-border bg-surface-raised/70">
                  <th className="py-2.5 pl-3 pr-4 font-medium">Product</th>
                  <th className="py-2 pr-4 font-medium text-right">Price / L</th>
                  <th className="py-2 pr-4 font-medium text-right">Sweet spot</th>
                  <th className="py-2 pr-4 font-medium text-right">Water in oil</th>
                  <th className="py-2 pr-4 font-medium text-right">Salt</th>
                  <th className="py-2 font-medium text-right">Cost / 1,000 bbl</th>
                </tr>
              </thead>
              <tbody>
                {comparison.vendors.map((v) => (
                  <tr key={v.id} className={cn("border-b border-border/60 transition-colors hover:bg-surface-raised/60", v.id === best?.id && "bg-primary/5")}>
                    <td className="py-3 pl-3 pr-4 font-medium">
                      {v.name}
                      {v.id === SAMPLE_VENDORS.currentProductId ? (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">(current)</span>
                      ) : null}
                      {v.id === best?.id ? (
                        <span className="ml-2 inline-flex h-5 items-center rounded-full bg-primary/10 px-2 text-[11px] font-semibold text-primary">Cheapest</span>
                      ) : null}
                    </td>
                    <td className="py-2.5 pr-4 text-right">KD {fmtNum(v.priceKdPerL, 2)}</td>
                    {v.ok ? (
                      <>
                        <td className="py-2.5 pr-4 text-right">{fmtNum(v.sweetSpotppm!, 0)} ppm</td>
                        <td className="py-2.5 pr-4 text-right">{fmtNum(v.bswPctAtSweetSpot!, 2)} %</td>
                        <td className="py-2.5 pr-4 text-right">{fmtNum(v.saltPtbAtSweetSpot!, 1)} PTB</td>
                        <td className="py-2.5 text-right font-semibold">KD {fmtNum(v.costPer1000BblKd!, 2)}</td>
                      </>
                    ) : (
                      <td colSpan={4} className="py-2.5 text-right text-muted-foreground">
                        {v.reason}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {best ? (
            <Reveal
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-4 rounded-xl bg-[linear-gradient(90deg,rgba(14,116,144,0.08),rgba(14,116,144,0.02))] ring-1 ring-primary/25 p-5"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground" aria-hidden>
                <Trophy className="size-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0">
              <div className="text-xs font-semibold text-primary">Recommendation</div>
              <p className="mt-1 text-lg font-semibold tracking-[-0.01em]">
                {best.name} at {fmtNum(best.sweetSpotppm!, 0)} ppm: cheapest per barrel
                {best.priceKdPerL === priciestPerL ? ", even with the highest price per litre" : ""}.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Saves about{" "}
                <span className="font-semibold text-foreground">{fmtKd(comparison.annualSavingVsCurrentKd)} / year</span> vs
                the current {comparison.current?.name} at its own sweet spot, with water in oil{" "}
                {fmtNum(best.bswPctAtSweetSpot!, 2)} % and salt {fmtNum(best.saltPtbAtSweetSpot!, 1)} PTB (in spec ✓).
                Confirm with a field trial before switching.
              </p>
              </div>
            </Reveal>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium">Cost per 1,000 bbl treated (KD), cheapest first</h3>
              <ChartContainer config={chartConfig} className="mt-3 aspect-auto h-56 w-full">
                <BarChart data={ranked} layout="vertical" margin={{ top: 4, right: 72, bottom: 4, left: 8 }}>
                  <CartesianGrid horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={72} />
                  <Bar dataKey="costPer1000BblKd" radius={6} isAnimationActive={false}>
                    {ranked.map((v) => (
                      <Cell
                        key={v.id}
                        fill={v.id === best?.id ? "var(--primary)" : "var(--tertiary)"}
                        fillOpacity={v.id === best?.id ? 1 : 0.4}
                      />
                    ))}
                    <LabelList
                      dataKey="costPer1000BblKd"
                      position="right"
                      formatter={(v: unknown) => `KD ${fmtNum(Number(v), 2)}`}
                      className="fill-foreground"
                      fontSize={12}
                    />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </div>
            <div>
              <h3 className="text-sm font-medium">Dose vs water in oil (BS&amp;W %)</h3>
              <ChartContainer config={chartConfig} className="mt-3 aspect-auto h-56 w-full">
                <LineChart data={curveData} margin={{ top: 8, right: 48, bottom: 16, left: 0 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    type="number"
                    dataKey="doseppm"
                    domain={["dataMin", "dataMax"]}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: "Dose (ppm)", position: "insideBottom", offset: -8, fontSize: 12 }}
                  />
                  <YAxis tickLine={false} axisLine={false} width={40} />
                  <ReferenceLine
                    y={DEFAULT_SPEC.bswSpecPct}
                    stroke="var(--chart-spec)"
                    strokeDasharray="4 4"
                    label={{ value: "Spec", position: "right", fontSize: 11 }}
                  />
                  <ReferenceLine
                    y={aim}
                    stroke="var(--tertiary)"
                    strokeDasharray="2 4"
                    label={{ value: "Aim", position: "right", fontSize: 11 }}
                  />
                  {SAMPLE_VENDORS.vendors.map((v) => (
                    <Line
                      key={v.id}
                      dataKey={v.id}
                      name={v.name}
                      stroke={`var(--color-${v.id})`}
                      strokeWidth={v.id === best?.id ? 2.5 : 1.5}
                      dot={{ r: 2.5 }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  ))}
                  <ChartTooltip
                    content={({ payload, label }) =>
                      payload?.length ? (
                        <div className="rounded-lg bg-card px-3 py-2 text-xs shadow-lg ring-1 ring-border tabular-nums space-y-0.5">
                          <div className="font-medium">{fmtNum(Number(label), 0)} ppm</div>
                          {payload.map((p) => (
                            <div key={String(p.dataKey)}>
                              {p.name}: {fmtNum(Number(p.value), 2)} %
                            </div>
                          ))}
                        </div>
                      ) : null
                    }
                  />
                </LineChart>
              </ChartContainer>
              <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                {SAMPLE_VENDORS.vendors.map((v) => (
                  <li key={v.id} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: chartConfig[v.id]?.color }} />
                    {v.name}
                  </li>
                ))}
                <li className="flex items-center gap-2">
                  <span className="w-4 border-t border-dashed border-chart-spec" /> Spec {fmtNum(DEFAULT_SPEC.bswSpecPct, 1)} %
                </li>
              </ul>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function Breakdown({ rows }: { rows: CostRow[] }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "potentialSavingKdPerYear", dir: -1 });
  const top = new Set(topOpportunities(rows.map((r) => r.potentialSavingKdPerYear), 5).map((i) => rows[i].point.id));

  const val = (r: CostRow): number | string =>
    sort.key === "name"
      ? `${r.point.oilfield} ${r.point.name}`
      : sort.key === "quality"
        ? QUALITY_RANK[r.quality.overall]
        : r[sort.key];
  const sorted = [...rows].sort((a, b) => {
    const va = val(a);
    const vb = val(b);
    return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
  });

  const head = (key: SortKey, label: string, right = true) => {
    const active = sort.key === key;
    return (
      <th
        className={cn("py-2.5 pr-4 font-medium first:pl-3", right && "text-right")}
        aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
      >
        <button
          type="button"
          onClick={() => setSort({ key, dir: active ? (sort.dir === 1 ? -1 : 1) : key === "name" ? 1 : -1 })}
          className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")}
        >
          {label}
          {active ? sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : null}
        </button>
      </th>
    );
  };

  return (
    <section className="glass rounded-2xl p-6" aria-labelledby="breakdown-h">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="breakdown-h" className="text-[15px] font-semibold">
          Breakdown by field, gathering centre and point
        </h2>
        <p className="text-xs text-muted-foreground">
          <span className="mr-1.5 inline-block size-2.5 rounded-sm bg-primary/20 ring-1 ring-primary/40 align-middle" />
          Top 5 saving opportunities. A saving only counts if BS&amp;W and salt stay in spec.
        </p>
      </div>
      {rows.length === 0 ? (
        <EmptyOutput>No injection points on file.</EmptyOutput>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm tabular-nums [&_td]:whitespace-nowrap">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-border bg-surface-raised/70">
                {head("name", "Field / gathering centre / point", false)}
                {head("annualCostKd", "Annual cost")}
                {head("costPer1000BblKd", "Cost / 1,000 bbl")}
                {head("potentialSavingKdPerYear", "Potential saving")}
                {head("quality", "Quality")}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const q = QUALITY[r.quality.overall];
                const isTop = top.has(r.point.id);
                return (
                  <tr key={r.point.id} className={cn("border-b border-border/60 transition-colors hover:bg-surface-raised/60", isTop && "bg-primary/6")}>
                    <td className="py-3 pl-3 pr-4">
                      <div className="font-medium">{r.point.oilfield}</div>
                      <div className="text-xs text-muted-foreground">
                        {r.gatheringCentre} · {r.pointLabel}
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-right">{fmtKd(r.annualCostKd)}</td>
                    <td className="py-2.5 pr-4 text-right">KD {fmtNum(r.costPer1000BblKd, 2)}</td>
                    <td className="py-2.5 pr-4 text-right">
                      {r.potentialSavingKdPerYear > 0 ? (
                        <>
                          <span className={cn(isTop && "font-semibold")}>{fmtKd(r.potentialSavingKdPerYear)}</span>
                          <div className="text-xs text-muted-foreground">
                            to {fmtNum(r.recommendedDoseppm!, 1)} ppm · {r.confidence} confidence
                          </div>
                        </>
                      ) : (
                        <span className="text-muted-foreground">None</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      <StatusBadge tone={q.tone}>{q.text}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
