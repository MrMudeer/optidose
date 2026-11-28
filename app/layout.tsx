import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { MobileNav, Sidebar } from "@/components/app-shell/sidebar";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "OPTIDOSE: right demulsifier dose, right product",
  description:
    "Find the right demulsifier dose and product for each injection point, from lab results only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground tabular-nums">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
          <div className="h-16 flex items-center justify-between gap-4 px-4 md:pl-6 md:pr-8">
            <Link href="/" className="flex items-center gap-3 shrink-0">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground" aria-hidden>
                <svg viewBox="0 0 16 16" className="size-4" fill="currentColor">
                  <path d="M8 1.5c2.6 3.1 4.5 5.6 4.5 8a4.5 4.5 0 0 1-9 0c0-2.4 1.9-4.9 4.5-8Z" />
                </svg>
              </span>
              <span className="text-base font-semibold tracking-[0.02em]">OPTIDOSE</span>
              <span className="hidden lg:inline text-sm text-muted-foreground border-l border-border pl-3">
                Demulsifier dosing from lab results
              </span>
            </Link>
            <span
              role="note"
              className="inline-flex h-8 items-center gap-2 rounded-full bg-primary-soft px-3.5 text-[13px] font-medium text-foreground"
            >
              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
              Illustrative data
              <span className="hidden sm:inline text-muted-foreground font-normal">· all figures are sample values</span>
            </span>
          </div>
          <MobileNav />
        </header>
        <Sidebar />
        <div className="md:pl-[84px] flex min-h-[calc(100vh-4rem)] flex-col">
          <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-8 md:py-10">{children}</main>
          <footer className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 pb-8 text-xs text-tertiary">
            OPTIDOSE recommends; engineers approve. Nothing controls pumps.
          </footer>
        </div>
      </body>
    </html>
  );
}
