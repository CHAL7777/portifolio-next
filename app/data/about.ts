import "server-only";

import aboutJson from "@/content/about.json";
import { parseSection } from "@/lib/content/parse";

export type { Certificate, Education, TimelineEntry } from "@/lib/content/schema";

const about = parseSection("about", aboutJson);

/** Server-only: timeline entries carry `adminNotes`. */
export const timeline = about.timeline;
export const education = about.education;
export const certificates = about.certificates;
