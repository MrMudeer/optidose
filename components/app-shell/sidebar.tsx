"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crosshair, Gauge, LayoutDashboard, Scale, ScanText, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon };

const ITEMS: Item[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/dose-check", label: "Dose Check", icon: Gauge },
  { href: "/sweet-spot", label: "Sweet Spot", icon: Crosshair },
  { href: "/vendors", label: "Vendors", icon: Scale },
  { href: "/lab-reader", label: "Lab Reader", icon: ScanText },
];

function useActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

/** Slim icon rail on desktop (DESIGN.md 5.7). */
export function Sidebar() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Main"
      className="hidden md:flex fixed inset-y-0 left-0 z-30 w-[84px] flex-col items-center gap-1 bg-card pt-[76px] pb-6"
    >
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex w-[72px] flex-col items-center gap-1.5 rounded-xl py-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary",
              active && "text-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-10 items-center justify-center rounded-lg transition-colors duration-150 ease-out group-hover:bg-surface-raised",
                active && "bg-primary-soft text-primary-hover group-hover:bg-primary-soft",
              )}
            >
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            <span className="leading-4 text-center">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Below md: the same items as a horizontal tab row under the top bar. */
export function MobileNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="md:hidden flex gap-1 overflow-x-auto [scrollbar-width:none] px-4 pb-3 bg-background">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-lg px-3 h-10 text-sm font-medium text-muted-foreground",
              active && "bg-primary-soft text-foreground",
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
