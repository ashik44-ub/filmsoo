"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OttPlatform } from "@/lib/types";
import DeleteButton from "../DeleteButton";

type Row = OttPlatform & { count: number };

const empty = { name: "", shortText: "", logoUrl: "", color: "#22d3ee", order: 0, visible: true };

export default function OttClient({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...empty, order: initial.length });
  const [editing, setEditing] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const set = (key: keyof typeof empty, value: unknown) =>
    setForm((f) => ({ ...f, [key]: value }));

  function startEdit(p: Row) {
    setEditing(p);
    setForm({
      name: p.name, shortText: p.shortText, logoUrl: p.logoUrl,
      color: p.color, order: p.order, visible: p.visible,
    });
    setMsg("");
  }

  function cancel() {
    setEditing(null);
    setForm({ ...empty, order: initial.length });
    setMsg("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch(editing ? `/api/admin/ott/${editing.id}` : "/api/admin/ott", {
      method: editing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...editing, ...form } : form),
    });
    setBusy(false);
    if (res.ok) {
      cancel();
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || "Save failed.");
    }
  }

  async function toggleVisible(p: Row) {
    await fetch(`/api/admin/ott/${p.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...p, visible: !p.visible }),
    });
    router.refresh();
  }

  const previewShort = form.shortText.trim() || form.name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div>
      <h1 className="text-2xl font-black">📺 OTT Platforms</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        These appear in the home page “Watch by OTT” strip. Each platform gets its own page
        (e.g. /ott/netflix) listing the movies/series you assign to it in the movie form.
      </p>

      <form onSubmit={save} className="mt-5 max-w-2xl rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
        <div className="flex items-start gap-4">
          <span
            className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full p-[2px]"
            style={{ background: `conic-gradient(from 210deg, ${form.color}, ${form.color}88, ${form.color})` }}
            aria-hidden="true"
          >
            {form.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.logoUrl} alt="" className="h-full w-full rounded-full object-cover" />
            ) : (
              <span className="flex h-full w-full items-center justify-center rounded-full bg-[#0b1035] text-base font-extrabold text-white">
                {previewShort}
              </span>
            )}
          </span>
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="field">Platform name *</label>
              <input className="input" placeholder="e.g. Netflix" value={form.name}
                onChange={(e) => set("name", e.target.value)} required />
            </div>
            <div>
              <label className="field">Short text (circle letter)</label>
              <input className="input" placeholder="N, P, D+, Z5…" maxLength={6} value={form.shortText}
                onChange={(e) => set("shortText", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="field">Logo image URL (optional, overrides letter)</label>
              <input className="input" placeholder="https://…/logo.png" value={form.logoUrl}
                onChange={(e) => set("logoUrl", e.target.value)} />
            </div>
            <div>
              <label className="field">Ring colour</label>
              <div className="flex items-center gap-2">
                <input type="color" className="h-10 w-12 shrink-0 cursor-pointer rounded border border-[var(--line)] bg-transparent"
                  value={/^#[0-9a-fA-F]{6}$/.test(form.color) ? form.color : "#22d3ee"}
                  onChange={(e) => set("color", e.target.value)} aria-label="Ring colour picker" />
                <input className="input" placeholder="#e50914" value={form.color}
                  onChange={(e) => set("color", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="field">Order (smaller = first)</label>
              <input className="input" type="number" value={form.order}
                onChange={(e) => set("order", Number(e.target.value))} />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.visible}
                onChange={(e) => set("visible", e.target.checked)} />
              Visible in “Watch by OTT” strip
            </label>
          </div>
        </div>
        {msg && <p className="mt-3 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{msg}</p>}
        <div className="mt-4 flex gap-2">
          <button className="btn" disabled={busy}>
            {busy ? "Saving…" : editing ? "💾 Save changes" : "➕ Add platform"}
          </button>
          {editing && (
            <button type="button" className="btn secondary" onClick={cancel}>Cancel</button>
          )}
        </div>
      </form>

      <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2">
        <table className="admin-table">
          <thead>
            <tr><th>Platform</th><th>Page</th><th>Titles</th><th>Order</th><th>Visible</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {initial.map((p) => (
              <tr key={p.id}>
                <td>
                  <span className="flex items-center gap-2.5">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full p-[2px]"
                      style={{ background: `conic-gradient(from 210deg, ${p.color}, ${p.color}88, ${p.color})` }}
                      aria-hidden="true"
                    >
                      {p.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.logoUrl} alt="" className="h-full w-full rounded-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#0b1035] text-xs font-extrabold text-white">
                          {p.shortText}
                        </span>
                      )}
                    </span>
                    <span className="font-semibold">{p.name}</span>
                  </span>
                </td>
                <td className="text-[var(--muted)]">/ott/{p.slug}</td>
                <td>{p.count}</td>
                <td>{p.order}</td>
                <td>
                  <button className="chip" onClick={() => toggleVisible(p)}>
                    {p.visible ? "✅ Shown" : "🚫 Hidden"}
                  </button>
                </td>
                <td>
                  <div className="flex gap-1">
                    <button className="chip" onClick={() => startEdit(p)}>Edit</button>
                    <DeleteButton
                      url={`/api/admin/ott/${p.id}`}
                      confirmText={`Delete OTT platform "${p.name}"? Movies assigned to it keep the slug but its page will be gone.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {initial.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-[var(--muted)]">No platforms yet — add one above.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
