/** Public base URL of the site (no trailing slash). */
export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000");
  return raw.replace(/\/$/, "");
}

/** Only http(s) URLs are allowed for admin-entered links/images/embeds. */
export function safeUrl(value: unknown, maxLen = 2000): string {
  const v = String(value ?? "").trim().slice(0, maxLen);
  if (!v) return "";
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? v : "";
  } catch {
    return "";
  }
}

export function cap(value: unknown, maxLen: number): string {
  return String(value ?? "").slice(0, maxLen);
}
