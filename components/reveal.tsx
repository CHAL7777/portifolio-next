"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Scroll-triggered entrance. Opacity + small translate only — no blur filter,
 * so it stays cheap on low-end devices. Reduced motion is handled by MotionProvider
 * (no movement, fade only), so server and client render the same markup.
 */
export default function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "article" | "header";
}) {
  const Tag = motion[as];

  return (
    <Tag
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, delay, ease }}
      className={className}
    >
      {children}
    </Tag>
  );
}
