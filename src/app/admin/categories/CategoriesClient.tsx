"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";
import DeleteButton from "../DeleteButton";

export default function CategoriesClient({ initial }: { initial: Category[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing ? { ...editing, name } : { name, sort: initial.length }),
    });
    setBusy(false);
    setName("");
    setEditing(null);
    router.refresh();
  }

  async function toggleNav(cat: Category) {
    await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cat, showInNav: !cat.showInNav }),
    });
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-2xl font-black">🗂️ Categories / Genres</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        These appear in the top genre menu and as sections on the home page.
      </p>
      <form onSubmit={save} className="mt-5 flex max-w-lg gap-2">
        <input
          className="input"
          placeholder={editing ? `Rename “${editing.name}”` : "New category name, e.g. Bangla Dubbed"}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <button className="btn" disabled={busy}>{editing ? "Save" : "➕ Add"}</button>
        {editing && (
          <button type="button" className="btn secondary" onClick={() => { setEditing(null); setName(""); }}>Cancel</button>
        )}
      </form>

      <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2">
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Slug</th><th>Order</th><th>In menu</th><th>Actions</th></tr></thead>
          <tbody>
            {initial.map((c) => (
              <tr key={c.id}>
                <td className="font-semibold">{c.name}</td>
                <td className="text-[var(--muted)]">/genre/{c.slug}</td>
                <td>{c.sort}</td>
                <td>
                  <button className="chip" onClick={() => toggleNav(c)}>
                    {c.showInNav ? "✅ Shown" : "🚫 Hidden"}
                  </button>
                </td>
                <td>
                  <div className="flex gap-1">
                    <button className="chip" onClick={() => { setEditing(c); setName(c.name); }}>Edit</button>
                    <DeleteButton url={`/api/admin/categories?id=${c.id}`} confirmText={`Delete category "${c.name}"?`} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
