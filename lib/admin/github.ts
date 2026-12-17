import "server-only";

import type { GitHubConfig } from "@/lib/admin/config";
import { ConflictError, StoreError } from "@/lib/admin/errors";

/* Minimal client for the GitHub REST contents API — just what the admin needs. */

type Commit = { sha: string; url: string };

function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

async function request(config: GitHubConfig, path: string, init?: RequestInit, accept = "application/vnd.github+json") {
  const response = await fetch(`https://api.github.com/repos/${config.owner}/${config.repo}${path}`, {
    ...init,
    headers: {
      Accept: accept,
      Authorization: `Bearer ${config.token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "portfolio-admin",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  return response;
}

async function failure(config: GitHubConfig, response: Response, action: string): Promise<never> {
  const repo = `${config.owner}/${config.repo}@${config.branch}`;
  const body = (await response.json().catch(() => ({}))) as { message?: string };
  if (response.status === 401) throw new StoreError("GitHub rejected ADMIN_GITHUB_TOKEN — it may have expired or been revoked.");
  if (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0") {
    throw new StoreError("GitHub API rate limit reached. Try again in a few minutes.");
  }
  if (response.status === 403) {
    throw new StoreError(`ADMIN_GITHUB_TOKEN can't ${action} ${repo}. It needs "Contents: Read and write" on that repo.`);
  }
  if (response.status === 404) {
    throw new StoreError(`Not found on GitHub: ${repo}. Check ADMIN_GITHUB_REPO / ADMIN_GITHUB_BRANCH and the token's repo access.`);
  }
  throw new StoreError(`GitHub ${response.status} while trying to ${action} ${repo}${body.message ? `: ${body.message}` : ""}.`);
}

/** Read a file at the branch head. Returns null when it doesn't exist. */
export async function getFile(config: GitHubConfig, path: string): Promise<{ bytes: Buffer; sha: string } | null> {
  // The "object" media type works for files of any size (the default one refuses files over 1 MB).
  const response = await request(
    config,
    `/contents/${encodePath(path)}?ref=${encodeURIComponent(config.branch)}`,
    undefined,
    "application/vnd.github.object+json",
  );
  if (response.status === 404) return null;
  if (!response.ok) await failure(config, response, "read");
  const file = (await response.json()) as { type: string; sha: string; content?: string; encoding?: string };
  if (file.type !== "file") throw new StoreError(`${path} on GitHub is not a file.`);
  // Files over 1 MB come back without content; callers that need bytes only read small JSON files.
  const bytes = file.encoding === "base64" && file.content ? Buffer.from(file.content, "base64") : Buffer.alloc(0);
  return { bytes, sha: file.sha };
}

/**
 * Create or update a file in one commit. `sha` is the blob the edit was based
 * on: GitHub refuses the write if the file has changed since (→ ConflictError).
 */
export async function putFile(
  config: GitHubConfig,
  path: string,
  bytes: Buffer,
  message: string,
  sha?: string,
): Promise<{ sha: string; commit: Commit }> {
  const response = await request(config, `/contents/${encodePath(path)}`, {
    method: "PUT",
    body: JSON.stringify({ message, content: bytes.toString("base64"), branch: config.branch, ...(sha ? { sha } : {}) }),
  });
  if (response.status === 409 || (response.status === 422 && !sha)) throw new ConflictError();
  if (!response.ok) await failure(config, response, "write to");
  const result = (await response.json()) as { content: { sha: string }; commit: { sha: string; html_url: string } };
  return { sha: result.content.sha, commit: { sha: result.commit.sha, url: result.commit.html_url } };
}

export type RecentCommit = { sha: string; url: string; message: string; date: string };

export async function recentCommits(config: GitHubConfig, path: string, count = 5): Promise<RecentCommit[]> {
  const query = new URLSearchParams({ sha: config.branch, path, per_page: String(count) });
  const response = await request(config, `/commits?${query}`);
  if (!response.ok) await failure(config, response, "read history of");
  const commits = (await response.json()) as Array<{
    sha: string;
    html_url: string;
    commit: { message: string; author: { date: string } | null };
  }>;
  return commits.map((c) => ({
    sha: c.sha,
    url: c.html_url,
    message: c.commit.message.split("\n")[0],
    date: c.commit.author?.date ?? "",
  }));
}
