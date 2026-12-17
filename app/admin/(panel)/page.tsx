import { PageHeader, Notice } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/admin/auth";
import { contentMode, githubConfig, messagesMode } from "@/lib/admin/config";
import { tryLoadSection } from "@/lib/admin/content-store";
import { formatDateTime } from "@/lib/admin/format";
import { recentCommits } from "@/lib/admin/github";
import { healthReport } from "@/lib/admin/health";
import { messageStore } from "@/lib/admin/messages";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Dashboard" };

function Stat({ label, value, detail, href }: { label: string; value: string | number; detail?: string; href: string }) {
  return (
    <Link href={href} className="drafted group block bg-[var(--surface-solid)] p-5">
      <p className="meta-mono">{label}</p>
      <p className="display-title mt-3 text-4xl tabular-nums">{value}</p>
      <p className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
        {detail ?? " "}
        <ArrowRight size={13} className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" aria-hidden="true" />
      </p>
    </Link>
  );
}

export default async function DashboardPage() {
  await requireAdmin();

  const store = messageStore();
  const gh = githubConfig();
  const [projects, engineering, about, counts, commits] = await Promise.all([
    tryLoadSection("projects"),
    tryLoadSection("engineering"),
    tryLoadSection("about"),
    store ? store.counts().catch((error) => (console.error("Admin: message counts failed", error), null)) : null,
    gh ? recentCommits(gh, "content", 6).catch(() => null) : null,
  ]);

  const loadError = [projects, engineering, about].find((r) => !r.ok);
  const health =
    projects.ok && engineering.ok && about.ok
      ? healthReport({ projects: projects.data.projects, engineering: engineering.data.areas, about: about.data })
      : null;
  const projectList = projects.ok ? projects.data.projects : [];
  const mode = contentMode();

  return (
    <div className="pb-16">
      <PageHeader kicker="Admin" title="Dashboard" description="What needs your attention, and where your edits go." />

      {loadError && !loadError.ok && (
        <Notice tone="error" title="Couldn't load content">
          {loadError.error}
        </Notice>
      )}
      {mode === "readonly" && (
        <Notice tone="warning" title="Read-only: edits can't be saved on this deployment">
          Add <code>ADMIN_GITHUB_TOKEN</code> (a fine-grained token with Contents: read &amp; write on this repo) to the
          environment variables and redeploy.
        </Notice>
      )}
      {messagesMode() === "none" && (
        <Notice tone="warning" title="Contact messages aren't being saved">
          Set <code>DATABASE_URL</code> to a Postgres database (Supabase, Neon…) and new messages will land in the inbox.
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Unread"
          value={counts ? counts.unread : "—"}
          detail={counts ? `${counts.inbox} in inbox` : store ? "Database unreachable" : "Inbox not set up"}
          href="/admin/messages?view=unread"
        />
        <Stat
          label="Open items"
          value={health ? health.open : "—"}
          detail={health ? `${health.counts.todo} to do · ${health.counts.warning} to check` : undefined}
          href="/admin/health"
        />
        <Stat
          label="Projects"
          value={projectList.length}
          detail={`${projectList.filter((p) => p.featured).length} featured`}
          href="/admin/projects"
        />
        <Stat label="Notes" value={health ? health.counts.note : "—"} detail="Reminders you left yourself" href="/admin/health#notes" />
      </div>

      <section className="mt-12" aria-labelledby="recent-title">
        <h2 id="recent-title" className="section-index">
          <span className="meta-mono">Recent content changes</span>
        </h2>
        {mode !== "github" ? (
          <p className="mt-4 text-sm text-[var(--muted)]">
            {mode === "local"
              ? "Local mode: edits are written to content/ on this machine. Check `git status` to see them."
              : "History appears here once the admin can commit to GitHub."}
          </p>
        ) : commits === null ? (
          <p className="mt-4 text-sm text-[var(--muted)]">Couldn&apos;t load history from GitHub.</p>
        ) : commits.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">No commits touch content/ yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-[var(--line)]">
            {commits.map((c) => (
              <li key={c.sha}>
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="group flex items-baseline justify-between gap-4 py-3">
                  <span className="min-w-0 truncate text-sm text-[var(--ink-soft)] group-hover:text-[var(--accent)]">{c.message}</span>
                  <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--muted)]">
                    {formatDateTime(c.date)} <ArrowUpRight size={11} aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
