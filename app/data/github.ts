/* ─────────────────────────────────────────────────────────
   GitHub — which repositories the homepage "Open source"
   section is allowed to show, and how to describe them.

   Edit this file when you rename a repo on GitHub (e.g. fixing
   "eccomerce-dashboard" or "studen-saas"): update the name in
   `featuredRepoNames`, the key in `descriptionOverrides`, and the
   matching `fallbackRepos` entry.
   ───────────────────────────────────────────────────────── */

export type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  url: string;
  stars: number;
  updatedAt?: string;
};

export const githubUsername = "CHAL7777";

/** Max cards shown on the homepage. */
export const maxRepos = 6;

/**
 * Curated allowlist, in display order. Without a GITHUB_TOKEN this is what the
 * section shows (live stars/dates fetched from the REST API). Matching is
 * case-insensitive.
 */
export const featuredRepoNames = [
  "chala-product-store",
  "food-delivery",
  "eccomerce-dashboard",
  "hucms",
  "Student-Management-System",
  "fastAPI-class",
];

/**
 * Never shown, even if pinned on GitHub: profile README repos, study
 * notebooks, and anything else that isn't a project.
 */
export const excludedRepoNames = [githubUsername, "AI-Engineering-Journey"];

/**
 * Local descriptions. These win over the GitHub description, so a repo with
 * an empty or weak description on GitHub still reads well here. Any repo that
 * ends up with no description at all is dropped from the section.
 */
export const descriptionOverrides: Record<string, string> = {
  "chala-product-store":
    "SoleFlow footwear storefront — route-driven catalog filtering, product routes, persistent cart and wishlist.",
  "food-delivery": "Responsive ordering UI with menu, cart, and checkout modules.",
  "eccomerce-dashboard": "Information-dense operations dashboard: KPIs, inventory, revenue charts.",
  hucms: "Haramaya University Cafeteria Management System (HUCMS).",
  "Student-Management-System": "Student records management with a relational schema.",
  "fastAPI-class": "FastAPI endpoints, validation, and async patterns.",
};

/** Verified static list, used when the GitHub API is rate-limited or down. */
export const fallbackRepos: Repo[] = [
  {
    name: "chala-product-store",
    description: descriptionOverrides["chala-product-store"],
    language: "JavaScript",
    url: `https://github.com/${githubUsername}/chala-product-store`,
    stars: 1,
  },
  {
    name: "food-delivery",
    description: descriptionOverrides["food-delivery"],
    language: "TypeScript",
    url: `https://github.com/${githubUsername}/food-delivery`,
    stars: 0,
  },
  {
    name: "eccomerce-dashboard",
    description: descriptionOverrides["eccomerce-dashboard"],
    language: "TypeScript",
    url: `https://github.com/${githubUsername}/eccomerce-dashboard`,
    stars: 0,
  },
  {
    name: "hucms",
    description: descriptionOverrides.hucms,
    language: "PHP",
    url: `https://github.com/${githubUsername}/hucms`,
    stars: 1,
  },
  {
    name: "Student-Management-System",
    description: descriptionOverrides["Student-Management-System"],
    language: "TypeScript",
    url: `https://github.com/${githubUsername}/Student-Management-System`,
    stars: 1,
  },
  {
    name: "fastAPI-class",
    description: descriptionOverrides["fastAPI-class"],
    language: "Python",
    url: `https://github.com/${githubUsername}/fastAPI-class`,
    stars: 0,
  },
];
