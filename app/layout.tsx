import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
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
      <body className="min-h-full flex flex-col bg-background text-foreground tabular-nums">
        <div
          role="note"
          className="h-8 flex items-center justify-center gap-2 bg-primary-soft text-foreground text-[13px] font-medium"
        >
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          Illustrative data: all figures are sample values.
        </div>
        <SiteHeader />
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-10">{children}</main>
        <footer>
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 text-xs text-tertiary">
            OPTIDOSE recommends; engineers approve. Nothing controls pumps.
          </div>
        </footer>
      </body>
    </html>
  );
}
