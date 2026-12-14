"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Settings } from "@/lib/types";

export default function SettingsClient({ initial }: { initial: Settings }) {
  const router = useRouter();
  const [form, setForm] = useState<Settings>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const set = (key: keyof Settings, value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    setMsg(res.ok ? "✅ Settings saved. Refresh the site to see changes." : "❌ Save failed.");
    router.refresh();
  }

  const text = (label: string, key: keyof Settings, placeholder = "") => (
    <div>
      <label className="field">{label}</label>
      <input className="input" value={form[key]} placeholder={placeholder} onChange={(e) => set(key, e.target.value)} />
    </div>
  );
  const area = (label: string, key: keyof Settings, rows = 3, hint = "") => (
    <div>
      <label className="field">{label}</label>
      <textarea className="input font-mono !text-xs" rows={rows} value={form[key]}
        onChange={(e) => set(key, e.target.value)} placeholder="Paste code here…" />
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </div>
  );

  return (
    <form onSubmit={save} className="space-y-8">
      <div>
        <h1 className="text-2xl font-black">⚙️ Settings, Ads & SEO</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">Everything on the site is managed from here — no code changes needed.</p>
      </div>

      <fieldset className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
        <legend className="px-2 font-bold">🌐 Site</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {text("Site name", "siteName")}
          {text("Logo text", "logoText")}
          <div className="sm:col-span-2">{text("Tagline", "tagline")}</div>
          <div className="sm:col-span-2">
            <label className="field">Footer text</label>
            <textarea className="input" rows={2} value={form.footerText} onChange={(e) => set("footerText", e.target.value)} />
          </div>
          {text("Facebook URL", "socialFacebook")}
          {text("Twitter/X URL", "socialTwitter")}
          {text("Telegram URL", "socialTelegram")}
          {text("YouTube URL", "socialYoutube")}
        </div>
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
        <legend className="px-2 font-bold">💰 Ads (Adsterra)</legend>
        <p className="text-sm text-[var(--muted)]">
          Paste the ad codes from your Adsterra dashboard. They appear on the site immediately after saving.
        </p>
        {area("Popunder code (site-wide)", "adPopunder", 3, "Adsterra → Websites → Popunder → copy the script code.")}
        {area("Social Bar code (site-wide)", "adSocialBar", 3, "Adsterra → Social Bar code.")}
        {area("Header banner (below menu)", "adHeaderBanner", 3, "Banner / Native Banner code shown under the genre menu.")}
        {area("Home page banner (below hero)", "adHomeBanner")}
        {area("Movie page banner (above Watch/Download)", "adDetailBanner")}
        {area("Footer banner", "adFooterBanner")}
      </fieldset>

      <fieldset className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-5">
        <legend className="px-2 font-bold">🔎 SEO & Google Search Console</legend>
        {text("SEO title (browser tab / Google)", "seoTitle")}
        <div>
          <label className="field">SEO description</label>
          <textarea className="input" rows={2} value={form.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} />
        </div>
        {text("Google Search Console verification code", "googleVerification", "Paste only the content value from the meta tag")}
        <p className="-mt-2 text-xs text-[var(--muted)]">
          In Search Console choose “HTML tag”, copy the value inside content=&quot;…&quot; and paste it here.
          Sitemap is automatic at <b>/sitemap.xml</b> — submit that URL in Search Console → Sitemaps.
        </p>
        {area("Analytics code (Google Analytics etc., optional)", "analyticsCode", 3, "Paste the JS inside the script tags, or the full snippet's inner code.")}
      </fieldset>

      {msg && <p className="rounded-lg bg-emerald-500/10 p-3 text-sm">{msg}</p>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "💾 Save all settings"}</button>
    </form>
  );
}
