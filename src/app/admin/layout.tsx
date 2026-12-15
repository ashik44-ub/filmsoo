import Link from "next/link";
import { isAdmin } from "@/lib/auth";
import { hasDb } from "@/lib/store";
import LogoutButton from "./LogoutButton";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await isAdmin();
  if (!admin) return <div className="py-10">{children}</div>;
  const links = [
    ["/admin", "📊 Dashboard"],
    ["/admin/movies", "🎬 Movies & Series"],
    ["/admin/movies/new", "➕ Add Movie"],
    ["/admin/categories", "🗂️ Categories"],
    ["/admin/ott", "📺 OTT Platforms"],
    ["/admin/pages", "📄 Pages"],
    ["/admin/settings", "⚙️ Settings, Ads & SEO"],
  ] as const;
  return (
    <div className="flex flex-col gap-4 py-4 sm:py-6 lg:flex-row lg:gap-6">
      <aside className="w-full shrink-0 lg:w-60">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
          <h2 className="mb-3 font-black">🛠️ Admin Panel</h2>
          <nav className="flex flex-wrap gap-1 lg:flex-col">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[var(--panel2)] lg:min-h-0">
                {label}
              </Link>
            ))}
            <Link href="/" className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-2 text-sm font-semibold hover:bg-[var(--panel2)] lg:min-h-0">
              🌐 View Site
            </Link>
            <LogoutButton />
          </nav>
          {!hasDb && (
            <p className="mt-4 rounded-lg bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-300">
              ⚠️ Demo mode: no database connected (MONGODB_URI not set). Changes work now but
              reset when the server restarts. Set MONGODB_URI to save permanently.
            </p>
          )}
        </div>
      </aside>
      <section className="min-w-0 flex-1">{children}</section>
    </div>
  );
}
