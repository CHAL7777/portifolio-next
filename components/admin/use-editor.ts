"use client";

import type { SaveResult } from "@/app/admin/actions";
import type { ContentMode } from "@/lib/admin/config";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

/* ─────────────────────────────────────────────────────────
   State for one admin form: the value being edited, what was
   last saved, field errors from the server, and a draft copy
   in localStorage so a refresh or a stray click loses nothing.
   ───────────────────────────────────────────────────────── */

export type Path = Array<string | number>;
export const pathKey = (path: Path) => path.join(".");

/**
 * Immutable set by path. Setting `undefined` on an object key deletes the key,
 * which keeps the JSON tidy for optional fields (featured, sourceUrl, adminNotes…).
 */
export function setIn<T>(root: T, path: Path, value: unknown): T {
  if (path.length === 0) return value as T;
  const [key, ...rest] = path;
  const source = (root ?? (typeof key === "number" ? [] : {})) as Record<string | number, unknown>;
  const copy = (Array.isArray(source) ? [...source] : { ...source }) as Record<string | number, unknown>;
  const next = setIn(source[key], rest, value);
  if (next === undefined && !Array.isArray(copy)) delete copy[key];
  else copy[key] = next;
  return copy as T;
}

export type EditorStatus =
  | { state: "idle" }
  | { state: "saving" }
  | { state: "saved"; mode: ContentMode; commitUrl?: string }
  | { state: "error"; message: string; conflict?: boolean };

type Draft<T> = { version: string; savedAt: string; value: T };

const DRAFT_PREFIX = "portfolio-admin-draft:";
const DRAFT_EVENT = "portfolio-admin-draft";

function subscribeToDrafts(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(DRAFT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DRAFT_EVENT, onChange);
  };
}

function removeDraft(storageKey: string) {
  localStorage.removeItem(storageKey);
  window.dispatchEvent(new Event(DRAFT_EVENT));
}

function focusFirstError() {
  requestAnimationFrame(() => {
    const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus();
    field?.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

export function useEditor<T>({ draftKey, initial, version: initialVersion }: { draftKey: string; initial: T; version: string }) {
  const storageKey = DRAFT_PREFIX + draftKey;
  const [value, setValue] = useState(initial);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [version, setVersion] = useState(initialVersion);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<EditorStatus>({ state: "idle" });
  // Becomes true on the first edit or restore; from then on this tab owns the draft.
  const [touched, setTouched] = useState(false);

  const serialized = JSON.stringify(value);
  const dirty = serialized !== baseline;

  // A draft left by an earlier visit (null on the server, so hydration matches).
  const storedDraft = useSyncExternalStore(
    subscribeToDrafts,
    () => localStorage.getItem(storageKey),
    () => null,
  );
  const restorable = useMemo(() => {
    if (touched || !storedDraft) return null;
    try {
      const draft = JSON.parse(storedDraft) as Draft<T>;
      return JSON.stringify(draft.value) === baseline ? null : { ...draft, stale: draft.version !== version };
    } catch {
      return null;
    }
  }, [touched, storedDraft, baseline, version]);

  // Keep a draft copy of unsaved edits.
  useEffect(() => {
    if (!touched) return;
    const timer = setTimeout(() => {
      if (dirty) {
        const draft: Draft<T> = { version, savedAt: new Date().toISOString(), value };
        localStorage.setItem(storageKey, JSON.stringify(draft));
      } else {
        localStorage.removeItem(storageKey);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [touched, dirty, storageKey, version, value]);

  // Ask before closing or reloading the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const set = useCallback((path: Path, next: unknown) => {
    setTouched(true);
    setValue((prev) => setIn(prev, path, next));
    const key = pathKey(path);
    setErrors((prev) => {
      const stale = Object.keys(prev).filter((k) => k === key || k.startsWith(`${key}.`));
      if (stale.length === 0) return prev;
      const copy = { ...prev };
      for (const k of stale) delete copy[k];
      return copy;
    });
    setStatus((s) => (s.state === "saved" || (s.state === "error" && !s.conflict) ? { state: "idle" } : s));
  }, []);

  const err = useCallback((path: Path) => errors[pathKey(path)], [errors]);

  function restore() {
    if (!restorable) return;
    setTouched(true);
    setValue(restorable.value);
  }

  function discardDraft() {
    removeDraft(storageKey);
  }

  function reset() {
    setValue(JSON.parse(baseline) as T);
    setErrors({});
    setStatus({ state: "idle" });
    removeDraft(storageKey);
  }

  /**
   * `settle` maps the saved value to what the form should hold afterwards
   * (e.g. dropping rows that were deleted); by default it stays as sent.
   */
  async function save(
    run: (value: T, version: string) => Promise<SaveResult>,
    settle?: (saved: T) => T,
  ): Promise<SaveResult> {
    let sent = serialized;
    setStatus({ state: "saving" });
    let result: SaveResult;
    try {
      result = await run(value, version);
    } catch {
      result = { ok: false, error: "Couldn't reach the server. Check your connection and try again." };
    }
    if (result.ok) {
      if (settle) {
        const settled = settle(value);
        sent = JSON.stringify(settled);
        setValue(settled);
      }
      setVersion(result.version);
      setBaseline(sent);
      setErrors({});
      removeDraft(storageKey);
      setStatus({ state: "saved", mode: result.mode, commitUrl: result.commitUrl });
    } else {
      setErrors(result.fieldErrors ?? {});
      setStatus({ state: "error", message: result.error, conflict: result.conflict });
      if (result.fieldErrors) focusFirstError();
    }
    return result;
  }

  return { value, set, err, errors, dirty, status, version, restorable, restore, discardDraft, reset, save };
}

export type Editor<T> = ReturnType<typeof useEditor<T>>;
