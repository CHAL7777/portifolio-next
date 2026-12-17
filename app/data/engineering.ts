import "server-only";

import engineeringJson from "@/content/engineering.json";
import { parseSection } from "@/lib/content/parse";

export type { EngineeringArea, EvidenceRef } from "@/lib/content/schema";

/**
 * What I do beyond the UI, with evidence. An evidence `href` starting with "/"
 * is an internal route; anything else opens in a new tab; no `href` = plain text.
 */
export const engineeringAreas = parseSection("engineering", engineeringJson).areas;
