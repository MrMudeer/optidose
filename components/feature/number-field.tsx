"use client";

import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { looksLikeDecimalComma } from "@/lib/parse";

export { parseNumber } from "@/lib/parse";

/** Text-based numeric input (accepts "35,000"), with unit and inline error. */
export function NumberField({
  label,
  unit,
  value,
  onChange,
  error,
  placeholder,
}: {
  label: string;
  unit: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className="h-10 tabular-nums pr-20 rounded-lg border-input bg-surface-raised focus-visible:ring-2 focus-visible:ring-primary"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
          {unit}
        </span>
      </div>
      {error ? (
        <p id={`${id}-err`} className="text-xs text-overdosed">
          {looksLikeDecimalComma(value) ? "Use a dot for decimals, e.g. 0.12. " : ""}
          {error}
        </p>
      ) : null}
    </div>
  );
}
