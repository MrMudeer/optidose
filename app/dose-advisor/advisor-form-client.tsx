"use client";

import { useId, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, StatusBadge } from "@/components/feature/feature-shell";
import { NumberField } from "@/components/feature/number-field";
import {
  EMPTY_FIELDS,
  fieldsForPoint,
  fieldsFromQuery,
  fieldsToQuery,
  sampleFields,
  sampleIdFor,
  toRecommendInput,
  type AnalysisFields,
} from "@/lib/analysis-fields";
import { COMPANIES, DEFAULT_POINT_ID, findPoint, oilfieldsFor, pointsFor } from "@/lib/points";
import { findProduct, PRODUCTS } from "@/lib/products";

const todayIso = () => new Date().toISOString().slice(0, 10);

function initialFields(q: URLSearchParams): AnalysisFields {
  // Coming back from results ("Edit readings") brings every field; a link with ?point= opens that point prefilled.
  const fromQuery = fieldsFromQuery(q);
  if (fromQuery.pointId || fromQuery.company) return fromQuery;
  const p = findPoint(q.get("point"));
  return p ? fieldsForPoint(p, todayIso()) : EMPTY_FIELDS;
}

export function AdvisorFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [fields, setFields] = useState<AnalysisFields>(() => initialFields(new URLSearchParams(searchParams.toString())));
  const [submitted, setSubmitted] = useState(false);

  const set = (k: keyof AnalysisFields) => (v: string) => setFields((f) => ({ ...f, [k]: v }));
  const { errors } = toRecommendInput(fields);
  const hasErrors = Object.keys(errors).length > 0;
  const err = (k: keyof AnalysisFields) => (submitted ? errors[k] : undefined);
  const point = findPoint(fields.pointId);

  const chooseCompany = (company: string) =>
    setFields((f) => ({ ...f, company, oilfield: "", pointId: "" }));
  const chooseOilfield = (oilfield: string) => setFields((f) => ({ ...f, oilfield, pointId: "" }));
  const chooseProduct = (id: string) => {
    const prod = findProduct(id);
    // Selecting a product fills in its price; the price stays editable.
    setFields((f) => ({ ...f, productId: id, priceKdPerL: prod ? String(prod.priceKdPerL) : f.priceKdPerL }));
  };
  const choosePoint = (id: string) => {
    const p = findPoint(id);
    // Picking a point fills in its usual readings; the engineer then types over today's values.
    setFields((f) => (p ? fieldsForPoint(p, f.sampleDate || todayIso()) : { ...f, pointId: "" }));
  };

  function submit() {
    setSubmitted(true);
    if (hasErrors) return;
    router.push(`/dose-advisor/results?${fieldsToQuery(fields)}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dose Advisor"
        purpose="Enter today's readings for an injection point. OPTIDOSE compares them with that point's past readings and recommends the optimal demulsifier dose."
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
                setFields(sampleFields(findPoint(DEFAULT_POINT_ID)!, todayIso()));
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
          <Section n={1} title="Injection point" aside={<StatusBadge tone="neutral">Illustrative data</StatusBadge>}>
            <SelectField label="Oil company" value={fields.company} onChange={chooseCompany} options={COMPANIES} />
            <SelectField
              label="Oilfield"
              value={fields.oilfield}
              onChange={chooseOilfield}
              options={fields.company ? oilfieldsFor(fields.company) : []}
              disabledHint="Choose the company first"
            />
            <SelectField
              label="Well / injection point"
              value={fields.pointId}
              onChange={choosePoint}
              options={fields.company && fields.oilfield ? pointsFor(fields.company, fields.oilfield).map((p) => ({ value: p.id, label: p.name })) : []}
              disabledHint="Choose the oilfield first"
              error={err("pointId")}
            />
            <SelectField
              label="Demulsifier product"
              value={fields.productId}
              onChange={chooseProduct}
              options={PRODUCTS.map((p) => ({
                value: p.id,
                label: `${p.name}${point && p.id === point.product ? " (in use)" : ""} · KD ${p.priceKdPerL}/L`,
              }))}
              error={err("productId")}
            />
            <div className="grid grid-cols-2 gap-4">
              <TextField label="Sample ID" value={fields.sampleId} onChange={set("sampleId")} />
              <TextField
                label="Sample date"
                type="date"
                value={fields.sampleDate}
                onChange={(v) => setFields((f) => ({ ...f, sampleDate: v, sampleId: point && v ? sampleIdFor(point, v) : f.sampleId }))}
              />
            </div>
          </Section>

          <Section n={2} title="Today's crude sample">
            <NumberField label="Water content (BS&W)" unit="% vol" value={fields.inletWaterPct} onChange={set("inletWaterPct")} error={err("inletWaterPct")} />
            <NumberField label="Crude viscosity" unit="cP" value={fields.viscosityCp} onChange={set("viscosityCp")} error={err("viscosityCp")} />
            <NumberField label="Sample temperature" unit="°C" value={fields.sampleTempC} onChange={set("sampleTempC")} error={err("sampleTempC")} />
            <NumberField label="Water salinity" unit="mg/L" value={fields.waterSalinityMgL} onChange={set("waterSalinityMgL")} error={err("waterSalinityMgL")} />
            <NumberField label="Oil density (API gravity)" unit="°API" value={fields.apiGravity} onChange={set("apiGravity")} error={err("apiGravity")} />
          </Section>

          <Section n={3} title="Today's operation and results">
            <NumberField label="Production rate" unit="bbl/day" value={fields.productionBblPerDay} onChange={set("productionBblPerDay")} error={err("productionBblPerDay")} />
            <div className="grid grid-cols-2 gap-4">
              <NumberField label="Separator temp." unit="°C" value={fields.separatorTempC} onChange={set("separatorTempC")} error={err("separatorTempC")} />
              <NumberField label="Separation time" unit="min" value={fields.separationTimeMin} onChange={set("separationTimeMin")} error={err("separationTimeMin")} />
              <NumberField label="Current dose" unit="ppm" value={fields.currentDoseppm} onChange={set("currentDoseppm")} error={err("currentDoseppm")} />
              <NumberField label="Chemical price" unit="KD/L" value={fields.priceKdPerL} onChange={set("priceKdPerL")} error={err("priceKdPerL")} />
              <NumberField label="Outlet BS&W" unit="% vol" value={fields.outletBswPct} onChange={set("outletBswPct")} error={err("outletBswPct")} />
              <NumberField label="Outlet salt" unit="PTB" value={fields.outletSaltPtb} onChange={set("outletSaltPtb")} error={err("outletSaltPtb")} />
            </div>
          </Section>
        </div>

        <div className="glass rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {submitted && hasErrors
              ? "Some fields are missing or out of range. They are marked in red."
              : point
                ? `Ready: ${point.name}. Values are prefilled from its usual readings; type over them with today's.`
                : "Choose the injection point, check today's readings, then get the recommendation."}
          </p>
          <Button type="submit" className="h-11 shrink-0 rounded-xl px-6 text-[15px] hover:bg-primary-hover">
            <Sparkles className="size-4" aria-hidden />
            Get recommended dose
          </Button>
        </div>
      </form>
    </div>
  );
}

function Section({ n, title, aside, children }: { n: number; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="glass rounded-2xl p-6 min-w-0">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3" aria-hidden>
          <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{n}</span>
          <span className="text-[15px] font-semibold">{title}</span>
        </div>
        {aside}
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  disabledHint,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: (string | { value: string; label: string })[];
  disabledHint?: string;
  error?: string;
}) {
  const id = useId();
  const opts = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const disabled = opts.length === 0;
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className="h-10 w-full rounded-lg border border-input bg-surface-raised px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 aria-invalid:border-overdosed"
      >
        <option value="">{disabled ? (disabledHint ?? "—") : "Select…"}</option>
        {opts.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-overdosed">{error}</p> : null}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "date";
}) {
  const id = useId();
  return (
    <div className="space-y-2 min-w-0">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        maxLength={80}
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-lg border-input bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary"
      />
    </div>
  );
}
