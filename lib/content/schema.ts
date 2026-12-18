/* ─────────────────────────────────────────────────────────
   Content schema — the single definition of what the JSON
   files in /content may contain.

   Used in three places:
   - app/data/* parse the JSON at build time, so a bad edit
     fails the build and the previous deployment stays live;
   - the admin's server actions validate every save;
   - the admin editors import the inferred types.
   ───────────────────────────────────────────────────────── */

import { skillIconNames } from "@/lib/content/icon-names";
import { z } from "zod";

/* ─── Primitives ─────────────────────────────────────── */

const blankTo = <T>(empty: T) => (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? empty : value;

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** A path served by this site ("/docs/x.png"). Never protocol-relative ("//host"). */
function isSitePath(value: string) {
  return /^\/(?!\/)\S*$/.test(value);
}

const text = (max: number) =>
  z.string().trim().min(1, "Required").max(max, `Keep it under ${max} characters`);

const list = (max: number, item: z.ZodType<string>) =>
  z.array(item).min(1, "Add at least one").max(max, `At most ${max} items`);

export const httpUrl = z.string().trim().refine(isHttpUrl, "Use a full http(s):// URL");

export const sitePath = z
  .string()
  .trim()
  .refine(isSitePath, 'Use a path on this site, starting with "/"');

/** A link that is either internal ("/work/x", "/#work") or an external http(s) URL. */
export const href = z
  .string()
  .trim()
  .refine((v) => isSitePath(v) || isHttpUrl(v), 'Use a site path ("/work/…") or a full http(s):// URL');

/**
 * Notes for the admin only. Never rendered on the site — but they live in the
 * repo, so they are public there. Editors drop the key when the list is empty.
 */
const adminNotes = z.array(text(1000)).max(20).optional();

/* ─── Profile ────────────────────────────────────────── */

export const profileSchema = z.object({
  name: text(80),
  shortName: text(40),
  role: text(120),
  tagline: text(400),
  email: z.string().trim().pipe(z.email("Enter a valid email address")),
  location: text(80),
  timezone: text(40),
  resumeUrl: sitePath,
  avatar: sitePath,
  githubUsername: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/, "A GitHub username: letters, numbers and dashes"),
  availability: text(200),
  links: z.object({
    github: httpUrl,
    linkedin: httpUrl,
    telegram: httpUrl,
  }),
  /** The ribbon above the navbar on public pages. */
  announcement: z
    .object({
      enabled: z.boolean(),
      label: text(16),
      text: text(140),
      href,
    })
    .optional(),
});

/* ─── Skills ─────────────────────────────────────────── */

export { skillIconNames, type SkillIconName } from "@/lib/content/icon-names";

export const skillSchema = z.object({
  name: text(40),
  icon: z.preprocess(blankTo(undefined), z.enum(skillIconNames).optional()),
});

export const skillGroupSchema = z.object({
  title: text(40),
  note: text(300),
  skills: z.array(skillSchema).min(1, "Add at least one skill").max(20),
});

export const skillsFileSchema = z.object({
  groups: z.array(skillGroupSchema).min(1, "Add at least one group").max(8),
});

/* ─── Projects ───────────────────────────────────────── */

export const projectMetricSchema = z.object({
  label: text(60),
  /** null = not measured yet: shown as a TODO in dev, hidden in production. */
  value: z.preprocess(blankTo(null), z.string().trim().max(40).nullable()),
  note: z.preprocess(blankTo(undefined), z.string().trim().max(120).optional()),
});

export const projectSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const projectSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(projectSlugPattern, "Lowercase letters, numbers and single dashes, e.g. my-project")
    .refine((slug) => slug !== "new", '"new" is reserved'),
  title: text(100),
  category: text(40),
  year: z.string().trim().regex(/^\d{4}$/, "A four-digit year"),
  role: text(80),
  status: text(40),
  /** Editors drop the key instead of writing `false`. */
  featured: z.boolean().optional(),
  image: sitePath,
  imageAlt: text(300),
  accent: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "A hex color like #2dd4bf"),
  summary: text(400),
  problem: text(1000),
  goals: list(10, text(300)),
  solution: text(1500),
  features: list(12, text(200)),
  architecture: text(1500),
  decisions: list(10, text(500)),
  challenge: z.object({ bottleneck: text(1500), fix: text(1500) }),
  /** null = not written yet: shown as a TODO in dev, omitted in production. */
  whatBroke: z.preprocess(blankTo(null), z.string().trim().max(2000).nullable()),
  doDifferently: text(1500),
  lessons: text(800),
  result: text(800),
  metrics: z.array(projectMetricSchema).max(8, "At most 8 metrics"),
  technologies: z.array(text(40)).min(1, "Add at least one").max(20),
  /** Optional: a project that isn't deployed yet shows no live link. */
  liveUrl: z.preprocess(blankTo(undefined), httpUrl.optional()),
  sourceUrl: z.preprocess(blankTo(undefined), httpUrl.optional()),
  repoVisibility: z.literal("private").optional(),
  adminNotes,
});

export const projectsFileSchema = z
  .object({ projects: z.array(projectSchema) })
  .superRefine(({ projects }, ctx) => {
    const seen = new Set<string>();
    projects.forEach((project, i) => {
      if (seen.has(project.slug)) {
        ctx.addIssue({ code: "custom", path: ["projects", i, "slug"], message: `Slug "${project.slug}" is used twice` });
      }
      seen.add(project.slug);
    });
  });

/* ─── Engineering ────────────────────────────────────── */

export const evidenceRefSchema = z.object({
  label: text(80),
  href: z.preprocess(blankTo(undefined), href.optional()),
});

export const engineeringAreaSchema = z.object({
  title: text(80),
  text: text(600),
  evidence: z.array(evidenceRefSchema).max(8),
});

export const engineeringFileSchema = z.object({
  areas: z.array(engineeringAreaSchema).min(1).max(16),
});

/* ─── About ──────────────────────────────────────────── */

export const timelineEntrySchema = z.object({
  period: text(40),
  title: text(80),
  organization: text(120),
  text: text(600),
  adminNotes,
});

export const educationSchema = z.object({
  degree: text(120),
  institution: text(120),
  period: text(60),
  coursework: z.array(text(80)).max(20),
});

export const certificateSchema = z.object({
  title: text(120),
  issuer: text(80),
  year: z.string().trim().regex(/^\d{4}$/, "A four-digit year"),
  image: sitePath,
});

export const aboutFileSchema = z.object({
  timeline: z.array(timelineEntrySchema).max(20),
  education: educationSchema,
  certificates: z.array(certificateSchema).max(30),
});

/* ─── Files ──────────────────────────────────────────── */

/** One entry per JSON file in /content. */
export const sectionSchemas = {
  profile: profileSchema,
  skills: skillsFileSchema,
  projects: projectsFileSchema,
  engineering: engineeringFileSchema,
  about: aboutFileSchema,
} as const;

export type SectionName = keyof typeof sectionSchemas;
export const sectionNames = Object.keys(sectionSchemas) as SectionName[];
export type SectionContent<S extends SectionName> = z.output<(typeof sectionSchemas)[S]>;

export type ProfileContent = z.output<typeof profileSchema>;
export type SkillContent = z.output<typeof skillSchema>;
export type SkillGroupContent = z.output<typeof skillGroupSchema>;
export type Project = z.output<typeof projectSchema>;
export type ProjectMetric = z.output<typeof projectMetricSchema>;
export type EvidenceRef = z.output<typeof evidenceRefSchema>;
export type EngineeringArea = z.output<typeof engineeringAreaSchema>;
export type TimelineEntry = z.output<typeof timelineEntrySchema>;
export type Education = z.output<typeof educationSchema>;
export type Certificate = z.output<typeof certificateSchema>;
export type AboutContent = z.output<typeof aboutFileSchema>;
