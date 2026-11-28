"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const items = [{ href: "/", short: "Overview" }, ...NAV_ITEMS];
  return (
    <header className="border-b border-border bg-background">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
        <Link href="/" className="flex items-center gap-2 shrink-0 text-base font-semibold tracking-[0.02em]">
          <span className="size-2.5 rounded-[3px] bg-primary" aria-hidden />
          OPTIDOSE
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto self-stretch">
          {items.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center px-3 whitespace-nowrap text-sm font-medium text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground",
                  active && "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary",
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
