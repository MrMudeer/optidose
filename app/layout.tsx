import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { BrandMark, MobileNav, Sidebar } from "@/components/app-shell/sidebar";
import { MotionProvider } from "@/components/motion/provider";
import { EdgeBlur } from "@/components/ui/edge-blur";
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
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground tabular-nums">
        <MotionProvider>
        <Sidebar />
        <div className="lg:pl-[248px] flex min-h-screen flex-col">
          <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur-xl backdrop-saturate-150 shadow-[0_1px_0_rgba(15,27,45,0.06)]">
            <div className="h-16 lg:h-20 flex items-center justify-between gap-4 px-4 sm:px-8">
              <Link href="/" className="flex items-center gap-3 lg:hidden">
                <BrandMark className="size-8" />
                <span className="text-base font-semibold tracking-[0.04em]">OPTIDOSE</span>
              </Link>
              <div className="hidden lg:block text-sm text-muted-foreground">
                Kuwait fields <span className="text-foreground font-medium">KOC · KGOC</span> <span className="text-tertiary">(illustrative)</span>
                <span className="mx-2 text-tertiary">/</span>
                Demulsifier dosing from lab results
              </div>
              <span
                role="note"
                className="inline-flex h-9 items-center gap-2 rounded-full bg-primary-soft px-4 text-[13px] font-medium text-foreground ring-1 ring-primary/20"
              >
                <span className="relative flex size-2" aria-hidden>
                  <span className="absolute inset-0 rounded-full bg-primary" />
                </span>
                Illustrative data
                <span className="hidden sm:inline text-muted-foreground font-normal">· sample values</span>
              </span>
            </div>
            <MobileNav />
            <EdgeBlur height={18} />
          </header>
          <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-8 lg:py-10">{children}</main>
          <footer className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 pb-8 text-xs text-tertiary">
            OPTIDOSE recommends; engineers approve. Nothing controls pumps.
          </footer>
        </div>
        </MotionProvider>
      </body>
    </html>
  );
}
