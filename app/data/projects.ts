import "server-only";

import projectsJson from "@/content/projects.json";
import { parseSection } from "@/lib/content/parse";

export type { Project, ProjectMetric } from "@/lib/content/schema";

/**
 * Case studies, in display order. Server-only: each project carries
 * `adminNotes`, which must never reach a client bundle.
 */
export const projects = parseSection("projects", projectsJson).projects;

export const featuredProjects = projects.filter((p) => p.featured);
export const moreProjects = projects.filter((p) => !p.featured);

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}
