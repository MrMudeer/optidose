"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate, motion, useInView, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Parent that staggers its <Reveal> children in on first view. */
export function Stagger({
  children,
  className,
  delay = 0,
  step = 0.06,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  step?: number;
  as?: "div" | "ul" | "section";
}) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: step, delayChildren: delay } } }}
    >
      {children}
    </Comp>
  );
}

const ITEM = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

/** Fades and slides up a little; inherits timing from the nearest <Stagger>. */
export function Reveal({
  children,
  className,
  as = "div",
  ...rest
}: { children: ReactNode; className?: string; as?: "div" | "li" | "section" } & Omit<HTMLMotionProps<"div">, "children">) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp className={className} variants={ITEM} {...rest}>
      {children}
    </Comp>
  );
}

/** Card that lifts slightly on hover (skipped with reduced motion). */
export function LiftCard({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={cn("transition-shadow duration-200 hover:shadow-[0_10px_30px_-14px_rgba(15,27,45,0.25)]", className)}
      variants={ITEM}
      whileHover={reduce ? undefined : { y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      {children}
    </motion.div>
  );
}

/** Counts from 0 to `value` once in view. Renders the final value for SSR and reduced motion. */
export function CountUp({ value, decimals = 0, duration = 0.9 }: { value: number; decimals?: number; duration?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const out = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  useEffect(() => {
    const node = out.current;
    if (!node) return;
    if (reduce || !inView) {
      node.textContent = fmt(value);
      return;
    }
    const c = animate(0, value, { duration, ease: EASE, onUpdate: (v) => (node.textContent = fmt(v)) });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, reduce]);
  return (
    <span ref={ref} className="tabular-nums">
      <span ref={out} aria-hidden>
        {fmt(value)}
      </span>
      <span className="sr-only">{fmt(value)}</span>
    </span>
  );
}

/** Shimmering placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden />;
}
