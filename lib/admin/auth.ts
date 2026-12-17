import "server-only";

import { isProduction } from "@/lib/admin/config";
import { ADMIN_HINT_COOKIE } from "@/lib/admin/hint";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  createSessionToken,
  passwordMatches,
  verifySessionToken,
} from "@/lib/admin/session";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

export async function isAdmin() {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}

/**
 * Call at the top of every admin page, server action, and route handler.
 * proxy.ts also redirects signed-out visitors, but it is only a first line:
 * layouts don't re-run on client navigation, and proxies can be bypassed.
 */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

/* ─── Login throttling ───────────────────────────────────
   Per server instance, so on serverless it slows guessing
   rather than stopping it. Use a long random password.      */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map<string, { count: number; resetAt: number }>();

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function signIn(password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = await clientKey();
  const now = Date.now();
  const record = failures.get(key);
  if (record && record.resetAt > now && record.count >= MAX_FAILURES) {
    const minutes = Math.ceil((record.resetAt - now) / 60000);
    return { ok: false, error: `Too many attempts. Try again in ${minutes} min.` };
  }

  if (!(await passwordMatches(password))) {
    const next = record && record.resetAt > now ? record : { count: 0, resetAt: now + WINDOW_MS };
    next.count += 1;
    failures.set(key, next);
    // A flat delay makes online guessing slow without revealing anything.
    await new Promise((resolve) => setTimeout(resolve, 600));
    return { ok: false, error: "Wrong password." };
  }

  failures.delete(key);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/admin",
    maxAge: SESSION_TTL_SECONDS,
  });
  return { ok: true };
}

export async function signOut() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/admin", maxAge: 0 });
  // Hide the "Admin" button on the public site again.
  jar.set(ADMIN_HINT_COOKIE, "", { secure: isProduction, sameSite: "lax", path: "/", maxAge: 0 });
}
