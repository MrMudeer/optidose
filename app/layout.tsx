import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "OPTIDOSE: right demulsifier dose, right product",
  description:
    "Find the right demulsifier dose and product for each injection point, from lab results only.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${plexSans.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <div
          role="note"
          className="h-7 flex items-center justify-center bg-primary text-primary-foreground font-mono text-xs font-medium uppercase tracking-[0.12em]"
        >
          Illustrative data · not real field results
        </div>
        <SiteHeader />
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
        <footer className="border-t border-border">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 text-xs text-muted-foreground">
            OPTIDOSE recommends; engineers approve. Nothing here controls pumps.
          </div>
        </footer>
      </body>
    </html>
  );
}
