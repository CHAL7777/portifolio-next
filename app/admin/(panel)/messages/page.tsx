import MessageList, { type MessageRow } from "@/components/admin/message-list";
import { Notice, PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/admin/auth";
import { formatDateTime } from "@/lib/admin/format";
import { messageStore, type MessageView } from "@/lib/admin/messages";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Messages" };

const views: Array<{ view: MessageView; label: string; empty: string }> = [
  { view: "inbox", label: "Inbox", empty: "No messages. When someone uses the contact form, it shows up here." },
  { view: "unread", label: "Unread", empty: "All caught up." },
  { view: "archived", label: "Archived", empty: "Nothing archived." },
];

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  await requireAdmin();
  const requested = (await searchParams).view;
  const current = views.find((v) => v.view === requested) ?? views[0];
  const store = messageStore();

  const header = <PageHeader kicker="Contact form" title="Messages" description="Everything sent through the contact form on your site." />;

  if (!store) {
    return (
      <div className="pb-16">
        {header}
        <Notice tone="warning" title="The inbox isn't connected to a database">
          <p>
            Production needs somewhere to keep messages. Create a free Postgres database (Supabase or Neon both work), then set{" "}
            <code>DATABASE_URL</code> in your host&apos;s environment variables and redeploy. The table is created automatically on
            the first message.
          </p>
          <p className="mt-2">
            Until then, messages are only forwarded to <code>CONTACT_WEBHOOK_URL</code> (if set) or written to the server logs.
          </p>
        </Notice>
      </div>
    );
  }

  let rows: MessageRow[];
  let counts: Record<MessageView, number>;
  try {
    const [messages, c] = await Promise.all([store.list(current.view, 200), store.counts()]);
    rows = messages.map(({ createdAt, ...m }) => ({ ...m, receivedAt: formatDateTime(createdAt) }));
    counts = c;
  } catch (error) {
    console.error("Admin: loading messages failed", error);
    return (
      <div className="pb-16">
        {header}
        <Notice tone="error" title="Couldn't reach the message database">
          Check that <code>DATABASE_URL</code> is correct and the database is running. Details are in the server logs.
        </Notice>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {header}
      <nav aria-label="Message folders" className="mb-6 flex gap-1 border-b border-[var(--line)]">
        {views.map((v) => {
          const active = v.view === current.view;
          return (
            <Link
              key={v.view}
              href={v.view === "inbox" ? "/admin/messages" : `/admin/messages?view=${v.view}`}
              aria-current={active ? "page" : undefined}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm transition-colors ${
                active ? "border-[var(--accent)] text-[var(--ink)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
              }`}
            >
              {v.label} <span className="meta-mono ml-1 tabular-nums">{counts[v.view]}</span>
            </Link>
          );
        })}
      </nav>
      <MessageList key={current.view} messages={rows} emptyText={current.empty} />
      {rows.length === 200 && <p className="mt-4 text-xs text-[var(--muted)]">Showing the newest 200.</p>}
    </div>
  );
}
