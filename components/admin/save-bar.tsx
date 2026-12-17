"use client";

import type { ContentMode } from "@/lib/admin/config";
import { ArrowUpRight, Check, History, Loader2, RotateCcw } from "lucide-react";
import { useEffect } from "react";
import type { EditorStatus } from "./use-editor";

type EditorLike = {
  dirty: boolean;
  status: EditorStatus;
  reset: () => void;
};

const idleText: Record<ContentMode, string> = {
  github: "Saving commits to GitHub; the site redeploys in about a minute.",
  local: "Local mode: saving writes to content/ on this machine. Commit it yourself.",
  readonly: "Read-only: this deployment has no ADMIN_GITHUB_TOKEN, so it can't save.",
};

/** Sticky footer with the form's save state. Ctrl/⌘+S saves too. */
export function SaveBar({ editor, mode, onSave }: { editor: EditorLike; mode: ContentMode; onSave: () => void }) {
  const { dirty, status } = editor;
  const saving = status.state === "saving";
  const canSave = dirty && !saving && mode !== "readonly";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (canSave) onSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canSave, onSave]);

  let message: React.ReactNode;
  if (status.state === "saving") {
    message = mode === "github" ? "Committing to GitHub…" : "Saving…";
  } else if (status.state === "error") {
    message = (
      <span className="text-[var(--danger)]">
        {status.message}{" "}
        {status.conflict && (
          <button type="button" onClick={() => window.location.reload()} className="underline underline-offset-2">
            Reload
          </button>
        )}
      </span>
    );
  } else if (status.state === "saved" && !dirty) {
    message = (
      <span className="inline-flex flex-wrap items-center gap-x-2 text-[var(--ink)]">
        <Check size={14} className="text-[var(--accent)]" aria-hidden="true" />
        {status.mode === "github" ? "Committed. Live after the redeploy (about a minute)." : "Saved."}
        {status.commitUrl && (
          <a href={status.commitUrl} target="_blank" rel="noopener noreferrer" className="rule-link">
            View commit <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        )}
      </span>
    );
  } else if (dirty) {
    message = <span className="text-[var(--ink)]">Unsaved changes</span>;
  } else {
    message = idleText[mode];
  }

  return (
    <div className="sticky bottom-0 z-20 -mx-5 mt-8 border-t border-[var(--line)] bg-[var(--nav-bg)] px-5 py-3 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm text-[var(--muted)]" role="status" aria-live="polite">
          {message}
        </p>
        <div className="flex gap-2">
          {dirty && !saving && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Discard your unsaved changes?")) editor.reset();
              }}
              className="button-base button-ghost"
            >
              <RotateCcw size={13} aria-hidden="true" /> Discard
            </button>
          )}
          <button type="button" onClick={onSave} disabled={!canSave} className="button-base button-primary disabled:cursor-not-allowed disabled:opacity-40">
            {saving && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
            {mode === "github" ? "Save & publish" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Offers back the edits a previous visit didn't save. */
export function DraftBanner({
  draft,
  onRestore,
  onDiscard,
}: {
  draft: { savedAt: string; stale: boolean } | null;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  if (!draft) return null;
  const when = new Date(draft.savedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  return (
    <div role="region" aria-label="Unsaved draft" className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[var(--accent)] bg-[var(--tag-bg)] px-4 py-3">
      <p className="flex items-start gap-2 text-sm text-[var(--ink)]">
        <History size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
        <span>
          You have unsaved edits from {when}.
          {draft.stale && " The file has changed since, so restoring may undo those newer changes."}
        </span>
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={onDiscard} className="button-base button-ghost">
          Discard
        </button>
        <button type="button" onClick={onRestore} className="button-base button-secondary">
          Restore
        </button>
      </div>
    </div>
  );
}
