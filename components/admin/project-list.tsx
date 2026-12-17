"use client";

import { saveProjectListAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import { ArrowDown, ArrowUp, Pencil, Star, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { SaveBar } from "./save-bar";
import { useEditor } from "./use-editor";

export type ProjectRow = {
  slug: string;
  title: string;
  category: string;
  year: string;
  status: string;
  featured: boolean;
  /** Open to-dos + warnings from the health check. */
  openItems: number;
};

type Entry = ProjectRow & { deleted: boolean };

const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-transparent text-[var(--muted)] transition-colors hover:border-[var(--line)] hover:text-[var(--ink)] disabled:pointer-events-none disabled:opacity-30";

/**
 * Order, featured flags, and deletions are staged here and committed together,
 * so reordering three projects is one commit (and one redeploy), not three.
 */
export default function ProjectList({ rows, version, mode }: { rows: ProjectRow[]; version: string; mode: ContentMode }) {
  const editor = useEditor<Entry[]>({
    draftKey: "project-list",
    initial: rows.map((r) => ({ ...r, deleted: false })),
    version,
  });
  const entries = editor.value;

  const update = (next: Entry[]) => editor.set([], next);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= entries.length) return;
    const copy = [...entries];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    update(copy);
  };
  const patch = (index: number, change: Partial<Entry>) => update(entries.map((e, i) => (i === index ? { ...e, ...change } : e)));

  const deleting = entries.filter((e) => e.deleted);

  function save() {
    if (deleting.length > 0) {
      const names = deleting.map((e) => `“${e.title}”`).join(", ");
      const ok = window.confirm(
        `Delete ${names}? Its case study page (/work/…) will stop existing after the redeploy. You can still recover it from git history.`,
      );
      if (!ok) return;
    }
    const payload = entries.filter((e) => !e.deleted).map((e) => ({ slug: e.slug, featured: e.featured }));
    void editor.save(
      (_value, v) => saveProjectListAction(payload, v),
      (saved) => saved.filter((e) => !e.deleted),
    );
  }

  return (
    <>
      {editor.restorable && (
        <p className="mb-6 text-sm text-[var(--muted)]">
          You have unsaved list changes from earlier.{" "}
          <button type="button" onClick={editor.restore} className="underline underline-offset-2">
            Restore
          </button>{" "}
          ·{" "}
          <button type="button" onClick={editor.discardDraft} className="underline underline-offset-2">
            Discard
          </button>
        </p>
      )}

      <ol className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {entries.map((entry, i) => (
          <li key={entry.slug} className={`flex flex-wrap items-center gap-x-4 gap-y-2 py-3 ${entry.deleted ? "opacity-50" : ""}`}>
            <span className="meta-mono w-6 text-right">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-[12rem] flex-1">
              <p className={`font-medium text-[var(--ink)] ${entry.deleted ? "line-through" : ""}`}>
                <Link href={`/admin/projects/${entry.slug}`} className="hover:text-[var(--accent)]">
                  {entry.title}
                </Link>
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--muted)]">
                {entry.category} · {entry.year} · {entry.status}
                {entry.openItems > 0 && (
                  <>
                    {" · "}
                    <Link href={`/admin/health#${entry.slug}`} className="text-[var(--accent)] hover:underline">
                      {entry.openItems} open {entry.openItems === 1 ? "item" : "items"}
                    </Link>
                  </>
                )}
              </p>
            </div>
            {/* When the row wraps on narrow screens, line the controls up under the title. */}
            <div className="ml-10 flex items-center sm:ml-0">
              <button
                type="button"
                className={`${iconButton} ${entry.featured ? "!text-[var(--accent-2)]" : ""}`}
                onClick={() => patch(i, { featured: !entry.featured })}
                aria-pressed={entry.featured}
                aria-label={`Featured: ${entry.title}`}
                title={entry.featured ? "Featured — click to unfeature" : "Not featured — click to feature"}
                disabled={entry.deleted}
              >
                <Star size={15} fill={entry.featured ? "currentColor" : "none"} aria-hidden="true" />
              </button>
              <button type="button" className={iconButton} onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${entry.title} up`}>
                <ArrowUp size={15} aria-hidden="true" />
              </button>
              <button type="button" className={iconButton} onClick={() => move(i, i + 1)} disabled={i === entries.length - 1} aria-label={`Move ${entry.title} down`}>
                <ArrowDown size={15} aria-hidden="true" />
              </button>
              <Link href={`/admin/projects/${entry.slug}`} className={iconButton} aria-label={`Edit ${entry.title}`}>
                <Pencil size={14} aria-hidden="true" />
              </Link>
              {entry.deleted ? (
                <button type="button" className={iconButton} onClick={() => patch(i, { deleted: false })} aria-label={`Undo delete ${entry.title}`}>
                  <Undo2 size={15} aria-hidden="true" />
                </button>
              ) : (
                <button type="button" className={`${iconButton} hover:!text-[var(--danger)]`} onClick={() => patch(i, { deleted: true })} aria-label={`Delete ${entry.title}`}>
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>

      {deleting.length > 0 && (
        <p className="mt-4 text-sm text-[var(--danger)]">
          {deleting.length} marked for deletion. Nothing is removed until you save.
        </p>
      )}

      <SaveBar editor={editor} mode={mode} onSave={save} />
    </>
  );
}
