import "server-only";

import { messagesMode } from "@/lib/admin/config";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

/* ─────────────────────────────────────────────────────────
   Contact-form inbox. Postgres in production (DATABASE_URL),
   a JSON file under .data/ in local dev. Messages never go
   into the repo: they contain other people's personal data.
   ───────────────────────────────────────────────────────── */

export const messageStatuses = ["unread", "read", "archived"] as const;
export type MessageStatus = (typeof messageStatuses)[number];
export type MessageView = "inbox" | "unread" | "archived";

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  projectType: string | null;
  budget: string | null;
  message: string;
  source: string | null;
  status: MessageStatus;
  createdAt: string;
};

export type NewContactMessage = Pick<
  ContactMessage,
  "name" | "email" | "company" | "projectType" | "budget" | "message" | "source"
>;

export type MessageCounts = { unread: number; inbox: number; archived: number };

export const isMessageId = (id: unknown): id is string =>
  typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

const inView = (view: MessageView, status: MessageStatus) =>
  view === "archived" ? status === "archived" : view === "unread" ? status === "unread" : status !== "archived";

/* ─── Postgres ───────────────────────────────────────── */

type Sql = ReturnType<typeof postgres>;
const cache = globalThis as unknown as { __contactSql?: Sql; __contactSqlReady?: Promise<void> };

async function db(): Promise<Sql> {
  // One small pool per server instance; prepare:false works behind poolers (Supabase :6543, PgBouncer).
  const sql = (cache.__contactSql ??= postgres(process.env.DATABASE_URL!, {
    max: 1,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  }));
  cache.__contactSqlReady ??= (async () => {
    await sql`
      create table if not exists contact_messages (
        id uuid primary key default gen_random_uuid(),
        name text not null,
        email text not null,
        company text,
        project_type text,
        budget text,
        message text not null,
        source text,
        status text not null default 'unread' check (status in ('unread', 'read', 'archived')),
        created_at timestamptz not null default now()
      )`;
    await sql`create index if not exists contact_messages_created_at_idx on contact_messages (created_at desc)`;
    // Supabase exposes tables in "public" through its Data API. With RLS on and no
    // policies, only this direct connection (the table owner) can read messages.
    await sql`alter table contact_messages enable row level security`;
  })().catch((error) => {
    cache.__contactSqlReady = undefined;
    throw error;
  });
  await cache.__contactSqlReady;
  return sql;
}

type Row = Omit<ContactMessage, "createdAt"> & { createdAt: Date };
const toMessage = ({ createdAt, ...row }: Row): ContactMessage => ({ ...row, createdAt: createdAt.toISOString() });

const postgresStore = {
  async add(message: NewContactMessage) {
    const sql = await db();
    await sql`
      insert into contact_messages (name, email, company, project_type, budget, message, source)
      values (${message.name}, ${message.email}, ${message.company}, ${message.projectType},
              ${message.budget}, ${message.message}, ${message.source})`;
  },
  async list(view: MessageView, limit: number) {
    const sql = await db();
    const where =
      view === "archived" ? sql`status = 'archived'` : view === "unread" ? sql`status = 'unread'` : sql`status <> 'archived'`;
    const rows = await sql<Row[]>`
      select id, name, email, company, project_type as "projectType", budget, message, source, status,
             created_at as "createdAt"
      from contact_messages where ${where} order by created_at desc limit ${limit}`;
    return rows.map(toMessage);
  },
  async counts(): Promise<MessageCounts> {
    const sql = await db();
    const [row] = await sql<MessageCounts[]>`
      select count(*) filter (where status = 'unread')::int as unread,
             count(*) filter (where status <> 'archived')::int as inbox,
             count(*) filter (where status = 'archived')::int as archived
      from contact_messages`;
    return row;
  },
  async setStatus(id: string, status: MessageStatus) {
    const sql = await db();
    await sql`update contact_messages set status = ${status} where id = ${id}`;
  },
  async remove(id: string) {
    const sql = await db();
    await sql`delete from contact_messages where id = ${id}`;
  },
};

/* ─── Local file (dev) ───────────────────────────────── */

const filePath = () => path.join(process.cwd(), ".data", "messages.json");

async function readAll(): Promise<ContactMessage[]> {
  try {
    return JSON.parse(await readFile(filePath(), "utf8")) as ContactMessage[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeAll(messages: ContactMessage[]) {
  await mkdir(path.dirname(filePath()), { recursive: true });
  await writeFile(filePath(), `${JSON.stringify(messages, null, 2)}\n`);
}

const localStore = {
  async add(message: NewContactMessage) {
    const all = await readAll();
    all.unshift({ ...message, id: randomUUID(), status: "unread", createdAt: new Date().toISOString() });
    await writeAll(all);
  },
  async list(view: MessageView, limit: number) {
    return (await readAll()).filter((m) => inView(view, m.status)).slice(0, limit);
  },
  async counts(): Promise<MessageCounts> {
    const all = await readAll();
    return {
      unread: all.filter((m) => m.status === "unread").length,
      inbox: all.filter((m) => m.status !== "archived").length,
      archived: all.filter((m) => m.status === "archived").length,
    };
  },
  async setStatus(id: string, status: MessageStatus) {
    await writeAll((await readAll()).map((m) => (m.id === id ? { ...m, status } : m)));
  },
  async remove(id: string) {
    await writeAll((await readAll()).filter((m) => m.id !== id));
  },
};

/** Null when production has no DATABASE_URL: the inbox shows setup steps instead. */
export function messageStore() {
  const mode = messagesMode();
  return mode === "postgres" ? postgresStore : mode === "local" ? localStore : null;
}
