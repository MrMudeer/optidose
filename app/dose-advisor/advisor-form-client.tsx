"use client";

import { useId, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { History, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/feature/feature-shell";
import { NumberField } from "@/components/feature/number-field";
import { StepBar } from "@/components/workflow/step-bar";
import {
  EMPTY_FIELDS,
  fieldsFromQuery,
  fieldsToQuery,
  matchPoint,
  SAMPLE_FIELDS,
  toScreeningInput,
  type AnalysisFields,
} from "@/lib/analysis-fields";
import { validateScreening } from "@/lib/domain/screening";
import { fmtNum } from "@/lib/format";
import { DEFAULT_POINT_ID, POINTS } from "@/lib/points";
import {
  historySnapshot,
  notifyHistoryChanged,
  parseHistory,
  saveHistory,
  serverHistorySnapshot,
  subscribeHistory,
} from "@/lib/sample-history";

export function AdvisorFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // "Edit inputs" from the results page comes back here with the fields in the URL.
  const [fields, setFields] = useState<AnalysisFields>(() => fieldsFromQuery(new URLSearchParams(searchParams.toString())));
  const [submitted, setSubmitted] = useState(false);
  const historyRaw = useSyncExternalStore(subscribeHistory, historySnapshot, serverHistorySnapshot);
  const history = useMemo(() => parseHistory(historyRaw), [historyRaw]);

  const set = (k: keyof AnalysisFields) => (v: string) => setFields((f) => ({ ...f, [k]: v }));
  const errors = validateScreening(toScreeningInput(fields));
  const hasErrors = Object.keys(errors).length > 0;
  const err = (k: keyof typeof errors) => (submitted ? errors[k] : undefined);
  const point = matchPoint(fields.well);

  function submit() {
    setSubmitted(true);
    if (hasErrors) return;
    router.push(`/dose-advisor/results?${fieldsToQuery(fields)}`);
  }

  function deleteEntry(id: string) {
    if (saveHistory(history.filter((h) => h.id !== id))) notifyHistoryChanged();
  }

  return (
    <div className="space-y-6">
      <StepBar current={1} pointId={point?.id ?? DEFAULT_POINT_ID} />
      <PageHeader
        title="Dose Advisor"
        purpose="Enter the sample details and operating conditions, then get an AI-assisted prediction of the right demulsifier dose."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setFields(EMPTY_FIELDS);
                setSubmitted(false);
              }}
              className="h-10 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay"
            >
              <RotateCcw className="size-4" aria-hidden />
              Clear
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setFields(SAMPLE_FIELDS);
                setSubmitted(false);
              }}
              className="h-10 rounded-lg px-4 bg-surface-raised hover:bg-surface-overlay ring-1 ring-primary/30"
            >
              Load sample
            </Button>
          </>
        }
      />

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="space-y-6"
      >
        <div className="grid gap-6 lg:grid-cols-3 items-start">
          <Section n={1} title="Extraction point">
            <TextField label="Oil company" value={fields.company} onChange={set("company")} />
            <TextField label="Oilfield" value={fields.oilfield} onChange={set("oilfield")} />
            <TextField
              label="Well / extraction point ID"
              value={fields.well}
              onChange={set("well")}
              list="known-points"
              hint={point ? `Known point: ${point.name}` : "Type or pick a known point"}
            />
            <datalist id="known-points">
              {POINTS.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
            <TextField label="Sample ID" value={fields.sampleId} onChange={set("sampleId")} />
            <TextField label="Sample collection date" type="date" value={fields.sampleDate} onChange={set("sampleDate")} />
          </Section>

          <Section n={2} title="Crude oil properties">
            <NumberField label="Water content (BS&W)" unit="% vol" value={fields.inletWaterPct} onChange={set("inletWaterPct")} error={err("inletWaterPct")} placeholder="25" />
            <NumberField label="Crude viscosity" unit="cP" value={fields.viscosityCp} onChange={set("viscosityCp")} error={err("viscosityCp")} placeholder="30" />
            <NumberField label="Sample temperature" unit="°C" value={fields.sampleTempC} onChange={set("sampleTempC")} error={err("sampleTempC")} placeholder="40" />
            <NumberField label="Water salinity" unit="mg/L" value={fields.waterSalinityMgL} onChange={set("waterSalinityMgL")} error={err("waterSalinityMgL")} placeholder="150,000" />
            <NumberField label="Oil density (API gravity)" unit="°API" value={fields.apiGravity} onChange={set("apiGravity")} error={err("apiGravity")} placeholder="28" />
          </Section>

          <Section n={3} title="Production and operating conditions">
            <NumberField label="Production rate" unit="bbl/day" value={fields.productionBblPerDay} onChange={set("productionBblPerDay")} error={err("productionBblPerDay")} placeholder="40,000" />
            <NumberField label="Separator temperature" unit="°C" value={fields.separatorTempC} onChange={set("separatorTempC")} error={err("separatorTempC")} placeholder="60" />
            <NumberField label="Separation time" unit="min" value={fields.separationTimeMin} onChange={set("separationTimeMin")} error={err("separationTimeMin")} placeholder="30" />
            <NumberField label="Current demulsifier dosage" unit="ppm" value={fields.currentDoseppm} onChange={set("currentDoseppm")} error={err("currentDoseppm")} placeholder="45 (0 if none)" />
            <NumberField label="Chemical price (optional)" unit="KD/L" value={fields.priceKdPerL} onChange={set("priceKdPerL")} error={err("priceKdPerL")} placeholder="2.2" />
          </Section>
        </div>

        <div className="glass rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {submitted && hasErrors
              ? "Some fields need a value or are out of range. They are marked in red."
              : "All set? Get the predicted dose, its chart and the AI explanation on the next page."}
          </p>
          <Button type="submit" className="h-11 shrink-0 rounded-xl px-6 text-[15px] hover:bg-primary-hover">
            <Sparkles className="size-4" aria-hidden />
            Get AI prediction
          </Button>
        </div>
      </form>

      <section className="glass rounded-2xl p-6" aria-labelledby="history-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="history-title" className="flex items-center gap-2 text-[15px] font-semibold">
            <History className="size-4 text-primary" aria-hidden />
            Sample history
          </h2>
          <span className="text-xs text-muted-foreground">Saved in this browser</span>
        </div>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No saved analyses yet. Save one from the results page.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="h-9 text-left font-medium">Saved</th>
                  <th className="h-9 text-left font-medium">Sample ID</th>
                  <th className="h-9 text-left font-medium">Well / point</th>
                  <th className="h-9 text-right font-medium">Current (ppm)</th>
                  <th className="h-9 text-right font-medium">Predicted (ppm)</th>
                  <th className="h-9 w-36">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-border h-11">
                    <td>{new Date(h.savedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>{h.summary.sampleId}</td>
                    <td>{h.summary.well}</td>
                    <td className="text-right">{fmtNum(h.summary.currentDoseppm, 1)}</td>
                    <td className="text-right">{fmtNum(h.summary.suggestedDoseppm, 1)}</td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="secondary"
                          onClick={() => router.push(`/dose-advisor/results?${fieldsToQuery({ ...EMPTY_FIELDS, ...h.fields })}`)}
                          className="h-8 rounded-lg px-3 bg-surface-raised hover:bg-surface-overlay"
                        >
                          Open
                        </Button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(h.id)}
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
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="glass rounded-2xl p-6 min-w-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-center gap-3" aria-hidden>
        <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{n}</span>
        <span className="text-[15px] font-semibold">{title}</span>
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  list,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "date";
  list?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        list={list}
        maxLength={80}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-lg border-input bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary"
      />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
