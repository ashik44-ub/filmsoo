"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Page } from "@/lib/types";
import DeleteButton from "../DeleteButton";

export default function PagesClient({ initial }: { initial: Page[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Partial<Page> | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    await fetch("/api/admin/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    setBusy(false);
    setEditing(null);
    router.refresh();
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-black">📄 Pages</h1>
        <button
          className="btn small ml-auto"
          onClick={() => setEditing({ title: "", slug: "", content: "", showInFooter: true })}
        >
          ➕ New Page
        </button>
      </div>
      <p className="mt-1 text-sm text-[var(--muted)]">About, DMCA, Contact and any static page. Shown in the footer when enabled.</p>

      {editing && (
        <form onSubmit={save} className="mt-5 space-y-4 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field">Title *</label>
              <input className="input" value={editing.title || ""} required
                onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
            </div>
            <div>
              <label className="field">Slug (blank = auto)</label>
              <input className="input" value={editing.slug || ""}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="field">Content (plain text or HTML)</label>
            <textarea className="input" rows={8} value={editing.content || ""}
              onChange={(e) => setEditing({ ...editing, content: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={editing.showInFooter !== false}
              onChange={(e) => setEditing({ ...editing, showInFooter: e.target.checked })} />
            Show in footer
          </label>
          <div className="flex gap-2">
            <button className="btn" disabled={busy}>{busy ? "Saving…" : "💾 Save page"}</button>
            <button type="button" className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2">
        <table className="admin-table">
          <thead><tr><th>Title</th><th>URL</th><th>Footer</th><th>Actions</th></tr></thead>
          <tbody>
            {initial.map((p) => (
              <tr key={p.id}>
                <td className="font-semibold">{p.title}</td>
                <td className="text-[var(--muted)]">/page/{p.slug}</td>
                <td>{p.showInFooter ? "✅" : "—"}</td>
                <td>
                  <div className="flex gap-1">
                    <button className="chip" onClick={() => setEditing(p)}>Edit</button>
                    <DeleteButton url={`/api/admin/pages?id=${p.id}`} confirmText={`Delete page "${p.title}"?`} />
                  </div>
                </td>
              </tr>
            ))}
            {initial.length === 0 && <tr><td colSpan={4} className="text-[var(--muted)]">No pages yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
