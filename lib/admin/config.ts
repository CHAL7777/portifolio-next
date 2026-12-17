import "server-only";

/* ─────────────────────────────────────────────────────────
   Admin configuration — everything comes from environment
   variables (see .env.example). Nothing here has a default
   that would make the admin usable without a password.
   ───────────────────────────────────────────────────────── */

export const isProduction = process.env.NODE_ENV === "production";

export type GitHubConfig = { token: string; owner: string; repo: string; branch: string };

/**
 * Where content edits go:
 * - "github":   committed to the repo; the host redeploys (production, or dev with a token)
 * - "local":    written to /content on disk (dev only — commit them yourself)
 * - "readonly": production without a GitHub token — the admin can look but not save
 */
export type ContentMode = "github" | "local" | "readonly";

export function githubConfig(): GitHubConfig | null {
  const token = process.env.ADMIN_GITHUB_TOKEN;
  // Vercel exposes the linked repo as system env vars, so ADMIN_GITHUB_REPO is optional there.
  const fullName =
    process.env.ADMIN_GITHUB_REPO ||
    (process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
      ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
      : "");
  const [owner, repo] = fullName.split("/");
  if (!token || !owner || !repo) return null;
  return { token, owner, repo, branch: process.env.ADMIN_GITHUB_BRANCH || "main" };
}

export function contentMode(): ContentMode {
  if (githubConfig()) return "github";
  return isProduction ? "readonly" : "local";
}

/**
 * Where contact messages are stored:
 * - "postgres": DATABASE_URL (Supabase, Neon, Vercel Postgres…)
 * - "local":    .data/messages.json (dev only)
 * - "none":     production without a database — messages are only logged / forwarded
 */
export type MessagesMode = "postgres" | "local" | "none";

export function messagesMode(): MessagesMode {
  if (process.env.DATABASE_URL) return "postgres";
  return isProduction ? "none" : "local";
}
