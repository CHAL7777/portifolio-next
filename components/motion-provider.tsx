"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Respects the visitor's "reduce motion" setting for every motion component
 * (movement is skipped, fades stay) without changing what the server renders —
 * branching on useReducedMotion() during render caused hydration mismatches.
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
