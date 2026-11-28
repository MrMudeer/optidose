"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Coins, Gauge, History, LayoutDashboard, Scale, ScanText, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon };

const NAV_ROW = 48;

const ITEMS: Item[] = [
  { href: "/", label: "Performance Monitor", icon: LayoutDashboard },
  { href: "/dose-advisor", label: "Dose Advisor", icon: Gauge },
  { href: "/history", label: "Sample History", icon: History },
  { href: "/cost", label: "Cost Intelligence", icon: Coins },
  { href: "/vendors", label: "Vendor Comparison", icon: Scale },
  { href: "/lab-reader", label: "Lab Reader (AI)", icon: ScanText },
];

function useActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex size-9 items-center justify-center rounded-xl bg-[#0E7490] text-white",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 16 16" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M8 1.75c2.5 3 4.25 5.4 4.25 7.75a4.25 4.25 0 0 1-8.5 0C3.75 7.15 5.5 4.75 8 1.75Z" />
        <path d="M6 10.25a2 2 0 0 0 2 2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

/** Line-art oilfield skyline (pump jack, tanks, flare stack) drawn as crisp geometry. */
function FieldSkyline() {
  return (
    <svg viewBox="0 0 240 120" className="w-full text-[#2FD3F5]" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden>
      <defs>
        <linearGradient id="sky-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <rect x="0" y="60" width="240" height="60" fill="url(#sky-fade)" stroke="none" />
      <g opacity="0.35" strokeLinejoin="round" strokeLinecap="round">
        {/* pump jack */}
        <path d="M30 112 L52 62 L74 112" />
        <path d="M18 70 L96 52" />
        <path d="M96 52 q10 -2 10 10 v8" />
        <path d="M100 70 v42" />
        <circle cx="52" cy="62" r="3" />
        <rect x="14" y="66" width="10" height="12" rx="2" />
        {/* tanks */}
        <rect x="132" y="78" width="30" height="34" rx="3" />
        <path d="M132 86 h30 M132 96 h30" opacity="0.6" />
        <rect x="166" y="88" width="22" height="24" rx="3" />
        {/* flare stack */}
        <path d="M210 112 V44 M206 112 l4 -68 l4 68" />
        <path d="M210 40 q-4 -8 0 -14 q4 6 0 14" />
        <path d="M0 112.5 H240" opacity="0.8" />
      </g>
    </svg>
  );
}

/** Desktop sidebar (DESIGN.md 5.7): brand, labelled nav, oilfield linework at the foot. */
export function Sidebar() {
  const isActive = useActive();
  const activeIndex = ITEMS.findIndex((it) => isActive(it.href));
  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-[248px] flex-col bg-[#0B1526] text-[#E6ECF5]">
      <Link href="/" className="flex items-center gap-3 px-6 h-20 shrink-0">
        <BrandMark />
        <span className="leading-tight">
          <span className="block text-[17px] font-semibold tracking-[0.04em]">OPTIDOSE</span>
          <span className="block text-xs text-[#9AABC4]">Demulsifier optimisation</span>
        </span>
      </Link>
      {/* Gliding highlight adapted from 21st.dev "Animated Sidebar" (sarmaasis / Caliper UI). */}
      <nav aria-label="Main" className="px-3 pt-4">
        <ul className="relative">
          {activeIndex >= 0 ? (
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 rounded-xl bg-[linear-gradient(90deg,rgba(47,211,245,0.16),rgba(255,255,255,0.05))] ring-1 ring-[rgba(47,211,245,0.28)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{ height: NAV_ROW - 4, transform: `translateY(${activeIndex * NAV_ROW + 2}px)` }}
            />
          ) : null}
          {ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href} style={{ height: NAV_ROW }}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex h-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-[#9AABC4] transition-colors duration-150 ease-out hover:text-white focus-visible:outline-2 focus-visible:outline-[#2FD3F5]",
                    active && "text-white",
                  )}
                >
                  <span
                    className={cn(
                      "relative flex size-7 items-center justify-center rounded-lg transition-colors duration-150",
                      active ? "bg-[rgba(47,211,245,0.16)] text-[#2FD3F5]" : "text-[#8395B2] group-hover:bg-white/[0.05] group-hover:text-white",
                    )}
                  >
                    <Icon className="size-[17px] shrink-0" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="relative">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto">
        <p className="px-6 pb-3 text-xs leading-[18px] text-[#8395B2]">
          Lab results only. OPTIDOSE recommends; engineers approve.
        </p>
        <FieldSkyline />
      </div>
    </aside>
  );
}

/** Below lg: brand + the same items as a horizontal tab row. */
export function MobileNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="lg:hidden flex gap-1 overflow-x-auto [scrollbar-width:none] px-4 pb-3">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 h-10 text-sm font-medium text-muted-foreground",
              active && "bg-primary-soft text-foreground ring-1 ring-primary/20",
            )}
          >
            <Icon className={cn("size-4", active && "text-primary")} strokeWidth={1.75} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
