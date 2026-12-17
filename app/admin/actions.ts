"use server";

import { requireAdmin, signIn, signOut } from "@/lib/admin/auth";
import type { ContentMode } from "@/lib/admin/config";
import { loadSection, saveSection } from "@/lib/admin/content-store";
import { ConflictError, StoreError } from "@/lib/admin/errors";
import { isMessageId, messageStatuses, messageStore, type MessageStatus } from "@/lib/admin/messages";
import { storeUpload, type UploadTarget } from "@/lib/admin/uploads";
import { authConfigProblem } from "@/lib/admin/session";
import { issuePath, validateSection } from "@/lib/content/parse";
import { projectSchema, type SectionName } from "@/lib/content/schema";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/* Every action here is a public HTTP endpoint: each one checks the session
   itself and treats its arguments as untrusted input. */

export type Failure = { ok: false; error: string; fieldErrors?: Record<string, string>; conflict?: boolean };
export type SaveResult = { ok: true; version: string; mode: ContentMode; commitUrl?: string; slug?: string } | Failure;
export type UploadResult = { ok: true; path: string; commitUrl?: string } | Failure;
export type MessageResult = { ok: true } | Failure;

async function guard<T>(work: () => Promise<T>): Promise<T | Failure> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ConflictError) return { ok: false, conflict: true, error: error.message };
    if (error instanceof StoreError) return { ok: false, error: error.message };
    console.error("Admin action failed", error);
    return { ok: false, error: "Something went wrong. Check the server logs." };
  }
}

const invalid = (fieldErrors: Record<string, string>): Failure => ({
  ok: false,
  error: "Some fields need attention.",
  fieldErrors,
});

/* ─── Auth ───────────────────────────────────────────── */

export type LoginState = { error?: string };

/** Only ever redirect back into the admin — never to another site. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return /^\/admin(?:[/?#]|$)/.test(next) && !next.includes("\\") ? next : "/admin";
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const problem = authConfigProblem();
  if (problem) return { error: `${problem} Add it to .env.local (dev) or your host's environment variables.` };

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0) return { error: "Enter the admin password." };

  const result = await signIn(password);
  if (!result.ok) return { error: result.error };
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}

/* ─── Content ────────────────────────────────────────── */

const wholeFileSections = ["profile", "skills", "engineering", "about"] as const satisfies SectionName[];
type WholeFileSection = (typeof wholeFileSections)[number];

/** Save one of the single-form sections (everything except projects, which save per project). */
export async function saveSectionAction(section: WholeFileSection, data: unknown, version: string): Promise<SaveResult> {
  await requireAdmin();
  if (!wholeFileSections.includes(section) || typeof version !== "string") return { ok: false, error: "Bad request." };

  const checked = validateSection(section, data);
  if (!checked.ok) return invalid(checked.fieldErrors);

  return guard(async () => {
    const receipt = await saveSection(section, checked.data, version, `update ${section}`);
    revalidatePath("/admin", "layout");
    return { ok: true as const, ...receipt };
  });
}

/**
 * Create (originalSlug = null) or update one project. The server merges it
 * into the current projects.json, so the browser never sends the whole file.
 */
export async function saveProjectAction(originalSlug: string | null, project: unknown, version: string): Promise<SaveResult> {
  await requireAdmin();
  if ((originalSlug !== null && typeof originalSlug !== "string") || typeof version !== "string") {
    return { ok: false, error: "Bad request." };
  }

  const parsed = projectSchema.safeParse(project);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issuePath(issue)] ??= issue.message;
    return invalid(fieldErrors);
  }
  const next = parsed.data;

  return guard(async () => {
    const current = await loadSection("projects");
    if (current.version !== version) throw new ConflictError();

    const projects = current.data.projects;
    const index = originalSlug === null ? -1 : projects.findIndex((p) => p.slug === originalSlug);
    if (originalSlug !== null && index === -1) {
      return { ok: false as const, error: "This project no longer exists — it may have been deleted in another tab." };
    }
    if (projects.some((p, i) => i !== index && p.slug === next.slug)) {
      return invalid({ slug: "Another project already uses this slug." });
    }

    const updated = index === -1 ? [...projects, next] : projects.map((p, i) => (i === index ? next : p));
    const checked = validateSection("projects", { projects: updated });
    if (!checked.ok) return { ok: false as const, error: Object.values(checked.fieldErrors)[0] ?? "Invalid content." };

    const verb = index === -1 ? "add" : originalSlug !== next.slug ? `rename ${originalSlug} →` : "update";
    const receipt = await saveSection("projects", checked.data, version, `${verb} project ${next.slug}`);
    revalidatePath("/admin", "layout");
    return { ok: true as const, ...receipt, slug: next.slug };
  });
}

/** Reorder, feature/unfeature, and delete projects. Slugs left out of `entries` are deleted. */
export async function saveProjectListAction(entries: unknown, version: string): Promise<SaveResult> {
  await requireAdmin();
  const valid =
    Array.isArray(entries) &&
    typeof version === "string" &&
    entries.every((e) => e && typeof e.slug === "string" && typeof e.featured === "boolean");
  if (!valid) return { ok: false, error: "Bad request." };
  const list = entries as Array<{ slug: string; featured: boolean }>;
  if (new Set(list.map((e) => e.slug)).size !== list.length) return { ok: false, error: "Bad request." };

  return guard(async () => {
    const current = await loadSection("projects");
    if (current.version !== version) throw new ConflictError();

    const bySlug = new Map(current.data.projects.map((p) => [p.slug, p]));
    if (list.some((e) => !bySlug.has(e.slug))) throw new ConflictError();

    const updated = list.map(({ slug, featured }) => {
      const project = { ...bySlug.get(slug)! };
      // Drop the key rather than writing `featured: false`.
      if (featured) project.featured = true;
      else delete project.featured;
      return project;
    });
    const deleted = current.data.projects.filter((p) => !list.some((e) => e.slug === p.slug)).map((p) => p.slug);

    const checked = validateSection("projects", { projects: updated });
    if (!checked.ok) return { ok: false as const, error: Object.values(checked.fieldErrors)[0] ?? "Invalid content." };

    const summary = deleted.length > 0 ? `delete project ${deleted.join(", ")}` : "reorder / feature projects";
    const receipt = await saveSection("projects", checked.data, version, summary);
    revalidatePath("/admin", "layout");
    return { ok: true as const, ...receipt };
  });
}

/* ─── Uploads ────────────────────────────────────────── */

export async function uploadFileAction(formData: FormData): Promise<UploadResult> {
  await requireAdmin();
  const file = formData.get("file");
  const target = formData.get("target");
  if (!(file instanceof File) || (target !== "image" && target !== "resume")) {
    return { ok: false, error: "Choose a file to upload." };
  }
  return guard(async () => ({ ok: true as const, ...(await storeUpload(file, target as UploadTarget)) }));
}

/* ─── Messages ───────────────────────────────────────── */

export async function setMessageStatusAction(id: string, status: MessageStatus): Promise<MessageResult> {
  await requireAdmin();
  const store = messageStore();
  if (!store || !isMessageId(id) || !messageStatuses.includes(status)) return { ok: false, error: "Bad request." };
  return guard(async () => {
    await store.setStatus(id, status);
    revalidatePath("/admin", "layout");
    return { ok: true as const };
  });
}

export async function deleteMessageAction(id: string): Promise<MessageResult> {
  await requireAdmin();
  const store = messageStore();
  if (!store || !isMessageId(id)) return { ok: false, error: "Bad request." };
  return guard(async () => {
    await store.remove(id);
    revalidatePath("/admin", "layout");
    return { ok: true as const };
  });
}
