"use client";

import { uploadFileAction } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import { ArrowUpRight, FileText, ImageOff, Loader2, Upload } from "lucide-react";
import { useEffect, useId, useState, type ChangeEvent } from "react";

/**
 * A site path ("/uploads/x.png") plus an upload button. Uploading commits the
 * file right away (or writes it to public/ locally) and fills in the path;
 * the form still needs saving to use it.
 */
export function FileField({
  label,
  hint,
  error,
  value,
  onChange,
  target,
  mode,
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (path: string) => void;
  target: "image" | "resume";
  mode: ContentMode;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; commitUrl?: string } | null>(null);
  // Local preview of the file just uploaded: on GitHub mode it isn't served until the redeploy.
  const [preview, setPreview] = useState<{ path: string; url: string } | null>(null);
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setUploadError(null);
    setNotice(null);
    const form = new FormData();
    form.set("file", file);
    form.set("target", target);
    try {
      const result = await uploadFileAction(form);
      if (!result.ok) {
        setUploadError(result.error);
        return;
      }
      onChange(result.path);
      if (target === "image") setPreview({ path: result.path, url: URL.createObjectURL(file) });
      setNotice({
        text: result.commitUrl ? "Uploaded and committed. Save the form to use it." : "Uploaded. Save the form to use it.",
        commitUrl: result.commitUrl,
      });
    } catch {
      setUploadError("Upload failed. Files must be 4 MB or smaller.");
    } finally {
      setBusy(false);
    }
  }

  const src = preview?.path === value ? preview.url : value;
  const shownError = error ?? uploadError;
  const accept = target === "image" ? "image/png,image/jpeg,image/webp,image/avif,image/gif" : "application/pdf";

  return (
    <div className="blueprint-field">
      <label htmlFor={`${id}-path`} className="meta-mono">
        {label}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {target === "image" ? (
          <div className="flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-[3px] border border-[var(--line)] bg-[var(--surface-alt)]">
            {value && brokenSrc !== src ? (
              // Plain <img>: the file may not exist yet (GitHub mode), and next/image would throw.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="" className="h-full w-full object-cover" onError={() => setBrokenSrc(src)} />
            ) : (
              <span className="flex flex-col items-center gap-1 px-2 text-center text-[0.65rem] text-[var(--muted)]">
                <ImageOff size={16} aria-hidden="true" />
                {value ? "Not deployed yet" : "No image"}
              </span>
            )}
          </div>
        ) : (
          value && (
            <a href={value} target="_blank" rel="noopener noreferrer" className="rule-link shrink-0 sm:mt-3">
              <FileText size={13} aria-hidden="true" /> Open current <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          )
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex gap-2">
            <input
              id={`${id}-path`}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-invalid={shownError ? true : undefined}
              aria-describedby={`${id}-message`}
              placeholder={target === "image" ? "/uploads/screenshot.png" : "/resume.pdf"}
              className="input-field font-mono text-[0.8rem]"
              spellCheck={false}
            />
            <label
              className={`button-base button-secondary shrink-0 cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)] ${busy || mode === "readonly" ? "pointer-events-none opacity-40" : ""}`}
            >
              {busy ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Upload size={13} aria-hidden="true" />}
              {target === "resume" ? "Replace PDF" : "Upload"}
              <input type="file" accept={accept} onChange={upload} disabled={busy || mode === "readonly"} className="sr-only" />
            </label>
          </div>
          <p id={`${id}-message`} className={`text-xs leading-relaxed ${shownError ? "text-[var(--danger)]" : "text-[var(--muted)]"}`}>
            {shownError ??
              (notice ? (
                <>
                  {notice.text}{" "}
                  {notice.commitUrl && (
                    <a href={notice.commitUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      View commit
                    </a>
                  )}
                </>
              ) : (
                hint
              ))}
          </p>
        </div>
      </div>
    </div>
  );
}
