import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/app-shell/sidebar";
import { Features } from "@/components/home/features";
import { Hero } from "@/components/home/hero";
import { PRIMARY_CTA } from "@/components/home/styles";
import { HowItWorks } from "@/components/home/how-it-works";

/** Landing page. Renders outside the app shell (see components/app-shell/shell-frame.tsx). */
export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Hero />

      <main id="home-content" className="mx-auto flex w-full max-w-[1240px] scroll-mt-0 flex-col gap-16 px-5 py-16 sm:px-8 sm:py-20 lg:gap-24 lg:py-24">
        <section aria-label="The problem" className="max-w-[920px]">
          <p className="text-balance text-[22px] font-medium leading-[1.4] tracking-[-0.015em] text-foreground sm:text-[30px]">
            Doses are set by trial and error from slow lab results,{" "}
            <span className="text-muted-foreground">so fields overdose for months and waste one of their costliest chemicals.</span>
          </p>
        </section>

        <Features />

        <HowItWorks />

        <section
          aria-labelledby="cta-title"
          className="relative isolate overflow-hidden rounded-[20px] bg-[#0B1526] px-6 py-12 text-center sm:px-10 sm:py-16"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="home-drift-a absolute left-1/2 top-[-60%] h-[180%] w-[70%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(47,211,245,0.14),transparent)]" />
          </div>
          <h2 id="cta-title" className="text-balance text-[26px] font-semibold tracking-[-0.02em] text-white sm:text-[34px]">
            See every injection point at a glance
          </h2>
          <p className="mx-auto mt-3 max-w-[48ch] text-[16px] leading-7 text-[#C3CEDF]">
            The dashboard opens on the Performance Monitor: which points are off spec, getting worse, stable or improving.
          </p>
          <Link href="/monitor" className={`${PRIMARY_CTA} mt-8`}>
            Open Field Monitor
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
          </Link>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col items-start justify-between gap-4 px-5 py-8 sm:flex-row sm:items-center sm:px-8">
          <span className="flex items-center gap-3">
            <BrandMark className="size-8" />
            <span className="text-[15px] font-semibold tracking-[0.04em]">OPTIDOSE</span>
          </span>
          <p className="text-sm text-muted-foreground">
            Illustrative data for demonstration. OPTIDOSE recommends; engineers approve.
          </p>
        </div>
      </footer>
    </div>
  );
}
