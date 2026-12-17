import "server-only";

import { contentMode, githubConfig } from "@/lib/admin/config";
import { StoreError } from "@/lib/admin/errors";
import { getFile, putFile } from "@/lib/admin/github";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/* ─────────────────────────────────────────────────────────
   File uploads from the admin. Files are committed under
   public/ (or written there in local dev), so the site serves
   them like every other asset once deployed.
   ───────────────────────────────────────────────────────── */

/** Vercel rejects request bodies over 4.5 MB, so stay under it. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type UploadTarget = "image" | "resume";

type Sniffed = { ext: string; kind: "image" | "pdf" };

/**
 * Identify a file by its first bytes, not its name or the browser's MIME type.
 * SVG is deliberately not accepted: served from this origin it could run script.
 */
export function sniff(bytes: Uint8Array): Sniffed | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", kind: "image" };
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", kind: "image" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", kind: "image" };
  if (ascii(0, 4) === "GIF8") return { ext: "gif", kind: "image" };
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return { ext: "avif", kind: "image" };
  if (ascii(0, 5) === "%PDF-") return { ext: "pdf", kind: "pdf" };
  return null;
}

function slugify(fileName: string) {
  const base = fileName.replace(/\.[^.]*$/, "");
  return (
    base
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "file"
  );
}

export type UploadReceipt = { path: string; commitUrl?: string };

export async function storeUpload(file: File, target: UploadTarget): Promise<UploadReceipt> {
  if (file.size === 0) throw new StoreError("That file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) throw new StoreError("Files must be 4 MB or smaller.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const type = sniff(bytes);
  if (target === "image" && type?.kind !== "image") throw new StoreError("Use a PNG, JPEG, WebP, AVIF or GIF image.");
  if (target === "resume" && type?.kind !== "pdf") throw new StoreError("The resume must be a PDF.");

  // Images get a fresh, unguessable-enough name so caches never serve a stale one.
  // The resume keeps one stable URL, because people link to /resume.pdf.
  const publicPath =
    target === "resume" ? "/resume.pdf" : `/uploads/${slugify(file.name)}-${randomBytes(3).toString("hex")}.${type!.ext}`;

  const mode = contentMode();
  if (mode === "github") {
    const config = githubConfig()!;
    const repoPath = `public${publicPath}`;
    const existing = target === "resume" ? await getFile(config, repoPath) : null;
    const result = await putFile(
      config,
      repoPath,
      bytes,
      `content(admin): ${existing ? "replace" : "upload"} ${publicPath}`,
      existing?.sha,
    );
    return { path: publicPath, commitUrl: result.commit.url };
  }

  if (mode === "local") {
    const diskPath = path.join(process.cwd(), "public", publicPath);
    await mkdir(path.dirname(diskPath), { recursive: true });
    await writeFile(diskPath, bytes);
    return { path: publicPath };
  }

  throw new StoreError("Uploads are off: set ADMIN_GITHUB_TOKEN so the admin can commit to the repo.");
}
