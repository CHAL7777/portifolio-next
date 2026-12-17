import type { AboutContent, EngineeringArea, Project } from "@/lib/content/schema";

/* ─────────────────────────────────────────────────────────
   Content health: everything that is unfinished, unverified,
   or that you left yourself a note about. Pure function over
   the content, so it never disagrees with what's in the repo.
   ───────────────────────────────────────────────────────── */

export type HealthKind = "todo" | "warning" | "note";

export type HealthItem = {
  kind: HealthKind;
  /** What the item is about, e.g. "SoleFlow Footwear Store". */
  subject: string;
  message: string;
  hint?: string;
  /** Admin URL that opens the field to fix. */
  href: string;
  /** Groups items about the same thing; also the element id on the health page. */
  anchor: string;
};

export type HealthGroup = { title: string; items: HealthItem[] };

export function projectHealth(project: Project): HealthItem[] {
  const subject = project.title;
  const anchor = project.slug;
  const base = `/admin/projects/${project.slug}`;
  const items: Array<Omit<HealthItem, "anchor">> = [];

  for (const metric of project.metrics) {
    if (metric.value !== null) continue;
    items.push({
      kind: "todo",
      subject,
      message: `Metric not measured: ${metric.label}${metric.note ? ` (${metric.note})` : ""}`,
      hint: /lighthouse|lcp/i.test(metric.label)
        ? "Run PageSpeed Insights (mobile) on the live URL."
        : "Fill in the number, or remove the metric. Unmeasured metrics are hidden in production.",
      href: `${base}#metrics`,
    });
  }

  if (project.whatBroke === null) {
    items.push({
      kind: "todo",
      subject,
      message: "“What broke” isn't written",
      hint: "A real bug or wrong assumption you hit. It's left out of the case study until written.",
      href: `${base}#whatBroke`,
    });
  }

  if (!project.sourceUrl && project.repoVisibility !== "private") {
    items.push({
      kind: "warning",
      subject,
      message: "No source link, and not marked as a private repo",
      hint: "Add the repository URL, or mark it private so the card says so instead of showing nothing.",
      href: `${base}#sourceUrl`,
    });
  }

  if (project.metrics.length === 0) {
    items.push({
      kind: "warning",
      subject,
      message: "No result metrics",
      hint: "Even one honest number (routes, data models, languages) makes the result concrete.",
      href: `${base}#metrics`,
    });
  }

  for (const note of project.adminNotes ?? []) {
    items.push({ kind: "note", subject, message: note, href: `${base}#adminNotes` });
  }

  return items.map((item) => ({ ...item, anchor }));
}

function engineeringHealth(areas: EngineeringArea[]): HealthItem[] {
  return areas.flatMap((area, i): HealthItem[] => {
    const href = `/admin/engineering#area-${i}`;
    const anchor = `area-${i}`;
    if (area.evidence.length === 0) {
      return [{ kind: "warning", subject: area.title, message: "No evidence listed", href, anchor }];
    }
    return area.evidence
      .filter((ref) => !ref.href)
      .map((ref) => ({
        kind: "warning" as const,
        subject: area.title,
        message: `Evidence “${ref.label}” has no link`,
        hint: "Point it at a public repo or a case study, or it reads as an unbacked claim.",
        href,
        anchor,
      }));
  });
}

function aboutHealth(about: AboutContent): HealthItem[] {
  return about.timeline.flatMap((entry, i) =>
    (entry.adminNotes ?? []).map((note) => ({
      kind: "note" as const,
      subject: `${entry.title} — ${entry.organization}`,
      message: note,
      href: `/admin/about#timeline-${i}`,
      anchor: `timeline-${i}`,
    })),
  );
}

export function healthReport(content: { projects: Project[]; engineering: EngineeringArea[]; about: AboutContent }) {
  const groups: HealthGroup[] = [
    { title: "Projects", items: content.projects.flatMap(projectHealth) },
    { title: "Engineering", items: engineeringHealth(content.engineering) },
    { title: "About", items: aboutHealth(content.about) },
  ];
  const all = groups.flatMap((g) => g.items);
  const counts = {
    todo: all.filter((i) => i.kind === "todo").length,
    warning: all.filter((i) => i.kind === "warning").length,
    note: all.filter((i) => i.kind === "note").length,
  };
  return { groups, counts, open: counts.todo + counts.warning };
}
