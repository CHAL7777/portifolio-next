/** Shown in the content area while an admin page loads; the sidebar stays put. */
export default function AdminLoading() {
  return (
    <div className="flex items-center gap-3 py-16" role="status" aria-live="polite">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" aria-hidden="true" />
      <span className="meta-mono">Loading</span>
    </div>
  );
}
