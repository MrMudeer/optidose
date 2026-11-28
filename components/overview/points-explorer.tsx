"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Droplets, Gauge, Waves, Wallet } from "lucide-react";
import { StatusBadge, type Tone } from "@/components/feature/feature-shell";
import type { QualityLevel } from "@/lib/domain/quality";
import { fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PointRow = {
  id: string;
  name: string;
  shortName: string;
  band: { minppm: number; maxppm: number } | null;
  doseppm: number;
  bsw: { value: number; spec: number; level: QualityLevel };
  salt: { value: number; spec: number; level: QualityLevel };
  annualCostKd: number;
  potentialSavingKd: number | null;
  statusLabel: string;
  tone: Tone;
  reason: string;
};

const QUALITY_DOT: Record<QualityLevel, string> = { ok: "bg-on-target", marginal: "bg-neutral", off: "bg-overdosed" };
const QUALITY_WORD: Record<QualityLevel, string> = { ok: "in spec", marginal: "near limit", off: "off spec" };
const QUALITY_TONE: Record<QualityLevel, Tone> = { ok: "on-target", marginal: "neutral", off: "overdosed" };
const QUALITY_LABEL: Record<QualityLevel, string> = { ok: "In spec", marginal: "Near limit", off: "Off spec" };

/** Plant unit linework for the detail panel header (geometry, not a picture). */
function UnitGlyph() {
  return (
    <svg viewBox="0 0 220 90" className="h-full w-full text-primary" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <g opacity="0.7" strokeLinecap="round" strokeLinejoin="round">
        <rect x="22" y="30" width="34" height="50" rx="4" />
        <path d="M22 42 h34 M22 54 h34" opacity="0.5" />
        <rect x="64" y="44" width="26" height="36" rx="4" />
        <path d="M56 62 H64 M90 66 h28 v-30 h40" />
        <circle cx="118" cy="66" r="5" />
        <rect x="158" y="22" width="40" height="58" rx="6" />
        <path d="M168 22 v-10 h20 v10" />
        <path d="M0 80.5 H220" opacity="0.6" />
      </g>
      <circle cx="118" cy="66" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PointsExplorer({ rows, initialId }: { rows: PointRow[]; initialId: string }) {
  const [selectedId, setSelectedId] = useState(initialId);
  const sel = rows.find((r) => r.id === selectedId) ?? rows[0];

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
      <section className="glass glass-edge rounded-2xl overflow-hidden min-w-0">
        <header className="flex flex-wrap items-end justify-between gap-3 px-6 pt-6 pb-4">
          <div className="space-y-1">
            <h2 className="text-[15px] font-semibold leading-[22px]">Injection points</h2>
            <p className="text-xs text-muted-foreground">Latest lab result per point · select a row for details</p>
          </div>
          <Link href="/dose-advisor" className="text-sm font-medium text-primary hover:underline underline-offset-4">
            New dose analysis
          </Link>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-y border-border text-xs font-medium text-muted-foreground">
                <th className="h-10 pl-6 text-left font-medium">Injection point</th>
                <th className="h-10 px-3 text-right font-medium whitespace-nowrap">Dose (ppm)</th>
                <th className="h-10 px-3 text-right font-medium whitespace-nowrap">Band (ppm)</th>
                <th className="h-10 px-3 text-right font-medium whitespace-nowrap">BS&amp;W (% vol)</th>
                <th className="h-10 px-3 text-right font-medium whitespace-nowrap">Salt (PTB)</th>
                <th className="h-10 px-3 text-right font-medium whitespace-nowrap">Saving (KD/yr)</th>
                <th className="h-10 pr-6 pl-3 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const active = r.id === sel.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={cn(
                      "h-14 cursor-pointer border-b border-border last:border-b-0 transition-colors duration-150 ease-out hover:bg-surface-raised",
                      active && "bg-primary-soft hover:bg-primary-soft",
                    )}
                  >
                    <td className="pl-6">
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedId(r.id)}
                        className={cn(
                          "flex items-center gap-2.5 whitespace-nowrap font-medium text-left focus-visible:outline-2 focus-visible:outline-primary rounded",
                          active && "text-primary",
                        )}
                      >
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            active ? "bg-primary" : "bg-hairline-strong",
                          )}
                          aria-hidden
                        />
                        {r.shortName}
                      </button>
                    </td>
                    <td className="px-3 text-right text-[15px] font-medium">{fmtNum(r.doseppm, 1)}</td>
                    <td className="px-3 text-right text-muted-foreground">
                      {r.band ? `${r.band.minppm}–${r.band.maxppm}` : "–"}
                    </td>
                    <td className="px-3 text-right">
                      <QualityCell value={fmtNum(r.bsw.value, 2)} level={r.bsw.level} />
                    </td>
                    <td className="px-3 text-right">
                      <QualityCell value={fmtNum(r.salt.value, 1)} level={r.salt.level} />
                    </td>
                    <td className="px-3 text-right">
                      {r.potentialSavingKd ? (
                        <span className="font-medium">{fmtNum(r.potentialSavingKd, 0)}</span>
                      ) : (
                        <span className="text-tertiary">–</span>
                      )}
                    </td>
                    <td className="pr-6 pl-3">
                      <StatusBadge tone={r.tone}>{r.statusLabel}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <aside aria-label={`${sel.name} details`} className="glass glass-edge rounded-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-6 pt-6">
          <div>
            <div className="text-xs text-muted-foreground">Injection point</div>
            <h2 className="mt-0.5 text-lg font-semibold tracking-[-0.01em]">{sel.name}</h2>
          </div>
          <StatusBadge tone={sel.tone}>{sel.statusLabel}</StatusBadge>
        </div>
        <div className="mx-6 mt-5 h-24 rounded-xl border border-border bg-surface-raised px-4 pt-3">
          <UnitGlyph />
        </div>
        <dl className="mt-4 px-6 divide-y divide-border">
          <DetailRow icon={Gauge} label="Current dose">
            {fmtNum(sel.doseppm, 1)} <Unit>ppm</Unit>
            {sel.band ? <span className="ml-2 text-xs text-muted-foreground">band {sel.band.minppm}–{sel.band.maxppm}</span> : null}
          </DetailRow>
          <DetailRow icon={Droplets} label="BS&W">
            {fmtNum(sel.bsw.value, 2)} <Unit>% vol</Unit>
            <span className="ml-2">
              <StatusBadge tone={QUALITY_TONE[sel.bsw.level]}>{QUALITY_LABEL[sel.bsw.level]}</StatusBadge>
            </span>
          </DetailRow>
          <DetailRow icon={Waves} label="Salt">
            {fmtNum(sel.salt.value, 1)} <Unit>PTB</Unit>
            <span className="ml-2">
              <StatusBadge tone={QUALITY_TONE[sel.salt.level]}>{QUALITY_LABEL[sel.salt.level]}</StatusBadge>
            </span>
          </DetailRow>
          <DetailRow icon={Wallet} label="Chemical cost">
            {fmtNum(sel.annualCostKd, 0)} <Unit>KD/yr</Unit>
          </DetailRow>
        </dl>
        <p className="px-6 pt-3 text-xs leading-[18px] text-muted-foreground text-pretty">{sel.reason}</p>
        <div className="p-6 pt-5">
          <Link
            href={`/sweet-spot?point=${encodeURIComponent(sel.id)}`}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition-colors duration-150 ease-out hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Find sweet spot
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </aside>
    </div>
  );
}

function Unit({ children }: { children: React.ReactNode }) {
  return <span className="text-xs font-medium text-muted-foreground">{children}</span>;
}

function DetailRow({ icon: Icon, label, children }: { icon: typeof Gauge; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <dt className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <Icon className="size-4 text-tertiary" strokeWidth={1.75} aria-hidden />
        {label}
      </dt>
      <dd className="flex items-center gap-1 text-[15px] font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function QualityCell({ value, level }: { value: string; level: QualityLevel }) {
  return (
    <span className="inline-flex items-center justify-end gap-2 whitespace-nowrap">
      <span className={cn("size-1.5 rounded-full", QUALITY_DOT[level])} aria-hidden />
      <span className={level === "off" ? "font-medium" : undefined}>{value}</span>
      <span className={level === "ok" ? "sr-only" : "text-xs text-muted-foreground"}>{QUALITY_WORD[level]}</span>
    </span>
  );
}
