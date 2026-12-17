"use client";

import { ADMIN_HINT_COOKIE } from "@/lib/admin/hint";
import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { useSyncExternalStore } from "react";

// Cookies have no change event; the value is read once per render, which is enough here.
const subscribe = () => () => {};
const hasHint = () => document.cookie.split("; ").some((c) => c.startsWith(`${ADMIN_HINT_COOKIE}=`));

/**
 * "Admin" link, shown only in browsers where you've signed in to /admin.
 * Never rendered on the server, so visitors (and the static HTML) never contain it.
 * - "nav":    compact button in the header, from the sm breakpoint up
 * - "drawer": text link in the mobile menu, next to GitHub / LinkedIn / Resume
 */
export default function AdminLink({ variant, onClick }: { variant: "nav" | "drawer"; onClick?: () => void }) {
  const visible = useSyncExternalStore(subscribe, hasHint, () => false);
  if (!visible) return null;

  if (variant === "drawer") {
    return (
      <Link href="/admin" prefetch={false} onClick={onClick} className="rule-link">
        <LayoutDashboard size={12} aria-hidden="true" /> Admin
      </Link>
    );
  }

  return (
    <Link
      href="/admin"
      prefetch={false}
      onClick={onClick}
      className="hidden h-10 items-center gap-2 rounded-[3px] border border-[var(--line)] px-2.5 font-mono text-[0.66rem] uppercase tracking-[0.1em] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] sm:inline-flex"
    >
      <LayoutDashboard size={15} aria-hidden="true" />
      Admin
    </Link>
  );
}
