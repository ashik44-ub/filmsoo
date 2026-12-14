import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

// Minimal HS256 JWT for the single-admin session (no extra dependency).
const COOKIE = "filmsoo_admin";

function secret(): string {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  // Never sign/verify with a known default secret in production.
  return process.env.NODE_ENV === "production" ? "" : "dev-secret-change-me";
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export function signToken(email: string): string {
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({ sub: email, role: "admin", exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 })
  );
  const sig = createHmac("sha256", secret()).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}

export function verifyToken(token: string | undefined): boolean {
  if (!token || !secret()) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [header, payload, sig] = parts;
  const expected = createHmac("sha256", secret()).update(`${header}.${payload}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.role === "admin" && data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE)?.value);
}

export async function setAdminCookie(email: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, signToken(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAdminCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

export function checkCredentials(email: string, password: string): boolean {
  const prod = process.env.NODE_ENV === "production";
  const adminEmail = (process.env.ADMIN_EMAIL || (prod ? "" : "admin@example.com")).toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || (prod ? "" : "change-me-please");
  if (!adminEmail || !adminPassword) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(adminPassword);
  const passOk = a.length === b.length && timingSafeEqual(a, b);
  return email.trim().toLowerCase() === adminEmail && passOk;
}

// Simple per-IP login throttle (best-effort on serverless).
const attempts = new Map<string, { count: number; resetAt: number }>();
export function loginBlocked(ip: string): boolean {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || rec.resetAt < now) return false;
  return rec.count >= 10;
}
export function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || rec.resetAt < now) attempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
  else rec.count += 1;
}
export function clearLoginFailures(ip: string): void {
  attempts.delete(ip);
}
