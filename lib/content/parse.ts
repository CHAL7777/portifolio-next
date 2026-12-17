import { sectionSchemas, type SectionContent, type SectionName } from "@/lib/content/schema";
import type { z } from "zod";

/** "projects.2.liveUrl" — the dotted path the admin forms use to place errors. */
export function issuePath(issue: z.core.$ZodIssue) {
  return issue.path.map(String).join(".");
}

/** Validate one /content file, or return field errors keyed by dotted path. */
export function validateSection<S extends SectionName>(name: S, data: unknown) {
  const result = sectionSchemas[name].safeParse(data);
  if (result.success) return { ok: true as const, data: result.data as SectionContent<S> };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issuePath(issue);
    fieldErrors[path] ??= issue.message;
  }
  return { ok: false as const, fieldErrors };
}

/**
 * Parse a /content file at build time. Throws a readable error so a bad edit
 * fails the deploy instead of shipping a broken page — Vercel keeps serving the
 * previous deployment in that case.
 */
export function parseSection<S extends SectionName>(name: S, data: unknown): SectionContent<S> {
  const result = validateSection(name, data);
  if (result.ok) return result.data;
  const lines = Object.entries(result.fieldErrors).map(([path, message]) => `  ${path || "(root)"}: ${message}`);
  throw new Error(`content/${name}.json is invalid:\n${lines.join("\n")}`);
}
