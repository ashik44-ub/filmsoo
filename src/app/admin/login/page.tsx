"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Login failed.");
    }
  }

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-7">
      <h1 className="text-2xl font-black">🛠️ Admin Login</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">Manage movies, categories, pages, ads and SEO.</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <label className="field" htmlFor="admin-email">Email</label>
          <input id="admin-email" className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="field" htmlFor="admin-password">Password</label>
          <input id="admin-password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Logging in…" : "Login"}</button>
      </form>
    </div>
  );
}
