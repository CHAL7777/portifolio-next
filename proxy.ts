import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { NextResponse, type NextRequest } from "next/server";

/**
 * First line of defence for /admin: send signed-out visitors to the login page
 * before anything renders. Every admin page and action checks again on its own
 * (lib/admin/auth.ts → requireAdmin).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn =
    pathname === "/admin/login" || (await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value));

  const response = signedIn
    ? NextResponse.next()
    : NextResponse.redirect(new URL(`/admin/login?next=${encodeURIComponent(pathname)}`, request.url));
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
