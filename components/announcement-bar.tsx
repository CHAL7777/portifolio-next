import { profile } from "@/app/data/profile";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

/**
 * The ribbon above the navbar. Edited from /admin → Profile → Announcement
 * ribbon. Server-rendered, so it's in the static HTML with no layout shift.
 * Hidden on the page it links to.
 */
export default function AnnouncementBar({ currentPath }: { currentPath?: string }) {
  const announcement = profile.announcement;
  if (!announcement?.enabled || announcement.href === currentPath) return null;

  const className =
    "group site-shell flex min-h-10 items-center justify-center gap-3 py-2 text-[0.8rem] text-[var(--ink-soft)] transition-colors hover:text-[var(--ink)]";
  const content = (
    <>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[2px] border border-[var(--accent)] px-1.5 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-[var(--accent)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
        {announcement.label}
      </span>
      <span className="min-w-0 truncate">{announcement.text}</span>
      <ArrowRight size={13} className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" aria-hidden="true" />
    </>
  );

  return (
    <aside aria-label="Announcement" className="relative border-b border-[var(--line)] bg-[var(--surface-alt)]">
      {announcement.href.startsWith("/") ? (
        <Link href={announcement.href} className={className}>
          {content}
        </Link>
      ) : (
        <a href={announcement.href} target="_blank" rel="noopener noreferrer" className={className}>
          {content}
        </a>
      )}
    </aside>
  );
}
