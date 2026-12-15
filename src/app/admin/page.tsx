import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { hasDb, listCategories, listMovies, listPages } from "@/lib/store";
import { fmtViews } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  if (!(await isAdmin())) redirect("/admin/login");
  const [{ items: movies, total }, { total: published }, categories, pages] = await Promise.all([
    listMovies({ limit: 500 }),
    listMovies({ publishedOnly: true, limit: 1 }),
    listCategories(),
    listPages(),
  ]);
  const drafts = total - published;
  const views = movies.reduce((sum, m) => sum + m.views, 0);
  const top = [...movies].sort((a, b) => b.views - a.views).slice(0, 8);

  const stats: [string, string | number][] = [
    ["🎬 Total titles", total],
    ["✅ Published", published],
    ["📝 Drafts", drafts],
    ["🗂️ Categories", categories.length],
    ["📄 Pages", pages.length],
    ["👁 Total views", fmtViews(views)],
  ];

  return (
    <div>
      <h1 className="text-2xl font-black">Dashboard</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {hasDb ? "Connected to MongoDB — changes are saved permanently." : "Demo mode (no database yet)."}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4">
            <div className="text-2xl font-black">{value}</div>
            <div className="mt-1 text-sm text-[var(--muted)]">{label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/admin/movies/new" className="btn">➕ Add Movie / Series</Link>
        <Link href="/admin/settings" className="btn secondary">⚙️ Ads & SEO Settings</Link>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-extrabold">Most viewed</h2>
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2">
        <table className="admin-table">
          <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Views</th><th></th></tr></thead>
          <tbody>
            {top.map((m) => (
              <tr key={m.id}>
                <td className="max-w-md truncate font-semibold">{m.title}</td>
                <td>{m.type}</td>
                <td>{m.status}</td>
                <td>{fmtViews(m.views)}</td>
                <td><Link className="chip" href={`/admin/movies/${m.id}`}>Edit</Link></td>
              </tr>
            ))}
            {top.length === 0 && <tr><td colSpan={5} className="text-[var(--muted)]">No movies yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
