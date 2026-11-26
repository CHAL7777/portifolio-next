import {
  descriptionOverrides,
  excludedRepoNames,
  fallbackRepos,
  featuredRepoNames,
  githubUsername,
  maxRepos,
  type Repo,
} from "@/app/data/github";
import { profile } from "@/app/data/portfolio";
import Reveal from "@/components/reveal";
import SectionHeading from "@/components/section-heading";
import { ArrowUpRight, Star } from "lucide-react";
import { SiGithub } from "react-icons/si";

type RestRepo = {
  name: string;
  description: string | null;
  language: string | null;
  html_url: string;
  stargazers_count: number;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
};

type PinnedNode = {
  name: string;
  description: string | null;
  url: string;
  stargazerCount: number;
  pushedAt: string;
  primaryLanguage: { name: string } | null;
};

type Source = "pinned" | "curated" | "fallback";

const REVALIDATE = 60 * 60 * 24;
const lower = (s: string) => s.toLowerCase();
const excluded = new Set(excludedRepoNames.map(lower));
const overrides = new Map(Object.entries(descriptionOverrides).map(([k, v]) => [lower(k), v]));

/** Apply local descriptions, drop excluded or description-less repos, cap the count. */
function curate(repos: Repo[]): Repo[] {
  return repos
    .filter((r) => !excluded.has(lower(r.name)))
    .map((r) => ({ ...r, description: overrides.get(lower(r.name)) ?? r.description?.trim() ?? null }))
    .filter((r) => Boolean(r.description))
    .slice(0, maxRepos);
}

/** Pinned repos via GraphQL — only possible with a token (GITHUB_TOKEN, read-only public scope is enough). */
async function getPinned(token: string): Promise<Repo[]> {
  const query = `query($login: String!) {
    user(login: $login) {
      pinnedItems(first: 6, types: REPOSITORY) {
        nodes { ... on Repository { name description url stargazerCount pushedAt primaryLanguage { name } } }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: githubUsername } }),
    next: { revalidate: REVALIDATE },
  });
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}`);
  const json = (await res.json()) as { data?: { user?: { pinnedItems?: { nodes?: PinnedNode[] } } } };
  return (json.data?.user?.pinnedItems?.nodes ?? []).map((r) => ({
    name: r.name,
    description: r.description,
    language: r.primaryLanguage?.name ?? null,
    url: r.url,
    stars: r.stargazerCount,
    updatedAt: r.pushedAt,
  }));
}

/** Allowlisted repos via REST, in allowlist order, with live stars and push dates. */
async function getCurated(token?: string): Promise<Repo[]> {
  const res = await fetch(`https://api.github.com/users/${githubUsername}/repos?per_page=100&type=owner`, {
    headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    next: { revalidate: REVALIDATE },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  const byName = new Map(((await res.json()) as RestRepo[]).filter((r) => !r.fork && !r.archived).map((r) => [lower(r.name), r]));
  return featuredRepoNames.flatMap((name) => {
    const r = byName.get(lower(name));
    return r
      ? [{ name: r.name, description: r.description, language: r.language, url: r.html_url, stars: r.stargazers_count, updatedAt: r.pushed_at }]
      : [];
  });
}

/**
 * Pinned repos when a token is configured, otherwise the curated allowlist.
 * If GitHub is rate-limited or down, a verified static list is used, so the
 * section never shows fabricated numbers or unvetted repos.
 */
async function getRepos(): Promise<{ repos: Repo[]; source: Source }> {
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    try {
      const repos = curate(await getPinned(token));
      if (repos.length) return { repos, source: "pinned" };
    } catch {
      /* fall through to the allowlist */
    }
  }
  try {
    const repos = curate(await getCurated(token));
    if (repos.length) return { repos, source: "curated" };
  } catch {
    /* fall through to the static list */
  }
  return { repos: curate(fallbackRepos), source: "fallback" };
}

const ledes: Record<Source, string> = {
  pinned: "Repositories I've pinned on GitHub, refreshed daily.",
  curated: "Selected public repositories, with stars and activity fetched from GitHub daily.",
  fallback: "A selection of public repositories.",
};

function formatDate(iso?: string) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export default async function GitHubSection() {
  const { repos, source } = await getRepos();

  return (
    <section id="github" className="section-band scroll-mt-16" aria-labelledby="github-title">
      <div className="site-shell">
        <SectionHeading
          index="05"
          kicker="Open source"
          id="github-title"
          title="The code is public. Go read it."
          lede={ledes[source]}
          action={
            <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="button-base button-secondary">
              <SiGithub size={15} aria-hidden="true" />
              github.com/{profile.githubUsername}
            </a>
          }
        />

        <ul className="mt-12 grid gap-px border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
          {repos.map((repo, i) => (
            <Reveal as="li" key={repo.url} delay={Math.min(i * 0.04, 0.2)} className="bg-[var(--background)]">
              <a href={repo.url} target="_blank" rel="noopener noreferrer" className="group flex h-full flex-col p-5 transition-colors hover:bg-[var(--surface)] sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-mono text-sm font-medium text-[var(--ink)] group-hover:text-[var(--accent)]">{repo.name}</h3>
                  <ArrowUpRight size={15} className="shrink-0 text-[var(--muted)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
                <p className="body-copy mt-3 flex-1 text-sm">{repo.description}</p>
                <div className="meta-mono mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--line)] pt-3">
                  {repo.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--blueprint)]" aria-hidden="true" />
                      {repo.language}
                    </span>
                  )}
                  {repo.stars > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Star size={11} aria-hidden="true" /> {repo.stars}
                    </span>
                  )}
                  {repo.updatedAt && <span className="ml-auto">{formatDate(repo.updatedAt)}</span>}
                </div>
              </a>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
