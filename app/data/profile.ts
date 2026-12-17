/* ─────────────────────────────────────────────────────────
   Profile — safe to import from client components.
   Content lives in content/profile.json (edited from /admin).
   It is validated at build time by app/data/portfolio.ts;
   this module only casts it, so zod stays out of the client bundle.
   ───────────────────────────────────────────────────────── */

import profileJson from "@/content/profile.json";
import type { ProfileContent } from "@/lib/content/schema";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://chaldev.vercel.app";

const content = profileJson as ProfileContent;

export const profile = {
  ...content,
  links: { ...content.links, email: `mailto:${content.email}` },
};

export const navItems = [
  { label: "Work", href: "/#work" },
  { label: "Engineering", href: "/#engineering" },
  { label: "Skills", href: "/#skills" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];
