import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkflowStep = 1 | 2 | 3;

const STEPS: { n: WorkflowStep; label: string; href: string }[] = [
  { n: 1, label: "Dose Advisor", href: "/dose-advisor" },
  { n: 2, label: "Sweet Spot", href: "/sweet-spot" },
  { n: 3, label: "Step-Down Plan", href: "/step-down" },
];

/** Workflow indicator for one injection point: 1 Dose Advisor → 2 Sweet Spot → 3 Step-Down Plan. */
export function StepBar({ current, pointId, stepDownQuery }: { current: WorkflowStep; pointId: string; stepDownQuery?: string }) {
  return (
    <nav aria-label="Workflow" className="glass rounded-2xl px-3 py-2">
      <ol className="flex flex-wrap items-center gap-1">
        {STEPS.map((s, i) => {
          const active = s.n === current;
          const done = s.n < current;
          const q = s.n === 3 && stepDownQuery ? stepDownQuery : `point=${encodeURIComponent(pointId)}`;
          return (
            <li key={s.n} className="flex items-center gap-1">
              <Link
                href={`${s.href}?${q}`}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out hover:bg-surface-raised hover:text-foreground",
                  active && "bg-primary-soft text-foreground ring-1 ring-primary/20",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-full text-[11px] font-semibold",
                    active ? "bg-primary text-primary-foreground" : done ? "bg-primary/15 text-primary" : "bg-surface-raised text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {done ? <Check className="size-3" strokeWidth={2.5} /> : s.n}
                </span>
                {s.label}
              </Link>
              {i < STEPS.length - 1 ? <ChevronRight className="size-4 text-tertiary" aria-hidden /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Sub-tabs inside step 1. */
export function AdvisorTabs({ active, pointId }: { active: "quick" | "new"; pointId: string }) {
  const tabs = [
    { key: "quick" as const, label: "Quick check", href: `/dose-advisor?point=${encodeURIComponent(pointId)}` },
    { key: "new" as const, label: "New analysis", href: "/dose-advisor/new-analysis" },
  ];
  return (
    <div role="tablist" aria-label="Dose Advisor" className="inline-flex rounded-xl bg-surface-raised p-1">
      {tabs.map((t) => (
        <Link
          key={t.key}
          role="tab"
          aria-selected={active === t.key}
          href={t.href}
          className={cn(
            "flex h-9 items-center rounded-lg px-4 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground",
            active === t.key && "bg-card text-foreground shadow-[0_1px_2px_rgba(15,27,45,0.08)]",
          )}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-xl bg-primary-soft px-4 py-3 text-sm text-foreground ring-1 ring-primary/20">
      {children}
    </p>
  );
}
