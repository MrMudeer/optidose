"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/app-shell/sidebar";
import { DoseCurve } from "./dose-curve";
import { PRIMARY_CTA } from "./styles";

const EASE = [0.22, 1, 0.36, 1] as const;
const rise = (delay: number) => ({
  initial: { opacity: 0, y: 14, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { delay, duration: 0.7, ease: EASE },
});

function TopBar() {
  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="mx-auto flex h-20 w-full max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8"
    >
      <Link href="/" className="flex items-center gap-3" aria-label="OPTIDOSE home">
        <BrandMark className="size-9" />
        <span className="hidden leading-tight sm:block">
          <span className="block text-[15px] font-semibold tracking-[0.04em] text-white">OPTIDOSE</span>
          <span className="block text-xs text-[#9AABC4]">Demulsifier optimisation</span>
        </span>
      </Link>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-[#C3CEDF] ring-1 ring-inset ring-white/10 sm:inline-flex">
          <span className="size-1.5 rounded-full bg-[#2FD3F5]" aria-hidden />
          Illustrative data
        </span>
        <Link
          href="/monitor"
          className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 transition-colors duration-200 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2FD3F5]"
        >
          Open Field Monitor
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </motion.header>
  );
}

export function Hero() {
  return (
    <section
      aria-labelledby="home-title"
      className="relative isolate overflow-hidden bg-[#0B1526] text-[#E6ECF5]"
    >
      {/* Ambient light: two soft blue fields that drift slowly (static with reduced motion). */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="home-drift-a absolute -left-[10%] -top-[30%] h-[120%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgba(76,141,255,0.22),transparent)]" />
        <div className="home-drift-b absolute -right-[15%] top-[10%] h-[110%] w-[65%] rounded-full bg-[radial-gradient(closest-side,rgba(47,211,245,0.14),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(154,171,196,0.3),transparent)]" />
      </div>

      <TopBar />
      <div className="mx-auto grid w-full max-w-[1240px] items-center gap-12 px-5 pb-16 pt-10 sm:px-8 sm:pb-20 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12 lg:pb-28 lg:pt-20">
        <div className="max-w-[560px]">
          <motion.h1
            id="home-title"
            {...rise(0.05)}
            className="text-[44px] font-semibold leading-[1] tracking-[0.02em] text-white sm:text-[64px] lg:text-[72px]"
          >
            OPTIDOSE
          </motion.h1>
          <motion.p {...rise(0.15)} className="mt-6 max-w-[30ch] text-lg leading-[1.5] text-[#C3CEDF] sm:text-[21px]">
            The right demulsifier dose and product for every injection point, from the lab data you already have.
          </motion.p>
          <motion.div {...rise(0.27)} className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/monitor"
              className={PRIMARY_CTA}
            >
              Open Field Monitor
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
            </Link>
            <Link
              href="/dose-advisor"
              className="inline-flex h-12 shrink-0 whitespace-nowrap items-center justify-center rounded-xl px-6 text-[15px] font-medium text-white ring-1 ring-inset ring-white/20 transition-colors duration-200 hover:bg-white/[0.06] hover:ring-white/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2FD3F5]"
            >
              Get a dose recommendation
            </Link>
          </motion.div>
          <motion.p {...rise(0.38)} className="mt-8 text-[13px] leading-5 text-[#8395B2]">
            Lab results only. OPTIDOSE recommends; engineers approve. Nothing controls pumps.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8, ease: EASE }}
          className="relative rounded-2xl bg-white/[0.03] p-4 ring-1 ring-inset ring-white/[0.08] sm:p-6"
        >
          <div className="mb-2 flex items-center justify-between gap-3 px-1">
            <p className="text-sm font-medium text-white normal-nums">Dose response, injection point WH-12</p>
            <span className="shrink-0 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-[#9AABC4]">
              Illustrative data
            </span>
          </div>
          <DoseCurve />
        </motion.div>
      </div>
    </section>
  );
}
