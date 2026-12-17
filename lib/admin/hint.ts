/**
 * A plain, readable cookie that only tells the public site to show the
 * "Admin" button in this browser. It grants nothing: access is decided by the
 * signed, httpOnly session cookie. Set by proxy.ts while you're signed in,
 * removed on sign-out, and kept for a year so the button still leads you to the
 * login page after a session expires.
 */
export const ADMIN_HINT_COOKIE = "portfolio_admin_hint";
export const ADMIN_HINT_MAX_AGE = 60 * 60 * 24 * 365;
