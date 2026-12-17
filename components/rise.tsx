import type { ReactNode } from "react";

/**
 * Entrance animation for content in the first screen. Pure CSS (.rise-in in
 * globals.css), so it starts at first paint. The JS-driven Reveal kept the
 * hero hidden until hydration, which delayed Largest Contentful Paint by ~4 s.
 * Use Reveal for content further down the page.
 */
export default function Rise({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "span" | "p";
}) {
  return (
    <Tag className={`rise-in ${className}`} style={delay ? { animationDelay: `${delay}s` } : undefined}>
      {children}
    </Tag>
  );
}
