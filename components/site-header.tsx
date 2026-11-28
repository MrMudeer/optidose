"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b border-border bg-card">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="font-mono font-semibold tracking-wide flex items-center gap-2 shrink-0">
          <span className="size-2 rounded-full bg-primary" aria-hidden />
          OPTIDOSE
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto text-sm">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-1.5 rounded-sm whitespace-nowrap text-muted-foreground hover:text-foreground hover:bg-muted",
                  active && "text-primary bg-muted",
                )}
              >
                {item.short}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
