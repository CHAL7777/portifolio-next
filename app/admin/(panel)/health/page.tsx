import { Notice, PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/admin/auth";
import { tryLoadSection } from "@/lib/admin/content-store";
import { healthReport, type HealthItem, type HealthKind } from "@/lib/admin/health";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Content health" };

const badge: Record<HealthKind, { label: string; className: string }> = {
  todo: { label: "To do", className: "border-[var(--accent)] text-[var(--accent)]" },
  warning: { label: "Check", className: "border-[var(--accent-2)] text-[var(--accent-2)]" },
  note: { label: "Note", className: "border-[var(--line-strong)] text-[var(--muted)]" },
};

/** Items about the same project / area, in first-seen order. */
function bySubject(items: HealthItem[]) {
  const map = new Map<string, HealthItem[]>();
  for (const item of items) map.set(item.anchor, [...(map.get(item.anchor) ?? []), item]);
  return [...map.entries()].map(([anchor, list]) => ({ anchor, subject: list[0].subject, items: list }));
}

function Item({ item }: { item: HealthItem }) {
  const { label, className } = badge[item.kind];
  return (
    <li className="flex items-start gap-3 py-3">
      <span className={`mt-0.5 w-14 shrink-0 rounded-[2px] border px-1.5 py-0.5 text-center font-mono text-[0.6rem] uppercase tracking-[0.1em] ${className}`}>
        {label}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-[var(--ink)]">{item.message}</p>
        {item.hint && <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{item.hint}</p>}
      </div>
      <Link href={item.href} className="rule-link shrink-0" aria-label={`Fix: ${item.message} (${item.subject})`}>
        Fix <ArrowRight size={12} aria-hidden="true" />
      </Link>
    </li>
  );
}

export default async function HealthPage() {
  await requireAdmin();
  const [projects, engineering, about] = await Promise.all([
    tryLoadSection("projects"),
    tryLoadSection("engineering"),
    tryLoadSection("about"),
  ]);

  const header = (
    <PageHeader
      kicker="Content health"
      title="What's unfinished"
      description="Unmeasured metrics, unwritten sections, claims without evidence, and the notes you left yourself. Fix them in the editors; this page updates from the saved content."
    />
  );

  if (!projects.ok || !engineering.ok || !about.ok) {
    const error = [projects, engineering, about].find((r) => !r.ok);
    return (
      <div className="pb-16">
        {header}
        <Notice tone="error" title="Couldn't load content">
          {error && !error.ok ? error.error : null}
        </Notice>
      </div>
    );
  }

  const report = healthReport({ projects: projects.data.projects, engineering: engineering.data.areas, about: about.data });
  const actionable = report.groups.map((g) => ({ ...g, items: g.items.filter((i) => i.kind !== "note") }));
  const notes = report.groups.flatMap((g) => g.items.filter((i) => i.kind === "note"));

  return (
    <div className="pb-16">
      {header}

      <p className="mb-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
        <span>
          <strong className="text-[var(--ink)] tabular-nums">{report.counts.todo}</strong> to do
        </span>
        <span>
          <strong className="text-[var(--ink)] tabular-nums">{report.counts.warning}</strong> to check
        </span>
        <span>
          <strong className="text-[var(--ink)] tabular-nums">{report.counts.note}</strong> notes
        </span>
      </p>

      {report.open === 0 && (
        <Notice tone="info" title="Nothing unfinished">
          Every metric is measured, every case study is written, and every claim has a link.
        </Notice>
      )}

      {actionable
        .filter((g) => g.items.length > 0)
        .map((group) => (
          <section key={group.title} className="mb-12" aria-labelledby={`health-${group.title}`}>
            <h2 id={`health-${group.title}`} className="section-index">
              <span className="meta-mono">{group.title}</span>
            </h2>
            {bySubject(group.items).map(({ anchor, subject, items }) => (
              <div key={anchor} id={anchor} className="scroll-mt-24 border-b border-[var(--line)] py-4 last:border-b-0">
                <h3 className="display-title text-base">{subject}</h3>
                <ul className="divide-y divide-[var(--line)]">
                  {items.map((item, i) => (
                    <Item key={i} item={item} />
                  ))}
                </ul>
              </div>
            ))}
          </section>
        ))}

      <section id="notes" className="scroll-mt-24" aria-labelledby="health-notes">
        <h2 id="health-notes" className="section-index">
          <span className="meta-mono">Your notes</span>
        </h2>
        {notes.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-[var(--muted)]">
            <CheckCircle2 size={14} aria-hidden="true" /> No notes.
          </p>
        ) : (
          bySubject(notes).map(({ anchor, subject, items }) => (
            <div key={anchor} className="border-b border-[var(--line)] py-4 last:border-b-0">
              <h3 className="display-title text-base">{subject}</h3>
              <ul className="divide-y divide-[var(--line)]">
                {items.map((item, i) => (
                  <Item key={i} item={item} />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
