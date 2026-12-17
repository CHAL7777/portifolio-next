import { logoutAction } from "@/app/admin/actions";
import { profile } from "@/app/data/profile";
import AdminNav from "@/components/admin/admin-nav";
import ThemeToggle from "@/components/theme-toggle";
import { requireAdmin } from "@/lib/admin/auth";
import { contentMode, githubConfig, messagesMode } from "@/lib/admin/config";
import { ArrowUpRight, LogOut } from "lucide-react";
import Link from "next/link";

function SignOut() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        aria-label="Sign out"
        title="Sign out"
        className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
      >
        <LogOut size={15} aria-hidden="true" />
      </button>
    </form>
  );
}

function StorageStatus() {
  const mode = contentMode();
  const gh = githubConfig();
  const content =
    mode === "github" ? `GitHub · ${gh!.owner}/${gh!.repo}@${gh!.branch}` : mode === "local" ? "Local files" : "Read-only";
  const messages = { postgres: "Postgres", local: "Local file", none: "Not stored" }[messagesMode()];
  return (
    <dl className="space-y-2 text-xs">
      <div>
        <dt className="meta-mono">Content</dt>
        <dd className={`mt-0.5 break-all ${mode === "readonly" ? "text-[var(--accent-2)]" : "text-[var(--ink-soft)]"}`}>{content}</dd>
      </div>
      <div>
        <dt className="meta-mono">Messages</dt>
        <dd className={`mt-0.5 ${messagesMode() === "none" ? "text-[var(--accent-2)]" : "text-[var(--ink-soft)]"}`}>{messages}</dd>
      </div>
    </dl>
  );
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // Pages check again: layouts don't re-run on client-side navigation.
  await requireAdmin();

  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b border-[var(--line)] bg-[var(--background)] lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col gap-5 px-4 py-4 lg:px-3 lg:py-6">
          <div className="flex items-center justify-between gap-3 lg:px-3">
            <Link href="/admin" className="display-title text-lg">
              {profile.shortName}
              <span className="text-[var(--accent)]">.</span>
              <span className="meta-mono ml-2 align-middle">Admin</span>
            </Link>
            <div className="flex items-center gap-2 lg:hidden">
              <ThemeToggle />
              <SignOut />
            </div>
          </div>
          <AdminNav />
          <div className="mt-auto hidden space-y-5 px-3 lg:block">
            <StorageStatus />
            <a href="/" target="_blank" rel="noopener noreferrer" className="rule-link">
              View site <ArrowUpRight size={12} aria-hidden="true" />
            </a>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <SignOut />
            </div>
          </div>
        </div>
      </aside>
      <main id="main" className="min-w-0 px-5 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
