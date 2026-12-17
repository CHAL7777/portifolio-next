/* ─────────────────────────────────────────────────────────
   Portfolio content — barrel for server components.

   The content itself lives in /content/*.json and is edited
   from /admin. Client components must import the leaf modules
   instead (app/data/profile, app/data/request-path): the others
   are server-only because they carry admin notes.
   ───────────────────────────────────────────────────────── */

import "server-only";

import profileJson from "@/content/profile.json";
import { parseSection } from "@/lib/content/parse";

// profile.ts only casts its JSON (it ships to the browser). Validate it here,
// on the server, so an invalid profile still fails the build.
parseSection("profile", profileJson);

export { navItems, profile, siteUrl } from "./profile";
export { requestPath } from "./request-path";
export { featuredProjects, getProject, moreProjects, projects, type Project, type ProjectMetric } from "./projects";
export { skillGroups, type Skill, type SkillGroup } from "./skills";
export { engineeringAreas, type EngineeringArea, type EvidenceRef } from "./engineering";
export { certificates, education, timeline, type Certificate, type Education, type TimelineEntry } from "./about";
