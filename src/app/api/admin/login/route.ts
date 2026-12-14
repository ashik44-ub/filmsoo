import { NextResponse } from "next/server";
import { checkCredentials, clearLoginFailures, loginBlocked, recordLoginFailure, setAdminCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email || "");
  const password = String(body?.password || "");
  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  if (loginBlocked(ip)) {
    return NextResponse.json(
      { error: "Too many failed attempts. Try again in 15 minutes." },
      { status: 429 }
    );
  }
  if (!checkCredentials(email, password)) {
    recordLoginFailure(ip);
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }
  clearLoginFailures(ip);
  await setAdminCookie(email);
  return NextResponse.json({ ok: true });
}
