"use client";

/**
 * Animated list. Adapted from 21st.dev "Animated List" (rmahammad): a real <ul>/<li> whose
 * items fade and slide in with a stagger and reorder with layout animation. Restyled to
 * DESIGN.md tokens; entrance runs on first load; reduced motion via the app's MotionConfig.
 */

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useHydratedReducedMotion } from "@/components/ui/kpi-counter";

const StaggerContext = React.createContext<number>(60);

export function AnimatedList({
  stagger = 60,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLUListElement> & { stagger?: number }) {
  return (
    <StaggerContext.Provider value={stagger}>
      <ul className={cn("flex flex-col gap-1.5", className)} {...props}>
        <AnimatePresence initial>{children}</AnimatePresence>
      </ul>
    </StaggerContext.Provider>
  );
}

export function AnimatedListItem({
  index = 0,
  className,
  children,
}: {
  index?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const reduce = useHydratedReducedMotion();
  const stagger = React.useContext(StaggerContext);
  return (
    <motion.li
      layout={reduce ? false : "position"}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: reduce ? 0 : 0.3, ease: [0.2, 0, 0, 1], delay: reduce ? 0 : (index * stagger) / 1000 + 0.1 }}
      className={className}
    >
      {children}
    </motion.li>
  );
}

export default AnimatedList;
