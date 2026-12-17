import { ADMIN_HINT_COOKIE, ADMIN_HINT_MAX_AGE } from "@/lib/admin/hint";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/admin/session";
import { NextResponse, type NextRequest } from "next/server";

/**
 * First line of defence for /admin: send signed-out visitors to the login page
 * before anything renders. Every admin page and action checks again on its own
 * (lib/admin/auth.ts → requireAdmin).
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const signedIn = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  const response =
    signedIn || pathname === "/admin/login"
      ? NextResponse.next()
      : NextResponse.redirect(new URL(`/admin/login?next=${encodeURIComponent(pathname)}`, request.url));
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");

  // Show the "Admin" button on the public site in this browser (see lib/admin/hint.ts).
  if (signedIn && !request.cookies.has(ADMIN_HINT_COOKIE)) {
    response.cookies.set(ADMIN_HINT_COOKIE, "1", {
      path: "/",
      maxAge: ADMIN_HINT_MAX_AGE,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
