"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PageHeader, StatusBadge } from "@/components/feature/feature-shell";
import { fieldsToQuery, sanitizeFields } from "@/lib/analysis-fields";
import { DEFAULT_SPEC } from "@/lib/domain/settings";
import { fmtNum } from "@/lib/format";
import { MONITOR_POINTS } from "@/lib/monitor";
import { POINTS } from "@/lib/points";
import {
  historySnapshot,
  notifyHistoryChanged,
  parseHistory,
  saveHistory,
  serverHistorySnapshot,
  subscribeHistory,
} from "@/lib/sample-history";

const ALL = "";

export function HistoryClient() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribeHistory, historySnapshot, serverHistorySnapshot);
  const saved = useMemo(() => parseHistory(raw), [raw]);
  const [pointId, setPointId] = useState<string>(ALL);

  const point = POINTS.find((p) => p.id === pointId) ?? null;
  const rows = point ? saved.filter((h) => sanitizeFields(h.fields).pointId === point.id || h.summary.well === point.name) : saved;
  // Lab readings for the chosen point, or for every point (newest first) when "All injection points" is selected.
  const labRows = MONITOR_POINTS.filter((m) => !point || m.point.id === point.id)
    .flatMap((m) =>
      m.history.results.map((r) => ({
        ...r,
        pointName: m.point.name,
        doseChanged: r.date === m.history.doseChangeDate,
      })),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || a.pointName.localeCompare(b.pointName));

  function remove(id: string) {
    if (saveHistory(saved.filter((h) => h.id !== id))) notifyHistoryChanged();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sample history"
        purpose="Saved dose recommendations and each injection point's past lab readings."
        actions={
          <div className="w-64">
            <Label htmlFor="hist-point" className="sr-only">
              Injection point
            </Label>
            <select
              id="hist-point"
              value={pointId}
              onChange={(e) => setPointId(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-surface-raised px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <option value={ALL}>All injection points</option>
              {POINTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <section className="glass rounded-2xl p-6" aria-labelledby="saved-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="saved-title" className="text-[15px] font-semibold">
            Saved recommendations
          </h2>
          <span className="text-xs text-muted-foreground">Saved in this browser</span>
        </div>
        {rows.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Nothing saved{point ? ` for ${point.name}` : ""} yet. Get a recommendation in Dose Advisor and click Save to sample history.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="h-9 text-left font-medium">Saved</th>
                  <th className="h-9 text-left font-medium">Sample</th>
                  <th className="h-9 text-left font-medium">Injection point</th>
                  <th className="h-9 text-right font-medium">Current (ppm)</th>
                  <th className="h-9 text-right font-medium">Recommended (ppm)</th>
                  <th className="h-9 w-32">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((h) => (
                  <tr key={h.id} className="border-b border-border h-11">
                    <td>{new Date(h.savedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{h.summary.sampleId}</td>
                    <td>{h.summary.well}</td>
                    <td className="text-right">{fmtNum(h.summary.currentDoseppm, 1)}</td>
                    <td className="text-right font-medium text-primary">{fmtNum(h.summary.suggestedDoseppm, 1)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="secondary"
                          onClick={() => router.push(`/dose-advisor/results?${fieldsToQuery(sanitizeFields(h.fields))}`)}
                          className="h-8 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay"
                        >
                          Open
                        </Button>
                        <button
                          type="button"
                          onClick={() => remove(h.id)}
                          className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground"
                          aria-label={`Delete ${h.summary.sampleId}`}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="glass rounded-2xl p-6" aria-labelledby="lab-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="lab-title" className="text-[15px] font-semibold">
            Past lab readings{point ? `: ${point.name}` : ": all injection points"}
          </h2>
          <StatusBadge tone="neutral">Illustrative data</StatusBadge>
        </div>
        {labRows.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No lab readings on file for this point.</p>
        ) : (
          <div className="mt-4 max-h-[560px] overflow-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="sticky top-0 bg-card text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="h-9 text-left font-medium">Date</th>
                  {!point ? <th className="h-9 text-left font-medium">Injection point</th> : null}
                  <th className="h-9 text-right font-medium">Dose (ppm)</th>
                  <th className="h-9 text-right font-medium">BS&amp;W (% vol)</th>
                  <th className="h-9 text-right font-medium">Salt (PTB)</th>
                  <th className="h-9 text-right font-medium">Oil in water (ppm)</th>
                  <th className="h-9 pl-4 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {labRows.map((r) => {
                  const off = r.bswPct >= DEFAULT_SPEC.bswSpecPct || r.saltPtb >= DEFAULT_SPEC.saltSpecPtb;
                  return (
                    <tr key={`${r.pointName}-${r.date}`} className="border-b border-border h-10">
                      <td className="whitespace-nowrap">
                        {r.date}
                        {r.doseChanged ? <span className="ml-2 text-xs text-muted-foreground">dose changed</span> : null}
                      </td>
                      {!point ? <td className="pr-4">{r.pointName}</td> : null}
                      <td className="text-right">{fmtNum(r.doseppm, 1)}</td>
                      <td className="text-right">{fmtNum(r.bswPct, 2)}</td>
                      <td className="text-right">{fmtNum(r.saltPtb, 1)}</td>
                      <td className="text-right">{fmtNum(r.oilInWaterppm, 0)}</td>
                      <td className="pl-4 text-right">
                        <StatusBadge tone={off ? "overdosed" : "on-target"}>{off ? "Off spec" : "In spec"}</StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
