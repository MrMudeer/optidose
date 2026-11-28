"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

/** Respects the OS "reduce motion" setting for every motion component, without changing server markup. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
