import "server-only";

import aboutJson from "@/content/about.json";
import engineeringJson from "@/content/engineering.json";
import profileJson from "@/content/profile.json";
import projectsJson from "@/content/projects.json";
import skillsJson from "@/content/skills.json";
import { contentMode, githubConfig, type ContentMode } from "@/lib/admin/config";
import { ConflictError, StoreError } from "@/lib/admin/errors";
import { getFile, putFile } from "@/lib/admin/github";
import { parseSection } from "@/lib/content/parse";
import type { SectionContent, SectionName } from "@/lib/content/schema";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/* ─────────────────────────────────────────────────────────
   Reads and writes the /content JSON files for the admin.

   Every load returns a `version` (the git blob sha of the file).
   Saves send it back, and are refused if the file has moved on
   since — so two tabs can't silently overwrite each other.
   ───────────────────────────────────────────────────────── */

const bundled: Record<SectionName, unknown> = {
  profile: profileJson,
  skills: skillsJson,
  projects: projectsJson,
  engineering: engineeringJson,
  about: aboutJson,
};

export type Loaded<S extends SectionName> = { data: SectionContent<S>; version: string; mode: ContentMode };

export type SaveReceipt = { version: string; mode: ContentMode; commitUrl?: string };

const repoPath = (name: SectionName) => `content/${name}.json`;
const localPath = (name: SectionName) => path.join(process.cwd(), "content", `${name}.json`);

/** Same id git (and GitHub) gives the file, so local and GitHub versions mean the same thing. */
function blobSha(bytes: Buffer) {
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
}

function parseJson(name: SectionName, bytes: Buffer) {
  try {
    return JSON.parse(bytes.toString("utf8")) as unknown;
  } catch {
    throw new StoreError(`content/${name}.json is not valid JSON. Fix it in the repo, then reload.`);
  }
}

export function serialize(data: unknown) {
  return Buffer.from(`${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export async function loadSection<S extends SectionName>(name: S): Promise<Loaded<S>> {
  const mode = contentMode();

  if (mode === "github") {
    const file = await getFile(githubConfig()!, repoPath(name));
    if (!file) throw new StoreError(`content/${name}.json doesn't exist on GitHub yet. Push this branch first.`);
    return { data: parseSection(name, parseJson(name, file.bytes)), version: file.sha, mode };
  }

  if (mode === "local") {
    const bytes = await readFile(localPath(name));
    return { data: parseSection(name, parseJson(name, bytes)), version: blobSha(bytes), mode };
  }

  // Read-only production: show what this deployment was built from.
  const bytes = serialize(bundled[name]);
  return { data: parseSection(name, bundled[name]), version: blobSha(bytes), mode };
}

/** Write already-validated content. Throws ConflictError when `expectedVersion` is stale. */
export async function saveSection<S extends SectionName>(
  name: S,
  data: SectionContent<S>,
  expectedVersion: string,
  summary: string,
): Promise<SaveReceipt> {
  const mode = contentMode();
  const bytes = serialize(data);

  if (mode === "github") {
    const result = await putFile(githubConfig()!, repoPath(name), bytes, `content(admin): ${summary}`, expectedVersion);
    return { version: result.sha, mode, commitUrl: result.commit.url };
  }

  if (mode === "local") {
    const current = await readFile(localPath(name));
    if (blobSha(current) !== expectedVersion) throw new ConflictError();
    await writeFile(localPath(name), bytes);
    return { version: blobSha(bytes), mode };
  }

  throw new StoreError("Saving is off: set ADMIN_GITHUB_TOKEN so the admin can commit to the repo.");
}

/** For pages: a load failure becomes a message to show, not a crashed render. */
export async function tryLoadSection<S extends SectionName>(
  name: S,
): Promise<({ ok: true } & Loaded<S>) | { ok: false; error: string }> {
  try {
    return { ok: true, ...(await loadSection(name)) };
  } catch (error) {
    console.error(`Admin: loading content/${name}.json failed`, error);
    return { ok: false, error: error instanceof Error ? error.message : `Couldn't load content/${name}.json.` };
  }
}
