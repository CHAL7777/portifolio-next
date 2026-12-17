/* ─────────────────────────────────────────────────────────
   Admin session tokens — Web Crypto only, so this runs in
   proxy.ts as well as in server components and actions.

   Token: "v1.<expiresAtMs>.<base64url HMAC-SHA256>"
   The HMAC key is derived from ADMIN_SESSION_SECRET *and*
   ADMIN_PASSWORD, so changing either signs everyone out.
   ───────────────────────────────────────────────────────── */

export const SESSION_COOKIE = "portfolio_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const MIN_SECRET_LENGTH = 32;

const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

/** Why the admin can't be used yet, or null when auth is configured. */
export function authConfigProblem(): string | null {
  if (!process.env.ADMIN_PASSWORD) return "ADMIN_PASSWORD is not set.";
  if ((process.env.ADMIN_SESSION_SECRET ?? "").length < MIN_SECRET_LENGTH) {
    return `ADMIN_SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`;
  }
  return null;
}

async function signingKey() {
  if (authConfigProblem()) return null;
  const material = `${process.env.ADMIN_SESSION_SECRET}\u0000${process.env.ADMIN_PASSWORD}`;
  return crypto.subtle.importKey("raw", encoder.encode(material), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

export async function createSessionToken(now = Date.now()) {
  const key = await signingKey();
  if (!key) throw new Error("Admin auth is not configured.");
  const payload = `v1.${now + SESSION_TTL_SECONDS * 1000}`;
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${toBase64Url(mac)}`;
}

export async function verifySessionToken(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expiresAt = Number(parts[1]);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  const mac = fromBase64Url(parts[2]);
  const key = await signingKey();
  if (!mac || !key) return false;
  // subtle.verify compares in constant time.
  return crypto.subtle.verify("HMAC", key, mac, encoder.encode(`${parts[0]}.${parts[1]}`));
}

/** Constant-time password check: compare SHA-256 digests, never the raw strings. */
export async function passwordMatches(candidate: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || authConfigProblem()) return false;
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(candidate)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
