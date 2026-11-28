"use client";

import { motion } from "motion/react";
import { FlaskConical, LineChart, Target, type LucideIcon } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

const STEPS: { icon: LucideIcon; title: string; line: string }[] = [
  { icon: FlaskConical, title: "Enter lab results", line: "Today's BS&W, salt and flow rates for an injection point." },
  { icon: Target, title: "Get the right dose", line: "The lowest dose that reliably meets spec, with a safety margin." },
  { icon: LineChart, title: "Track savings and quality", line: "Chemical saved, always shown next to BS&W and salt vs spec." },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="rounded-[20px] bg-surface-raised px-6 py-10 ring-1 ring-inset ring-border sm:px-10 lg:px-14 lg:py-12">
      <h2 id="how-title" className="text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">
        How it works
      </h2>
      <motion.ol
        className="relative mt-10 grid gap-10 md:grid-cols-3 md:gap-8"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.18 } } }}
      >
        {/* connector drawn left to right behind the step markers (desktop) */}
        <motion.span
          aria-hidden
          className="absolute left-6 right-[calc(33.333%-1.5rem)] top-6 hidden h-px origin-left bg-[linear-gradient(90deg,var(--primary),rgba(14,116,144,0.25))] md:block"
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: 1.1, ease: EASE } } }}
        />
        {STEPS.map(({ icon: Icon, title, line }, i) => (
          <motion.li
            key={title}
            className="relative"
            variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } }}
          >
            <span className="relative z-10 flex size-12 items-center justify-center rounded-2xl bg-white text-primary shadow-[0_4px_14px_-6px_rgba(15,27,45,0.18)] ring-1 ring-inset ring-border">
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            <h3 className="mt-5 flex items-baseline gap-2 text-[17px] font-semibold tracking-[-0.01em]">
              <span className="text-sm font-semibold tabular-nums text-primary">{i + 1}.</span>
              {title}
            </h3>
            <p className="mt-2 max-w-[34ch] text-[15px] leading-6 text-muted-foreground">{line}</p>
          </motion.li>
        ))}
      </motion.ol>
    </section>
  );
}
