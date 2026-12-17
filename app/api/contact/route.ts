import { messageStore, type NewContactMessage } from "@/lib/admin/messages";
import { NextResponse } from "next/server";

type ContactPayload = {
  name?: string;
  email?: string;
  projectType?: string;
  budget?: string;
  message?: string;
  /** Real, optional field. */
  company?: string;
  /** Honeypot — only bots fill it in. */
  website?: string;
  source?: string;
};

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** Trimmed, length-capped, and null when empty — so nothing unbounded reaches the inbox. */
function field(value: unknown, max: number) {
  const text = String(value ?? "").trim().slice(0, max);
  return text || null;
}

export async function POST(request: Request) {
  let payload: ContactPayload;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  // Honeypot tripped: pretend success so bots don't retry.
  if (payload.website) {
    return NextResponse.json({ ok: true });
  }

  const name = String(payload.name || "").trim();
  const email = String(payload.email || "").trim();
  const message = String(payload.message || "").trim();

  if (name.length < 2 || !isValidEmail(email) || message.length < 10) {
    return NextResponse.json({ ok: false, error: "Name, email, and message are required." }, { status: 400 });
  }

  if (name.length > 120 || email.length > 254 || message.length > 5000) {
    return NextResponse.json({ ok: false, error: "That message is too long — please email me directly." }, { status: 400 });
  }

  const submission: NewContactMessage = {
    name,
    email,
    company: field(payload.company, 120),
    projectType: field(payload.projectType, 80),
    budget: field(payload.budget, 80),
    message,
    source: field(payload.source, 40) ?? "portfolio",
  };

  // 1. Save to the admin inbox (Postgres in production, .data/ in dev).
  const store = messageStore();
  let saved = false;
  if (store) {
    try {
      await store.add(submission);
      saved = true;
    } catch (error) {
      console.error("Contact message could not be saved to the inbox", error);
    }
  }

  // 2. Forward to a webhook (Slack, Discord, Zapier…) if one is configured.
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
  let forwarded = false;
  if (webhookUrl) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...submission, receivedAt: new Date().toISOString() }),
      });
      forwarded = response.ok;
      if (!response.ok) console.error("Contact webhook returned", response.status);
    } catch (error) {
      console.error("Contact webhook failed", error);
    }
  }

  // Nowhere to deliver it: keep the old behavior of logging, so dev still works.
  if (!store && !webhookUrl) {
    console.info("Portfolio contact submission", { ...submission, receivedAt: new Date().toISOString() });
    return NextResponse.json({ ok: true });
  }

  // Only fail when every configured destination failed — otherwise the message isn't lost.
  if (!saved && !forwarded) {
    return NextResponse.json({ ok: false, error: "Delivery failed. Please email me directly." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
