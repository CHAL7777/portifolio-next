/**
 * Dates in the admin are formatted on the server, in one fixed timezone, so the
 * markup is identical on server and client. Override with ADMIN_TIMEZONE.
 */
const timeZone = process.env.ADMIN_TIMEZONE || "Africa/Addis_Ababa";

const dateTime = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone });

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : dateTime.format(date);
}
