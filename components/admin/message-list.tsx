"use client";

import { deleteMessageAction, setMessageStatusAction } from "@/app/admin/actions";
import type { MessageStatus } from "@/lib/admin/messages";
import { Archive, ArchiveRestore, Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

export type MessageRow = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  projectType: string | null;
  budget: string | null;
  message: string;
  source: string | null;
  status: MessageStatus;
  /** Formatted on the server, so it matches between server and browser. */
  receivedAt: string;
};

const action =
  "inline-flex items-center gap-1.5 rounded-[3px] border border-[var(--line)] px-2.5 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.08em] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)] disabled:opacity-40";

function MessageItem({ message: m, onError }: { message: MessageRow; onError: (error: string) => void }) {
  const [pending, startTransition] = useTransition();

  const run = (work: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const result = await work();
      if (!result.ok) onError(result.error ?? "That didn't work.");
    });

  const setStatus = (status: MessageStatus) => run(() => setMessageStatusAction(m.id, status));
  const unread = m.status === "unread";
  const replySubject = encodeURIComponent(`Re: your message on my portfolio`);

  return (
    <li>
      <details
        className="group"
        onToggle={(e) => {
          // Opening an unread message marks it read.
          if ((e.currentTarget as HTMLDetailsElement).open && unread && !pending) setStatus("read");
        }}
      >
        <summary className="flex cursor-pointer list-none items-start gap-3 py-4 [&::-webkit-details-marker]:hidden">
          <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${unread ? "bg-[var(--accent)]" : "bg-transparent"}`} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className={`truncate ${unread ? "font-semibold text-[var(--ink)]" : "text-[var(--ink-soft)]"}`}>
                {m.name}
                {unread && <span className="sr-only"> (unread)</span>}
                {m.company && <span className="font-normal text-[var(--muted)]"> · {m.company}</span>}
              </span>
              <span className="shrink-0 font-mono text-xs text-[var(--muted)]">{m.receivedAt}</span>
            </span>
            <span className="mt-1 block truncate text-sm text-[var(--muted)] group-open:hidden">{m.message}</span>
          </span>
        </summary>

        <div className="pb-5 pl-5">
          <p className="text-sm">
            <a href={`mailto:${m.email}`} className="text-[var(--ink)] underline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--accent)]">
              {m.email}
            </a>
          </p>
          {(m.projectType || m.budget || (m.source && m.source !== "portfolio")) && (
            <p className="mt-2 font-mono text-xs text-[var(--muted)]">
              {[m.projectType, m.budget, m.source !== "portfolio" ? m.source : null].filter(Boolean).join(" · ")}
            </p>
          )}
          <p className="mt-4 max-w-prose whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-[var(--ink-soft)]">{m.message}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <a href={`mailto:${m.email}?subject=${replySubject}`} className={action}>
              <Reply size={12} aria-hidden="true" /> Reply
            </a>
            {m.status === "read" && (
              <button type="button" className={action} disabled={pending} onClick={() => setStatus("unread")}>
                <Mail size={12} aria-hidden="true" /> Mark unread
              </button>
            )}
            {m.status === "unread" && (
              <button type="button" className={action} disabled={pending} onClick={() => setStatus("read")}>
                <MailOpen size={12} aria-hidden="true" /> Mark read
              </button>
            )}
            {m.status === "archived" ? (
              <button type="button" className={action} disabled={pending} onClick={() => setStatus("read")}>
                <ArchiveRestore size={12} aria-hidden="true" /> Move to inbox
              </button>
            ) : (
              <button type="button" className={action} disabled={pending} onClick={() => setStatus("archived")}>
                <Archive size={12} aria-hidden="true" /> Archive
              </button>
            )}
            <button
              type="button"
              className={`${action} hover:!border-[var(--danger)] hover:!text-[var(--danger)]`}
              disabled={pending}
              onClick={() => {
                if (window.confirm(`Delete the message from ${m.name}? This can't be undone.`)) run(() => deleteMessageAction(m.id));
              }}
            >
              <Trash2 size={12} aria-hidden="true" /> Delete
            </button>
          </div>
        </div>
      </details>
    </li>
  );
}

export default function MessageList({ messages, emptyText }: { messages: MessageRow[]; emptyText: string }) {
  const [error, setError] = useState<string | null>(null);

  if (messages.length === 0) {
    return <p className="border-y border-[var(--line)] py-10 text-center text-sm text-[var(--muted)]">{emptyText}</p>;
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {messages.map((m) => (
          <MessageItem key={m.id} message={m} onError={setError} />
        ))}
      </ul>
    </>
  );
}
