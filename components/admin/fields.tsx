"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useId, type ReactNode } from "react";

/* ─────────────────────────────────────────────────────────
   Admin form fields. Every control is labelled, and hints and
   errors are wired to it with aria-describedby / aria-invalid.
   ───────────────────────────────────────────────────────── */

type Base = {
  label: string;
  /** Visually hide the label (still read by screen readers) — for compact rows. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: string;
  id?: string;
  className?: string;
};

function Message({ id, hint, error }: { id: string; hint?: ReactNode; error?: string }) {
  if (error) {
    return (
      <p id={id} className="text-xs text-[var(--danger)]">
        {error}
      </p>
    );
  }
  if (!hint) return null;
  return (
    <p id={id} className="text-xs leading-relaxed text-[var(--muted)]">
      {hint}
    </p>
  );
}

function useFieldIds(id?: string) {
  const generated = useId();
  const inputId = id ?? generated;
  return { inputId, messageId: `${inputId}-message` };
}

export function TextField({
  label,
  hideLabel,
  hint,
  error,
  id,
  className,
  value,
  onChange,
  type = "text",
  placeholder,
  mono,
}: Base & {
  value: string | undefined | null;
  onChange: (value: string) => void;
  type?: "text" | "email" | "url";
  placeholder?: string;
  mono?: boolean;
}) {
  const { inputId, messageId } = useFieldIds(id);
  return (
    <div className={`blueprint-field ${className ?? ""}`}>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "meta-mono"}>
        {label}
      </label>
      <input
        id={inputId}
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={`input-field ${mono ? "font-mono text-[0.8rem]" : ""}`}
        spellCheck={!mono}
      />
      <Message id={messageId} hint={hint} error={error} />
    </div>
  );
}

export function TextArea({
  label,
  hideLabel,
  hint,
  error,
  id,
  className,
  value,
  onChange,
  rows = 3,
  placeholder,
}: Base & {
  value: string | undefined | null;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  const { inputId, messageId } = useFieldIds(id);
  return (
    <div className={`blueprint-field ${className ?? ""}`}>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "meta-mono"}>
        {label}
      </label>
      <textarea
        id={inputId}
        rows={rows}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className="input-field resize-y leading-relaxed [field-sizing:content]"
      />
      <Message id={messageId} hint={hint} error={error} />
    </div>
  );
}

export function Checkbox({
  label,
  hint,
  id,
  className,
  checked,
  onChange,
}: Omit<Base, "error"> & { checked: boolean; onChange: (checked: boolean) => void }) {
  const { inputId, messageId } = useFieldIds(id);
  return (
    <div className={`flex items-start gap-3 ${className ?? ""}`}>
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? messageId : undefined}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
      />
      <div>
        <label htmlFor={inputId} className="text-sm text-[var(--ink)]">
          {label}
        </label>
        <Message id={messageId} hint={hint} />
      </div>
    </div>
  );
}

export function SelectField({
  label,
  hideLabel,
  hint,
  error,
  id,
  className,
  value,
  onChange,
  options,
}: Base & {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  const { inputId, messageId } = useFieldIds(id);
  return (
    <div className={`blueprint-field ${className ?? ""}`}>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "meta-mono"}>
        {label}
      </label>
      <select
        id={inputId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className="input-field"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Message id={messageId} hint={hint} error={error} />
    </div>
  );
}

export function ColorField({ label, hideLabel, hint, error, id, className, value, onChange }: Base & { value: string; onChange: (value: string) => void }) {
  const { inputId, messageId } = useFieldIds(id);
  const valid = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <div className={`blueprint-field ${className ?? ""}`}>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "meta-mono"}>
        {label}
      </label>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={valid ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-[2.4rem] w-12 shrink-0 cursor-pointer rounded-[3px] border border-[var(--line)] bg-transparent p-1"
        />
        <input
          id={inputId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className="input-field font-mono text-[0.8rem]"
          spellCheck={false}
        />
      </div>
      <Message id={messageId} hint={hint} error={error} />
    </div>
  );
}

/* ─── Lists ──────────────────────────────────────────── */

function move<T>(items: T[], from: number, to: number) {
  if (to < 0 || to >= items.length) return items;
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

const iconButton =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-transparent text-[var(--muted)] transition-colors hover:border-[var(--line)] hover:text-[var(--ink)] disabled:pointer-events-none disabled:opacity-30";

function RowControls({
  index,
  count,
  noun,
  onMove,
  onRemove,
}: {
  index: number;
  count: number;
  noun: string;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" className={iconButton} onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={`Move ${noun} ${index + 1} up`}>
        <ArrowUp size={14} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={iconButton}
        onClick={() => onMove(index + 1)}
        disabled={index === count - 1}
        aria-label={`Move ${noun} ${index + 1} down`}
      >
        <ArrowDown size={14} aria-hidden="true" />
      </button>
      <button type="button" className={`${iconButton} hover:!text-[var(--danger)]`} onClick={onRemove} aria-label={`Remove ${noun} ${index + 1}`}>
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="button-base button-ghost self-start !px-2">
      <Plus size={13} aria-hidden="true" /> {children}
    </button>
  );
}

/** A list of strings, one input per line, with add / reorder / remove. */
export function StringList({
  label,
  hint,
  error,
  id,
  className,
  items,
  onChange,
  itemError,
  noun = "item",
  multiline,
  placeholder,
}: Base & {
  items: string[] | undefined;
  onChange: (items: string[]) => void;
  itemError?: (index: number) => string | undefined;
  noun?: string;
  multiline?: boolean;
  placeholder?: string;
}) {
  const groupId = useId();
  const list = items ?? [];
  const update = (index: number, value: string) => onChange(list.map((item, i) => (i === index ? value : item)));

  return (
    <fieldset id={id} className={`flex scroll-mt-24 flex-col gap-2 ${className ?? ""}`} aria-describedby={error || hint ? `${groupId}-message` : undefined}>
      <legend className="meta-mono mb-2">{label}</legend>
      {list.length === 0 && <p className="text-sm text-[var(--muted)]">None yet.</p>}
      {list.map((item, i) => {
        const problem = itemError?.(i);
        const inputId = `${groupId}-${i}`;
        const common = {
          id: inputId,
          value: item,
          placeholder,
          "aria-label": `${noun} ${i + 1}`,
          "aria-invalid": problem ? true : undefined,
          "aria-describedby": problem ? `${inputId}-error` : undefined,
        };
        return (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-start gap-1">
              <span className="meta-mono w-6 shrink-0 pt-2.5 text-right">{String(i + 1).padStart(2, "0")}</span>
              {multiline ? (
                <textarea
                  {...common}
                  rows={2}
                  onChange={(e) => update(i, e.target.value)}
                  className="input-field resize-y leading-relaxed [field-sizing:content]"
                />
              ) : (
                <input {...common} onChange={(e) => update(i, e.target.value)} className="input-field" />
              )}
              <RowControls index={i} count={list.length} noun={noun} onMove={(to) => onChange(move(list, i, to))} onRemove={() => onChange(list.filter((_, j) => j !== i))} />
            </div>
            {problem && (
              <p id={`${inputId}-error`} className="pl-7 text-xs text-[var(--danger)]">
                {problem}
              </p>
            )}
          </div>
        );
      })}
      <AddButton onClick={() => onChange([...list, ""])}>Add {noun}</AddButton>
      <Message id={`${groupId}-message`} hint={hint} error={error} />
    </fieldset>
  );
}

/** A list of objects. `render` draws one item's fields; the frame adds reorder / remove. */
export function Repeater<T>({
  label,
  hint,
  error,
  id,
  className,
  items,
  onChange,
  create,
  render,
  title,
  noun = "item",
  itemId,
  compact,
}: Base & {
  items: T[];
  onChange: (items: T[]) => void;
  create: () => T;
  render: (item: T, index: number) => ReactNode;
  title?: (item: T, index: number) => string;
  noun?: string;
  /** DOM id for each item, so health-check links can jump to it. */
  itemId?: (index: number) => string;
  compact?: boolean;
}) {
  const groupId = useId();
  return (
    <fieldset id={id} className={`flex scroll-mt-24 flex-col gap-3 ${className ?? ""}`} aria-describedby={error || hint ? `${groupId}-message` : undefined}>
      <legend className="meta-mono mb-2">{label}</legend>
      {items.length === 0 && <p className="text-sm text-[var(--muted)]">None yet.</p>}
      {items.map((item, i) =>
        compact ? (
          <div key={i} id={itemId?.(i)} className="flex scroll-mt-24 items-start gap-2">
            <span className="meta-mono w-6 shrink-0 pt-2.5 text-right">{String(i + 1).padStart(2, "0")}</span>
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-flow-col sm:auto-cols-fr">{render(item, i)}</div>
            <RowControls index={i} count={items.length} noun={noun} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
          </div>
        ) : (
          <div key={i} id={itemId?.(i)} className="scroll-mt-24 rounded-[4px] border border-[var(--line)] bg-[var(--surface)]">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] py-1 pl-4 pr-1">
              <p className="truncate text-sm font-medium text-[var(--ink)]">
                <span className="meta-mono mr-2 text-[var(--accent)]">{String(i + 1).padStart(2, "0")}</span>
                {title?.(item, i) || `New ${noun}`}
              </p>
              <RowControls index={i} count={items.length} noun={noun} onMove={(to) => onChange(move(items, i, to))} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
            </div>
            <div className="grid gap-4 p-4">{render(item, i)}</div>
          </div>
        ),
      )}
      <AddButton onClick={() => onChange([...items, create()])}>Add {noun}</AddButton>
      <Message id={`${groupId}-message`} hint={hint} error={error} />
    </fieldset>
  );
}

/** A titled group of fields inside an editor. */
export function FormSection({ title, description, id, children }: { title: string; description?: ReactNode; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-5 border-t border-[var(--line)] py-8 first:border-t-0 first:pt-0 md:grid-cols-[13rem_1fr] md:gap-8">
      <div>
        <h2 className="display-title text-lg">{title}</h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{description}</p>}
      </div>
      <div className="grid min-w-0 gap-5">{children}</div>
    </section>
  );
}
