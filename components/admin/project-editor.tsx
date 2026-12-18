"use client";

import { saveProjectAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import type { Project, ProjectMetric } from "@/lib/content/schema";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Checkbox, ColorField, FormSection, Repeater, StringList, TextArea, TextField } from "./fields";
import { FileField } from "./file-field";
import { DraftBanner, SaveBar } from "./save-bar";
import { useEditor, type Path } from "./use-editor";

function emptyProject(): Project {
  return {
    slug: "",
    title: "",
    category: "",
    year: "",
    role: "",
    status: "Live",
    image: "",
    imageAlt: "",
    accent: "#ff4a1c",
    summary: "",
    problem: "",
    goals: [""],
    solution: "",
    features: [""],
    architecture: "",
    decisions: [""],
    challenge: { bottleneck: "", fix: "" },
    whatBroke: null,
    doDifferently: "",
    lessons: "",
    result: "",
    metrics: [
      { label: "Lighthouse perf", value: null, note: "mobile" },
      { label: "LCP", value: null, note: "mobile, p75" },
    ],
    technologies: [""],
    liveUrl: "",
  };
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export default function ProjectEditor({
  initial,
  originalSlug: initialSlug,
  version,
  mode,
}: {
  /** null when creating a new project. */
  initial: Project | null;
  /** null when creating a new project. */
  originalSlug: string | null;
  version: string;
  mode: ContentMode;
}) {
  const router = useRouter();
  const [originalSlug, setOriginalSlug] = useState(initialSlug);
  const editor = useEditor({ draftKey: `project:${initialSlug ?? "new"}`, initial: initial ?? emptyProject(), version });
  const { value: p, set, err } = editor;
  const isNew = originalSlug === null;

  async function save() {
    const result = await editor.save((data, v) => saveProjectAction(originalSlug, data, v));
    if (result.ok && result.slug && result.slug !== originalSlug) {
      setOriginalSlug(result.slug);
      router.replace(`/admin/projects/${result.slug}`, { scroll: false });
    }
  }

  // Suggest a slug from the title until the slug is edited by hand.
  function setTitle(title: string) {
    if (isNew && (p.slug === "" || p.slug === slugify(p.title))) set(["slug"], slugify(title));
    set(["title"], title);
  }

  const text = (path: Path, label: string, opts: { rows?: number; hint?: string; id?: string } = {}) => (
    <TextArea
      id={opts.id}
      label={label}
      rows={opts.rows ?? 3}
      hint={opts.hint}
      value={path.reduce<unknown>((o, k) => (o as Record<string | number, unknown>)?.[k], p) as string}
      onChange={(v) => set(path, v)}
      error={err(path)}
    />
  );

  const list = (key: "goals" | "features" | "decisions" | "technologies", label: string, noun: string, multiline = true) => (
    <StringList
      id={key}
      label={label}
      noun={noun}
      multiline={multiline}
      items={p[key]}
      onChange={(items) => set([key], items)}
      error={err([key])}
      itemError={(i) => err([key, i])}
    />
  );

  return (
    <>
      <DraftBanner draft={editor.restorable} onRestore={editor.restore} onDiscard={editor.discardDraft} />

      {!isNew && (
        <p className="-mt-4 mb-8">
          <a href={`/work/${originalSlug}`} target="_blank" rel="noopener noreferrer" className="rule-link">
            View live case study <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        </p>
      )}

      <FormSection title="Basics" description="The card on the home page and the header of the case study.">
        <TextField label="Title" value={p.title} onChange={setTitle} error={err(["title"])} />
        <TextField
          label="Slug"
          mono
          value={p.slug}
          onChange={(v) => set(["slug"], v)}
          error={err(["slug"])}
          hint={
            isNew
              ? `The case study's address: /work/${p.slug || "…"}`
              : `/work/${p.slug}. Changing it breaks links you've already shared to /work/${originalSlug}.`
          }
        />
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Category" placeholder="Commerce" value={p.category} onChange={(v) => set(["category"], v)} error={err(["category"])} />
          <TextField label="Year" placeholder="2026" value={p.year} onChange={(v) => set(["year"], v)} error={err(["year"])} />
          <TextField label="Status" placeholder="Live" value={p.status} onChange={(v) => set(["status"], v)} error={err(["status"])} />
        </div>
        <TextField
          label="Your role"
          value={p.role}
          onChange={(v) => set(["role"], v)}
          error={err(["role"])}
          hint="Be exact: “Frontend developer” unless you built the server and database too."
        />
        <ColorField label="Accent color" value={p.accent} onChange={(v) => set(["accent"], v)} error={err(["accent"])} />
        <Checkbox label="Featured" hint="Featured projects get the large cards at the top of Work." checked={p.featured === true} onChange={(v) => set(["featured"], v || undefined)} />
      </FormSection>

      <FormSection title="Links">
        <TextField
          label="Live URL"
          type="url"
          mono
          value={p.liveUrl}
          onChange={(v) => set(["liveUrl"], v || undefined)}
          error={err(["liveUrl"])}
          hint="Leave empty until the project is deployed; the live-site link is hidden until then."
        />
        <TextField
          id="sourceUrl"
          label="Source URL"
          type="url"
          mono
          value={p.sourceUrl}
          onChange={(v) => set(["sourceUrl"], v || undefined)}
          error={err(["sourceUrl"])}
          hint="Only for a public repository."
        />
        <Checkbox
          label="Private repository"
          hint="Shows a muted “Private repo” badge instead of a source link."
          checked={p.repoVisibility === "private"}
          onChange={(v) => set(["repoVisibility"], v ? "private" : undefined)}
        />
      </FormSection>

      <FormSection title="Card" description="What a visitor sees before opening the case study.">
        <FileField label="Screenshot" target="image" mode={mode} value={p.image} onChange={(v) => set(["image"], v)} error={err(["image"])} hint="16:10 works best." />
        {text(["imageAlt"], "Image description (alt text)", { rows: 2, hint: "Describe what's on screen for people who can't see it." })}
        {text(["summary"], "Summary", { rows: 2 })}
      </FormSection>

      <FormSection title="Case study" description="Problem → solution → how it's built → what was hard.">
        {text(["problem"], "01 · Problem")}
        {list("goals", "02 · Goals", "goal")}
        {text(["solution"], "03 · Solution", { rows: 4 })}
        {list("features", "04 · Features", "feature", false)}
        {text(["architecture"], "05 · Architecture", { rows: 4 })}
        {list("decisions", "06 · Decisions", "decision")}
        {text(["challenge", "bottleneck"], "07 · Hardest part — the bottleneck", { rows: 4 })}
        {text(["challenge", "fix"], "07 · Hardest part — the fix you shipped", { rows: 4 })}
        <TextArea
          id="whatBroke"
          label="08 · What broke"
          rows={4}
          value={p.whatBroke}
          onChange={(v) => set(["whatBroke"], v === "" ? null : v)}
          error={err(["whatBroke"])}
          hint="A real bug or wrong assumption. Leave empty until you've written it; it's left out of the live page until then."
        />
        {text(["doDifferently"], "08 · What I'd do differently", { rows: 3 })}
        {text(["lessons"], "Lessons", { rows: 2 })}
        {text(["result"], "09 · Result", { rows: 2 })}
      </FormSection>

      <FormSection title="Results" description="Leave a metric's value empty until you've measured it; it's hidden in production until then.">
        <Repeater<ProjectMetric>
          id="metrics"
          label="Metrics"
          noun="metric"
          compact
          items={p.metrics}
          onChange={(metrics) => set(["metrics"], metrics)}
          error={err(["metrics"])}
          create={() => ({ label: "", value: null })}
          render={(m, i) => (
            <>
              <TextField label={`Metric ${i + 1} label`} hideLabel placeholder="Label" value={m.label} onChange={(v) => set(["metrics", i, "label"], v)} error={err(["metrics", i, "label"])} />
              <TextField
                label={`Metric ${i + 1} value`}
                hideLabel
                placeholder="Not measured"
                value={m.value}
                onChange={(v) => set(["metrics", i, "value"], v === "" ? null : v)}
                error={err(["metrics", i, "value"])}
              />
              <TextField
                label={`Metric ${i + 1} note`}
                hideLabel
                placeholder="Note (optional)"
                value={m.note}
                onChange={(v) => set(["metrics", i, "note"], v || undefined)}
                error={err(["metrics", i, "note"])}
              />
            </>
          )}
        />
        {list("technologies", "Technologies", "technology", false)}
      </FormSection>

      <FormSection title="Admin notes" description="Reminders for yourself. Never shown on the site, but stored in the repo — and the repo is public.">
        <StringList
          id="adminNotes"
          label="Notes"
          noun="note"
          multiline
          items={p.adminNotes}
          onChange={(notes) => set(["adminNotes"], notes.length > 0 ? notes : undefined)}
          itemError={(i) => err(["adminNotes", i])}
        />
      </FormSection>

      <SaveBar editor={editor} mode={mode} onSave={save} />
    </>
  );
}
