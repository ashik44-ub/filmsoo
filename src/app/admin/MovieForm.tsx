"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, DownloadLink, Movie, OttPlatform } from "@/lib/types";

const empty: Partial<Movie> = {
  title: "", slug: "", type: "movie", poster: "", backdrop: "",
  year: new Date().getFullYear(), rating: 0, duration: "", quality: "HD",
  language: "", platform: "", categories: [], synopsis: "", director: "", cast: "",
  trailerUrl: "", watchUrl: "", screenshots: [],
  downloads: [
    { label: "1080p", note: "", size: "", url: "" },
    { label: "720p", note: "", size: "", url: "" },
    { label: "480p", note: "", size: "", url: "" },
  ],
  featured: false, trending: false, status: "published", views: 0,
};

export default function MovieForm({ initial, categories, platforms = [] }: { initial?: Movie; categories: Category[]; platforms?: OttPlatform[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Partial<Movie>>({ ...empty, ...initial });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const set = (key: keyof Movie, value: unknown) => setForm((f) => ({ ...f, [key]: value }));
  const downloads: DownloadLink[] = form.downloads || [];
  const setDownload = (i: number, key: keyof DownloadLink, value: string) =>
    set("downloads", downloads.map((d, j) => (j === i ? { ...d, [key]: value } : d)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/movies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (res.ok) {
      router.push("/admin/movies");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || "Save failed.");
    }
  }

  const text = (label: string, key: keyof Movie, placeholder = "") => (
    <div>
      <label className="field">{label}</label>
      <input className="input" value={String(form[key] ?? "")} placeholder={placeholder}
        onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{text("Title *", "title", "e.g. Movie Name (2026) Bangla Dubbed WEB-DL 1080p – 720p – 480p")}</div>
        {text("Slug (blank = auto from title)", "slug")}
        <div>
          <label className="field">Type</label>
          <select className="input" value={form.type} onChange={(e) => set("type", e.target.value)}>
            <option value="movie">Movie</option>
            <option value="series">Series / TV Show</option>
          </select>
        </div>
        {text("Poster image URL", "poster", "https://…/poster.jpg")}
        {text("Backdrop image URL (optional)", "backdrop")}
        <div>
          <label className="field">Year</label>
          <input className="input" type="number" value={form.year || ""} onChange={(e) => set("year", Number(e.target.value))} />
        </div>
        <div>
          <label className="field">Rating (0–10, 0 = unrated)</label>
          <input className="input" type="number" step="0.1" min="0" max="10" value={form.rating ?? 0}
            onChange={(e) => set("rating", Number(e.target.value))} />
        </div>
        <div>
          <label className="field">Views</label>
          <input className="input" type="number" min="0" value={form.views ?? 0}
            onChange={(e) => set("views", Number(e.target.value))} />
        </div>
        {text("Duration / Episodes", "duration", "124 min  or  S01 E01-08")}
        {text("Quality badge", "quality", "HD [Bangla Dubbed]")}
        {text("Language", "language", "Bangla Dubbed")}
        <div>
          <label className="field">OTT Platform</label>
          <select className="input" value={form.platform || ""} onChange={(e) => set("platform", e.target.value)}>
            <option value="">None</option>
            {platforms.map((p) => (
              <option key={p.id} value={p.slug}>{p.name}</option>
            ))}
            {form.platform && !platforms.some((p) => p.slug === form.platform) && (
              <option value={form.platform}>{form.platform} (deleted platform)</option>
            )}
          </select>
        </div>
        {text("Director", "director")}
        <div className="sm:col-span-2">{text("Cast (comma separated)", "cast")}</div>
      </div>

      {form.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={form.poster} alt="Poster preview" className="w-32 rounded-lg border border-[var(--line)]" />
      )}

      <div>
        <label className="field">Categories / Genres</label>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const active = (form.categories || []).includes(c.slug);
            return (
              <button
                key={c.id}
                type="button"
                className="chip"
                style={active ? { background: "var(--accent)", color: "#fff", borderColor: "var(--accent)" } : undefined}
                onClick={() =>
                  set("categories", active
                    ? (form.categories || []).filter((s) => s !== c.slug)
                    : [...(form.categories || []), c.slug])
                }
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="field">Synopsis / Storyline</label>
        <textarea className="input" rows={4} value={form.synopsis || ""} onChange={(e) => set("synopsis", e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {text("Trailer URL (YouTube)", "trailerUrl")}
        {text("Watch Online embed URL", "watchUrl", "https://…/embed/…")}
      </div>

      <div>
        <label className="field">Screenshots (one image URL per line)</label>
        <textarea
          className="input"
          rows={4}
          placeholder={"https://…/shot1.jpg\nhttps://…/shot2.jpg"}
          value={(form.screenshots || []).join("\n")}
          onChange={(e) =>
            set("screenshots", e.target.value.split("\n").map((u) => u.trim()).filter(Boolean))
          }
        />
        <p className="mt-1 text-xs text-[var(--muted)]">
          Shown in the SCREENSHOT section on the movie page. Leave empty to use backdrop/poster.
        </p>
      </div>

      <fieldset className="min-w-0 rounded-xl border border-[var(--line)] p-3 sm:p-4">
        <legend className="px-2 font-bold">⬇ Download links (by quality)</legend>
        <div className="space-y-3">
          {downloads.map((d, i) => (
            <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[90px_1fr_110px_1fr_auto]">
              <input className="input" value={d.label} placeholder="1080p" onChange={(e) => setDownload(i, "label", e.target.value)} />
              <input className="input" value={d.note} placeholder="Note e.g. Bangla Dubbed ORG" onChange={(e) => setDownload(i, "note", e.target.value)} />
              <input className="input" value={d.size} placeholder="2.38 GB" onChange={(e) => setDownload(i, "size", e.target.value)} />
              <input className="input" value={d.url} placeholder="https://download-link…" onChange={(e) => setDownload(i, "url", e.target.value)} />
              <button type="button" className="btn secondary small" onClick={() => set("downloads", downloads.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn secondary small mt-3"
          onClick={() => set("downloads", [...downloads, { label: "", note: "", size: "", url: "" }])}
        >
          ➕ Add quality
        </button>
        <p className="mt-2 text-xs text-[var(--muted)]">Leave URL blank to show “Uploading Soon” for that quality.</p>
      </fieldset>

      <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={Boolean(form.trending)} onChange={(e) => set("trending", e.target.checked)} /> 🔥 Trending
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={Boolean(form.featured)} onChange={(e) => set("featured", e.target.checked)} /> ⭐ Featured (hero)
        </label>
        <label className="flex items-center gap-2">
          Status
          <select className="input !w-auto" value={form.status} onChange={(e) => set("status", e.target.value)}>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </label>
      </div>

      {msg && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : initial ? "💾 Save changes" : "➕ Publish movie"}</button>
    </form>
  );
}
