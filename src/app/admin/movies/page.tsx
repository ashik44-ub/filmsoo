import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { listMovies } from "@/lib/store";
import { fmtViews } from "@/lib/types";
import DeleteButton from "../DeleteButton";

export const dynamic = "force-dynamic";

export default async function AdminMoviesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const sp = await searchParams;
  const { items, total } = await listMovies({ search: sp.q, limit: 200 });
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-black">Movies & Series ({total})</h1>
        <Link href="/admin/movies/new" className="btn small ml-auto">➕ Add Movie</Link>
      </div>
      <form className="mt-4 flex max-w-md">
        <input name="q" defaultValue={sp.q || ""} placeholder="Search titles…" className="input !rounded-r-none" />
        <button className="btn !rounded-l-none" type="submit">Search</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-2">
        <table className="admin-table">
          <thead>
            <tr><th>Poster</th><th>Title</th><th>Type</th><th>Quality</th><th>Status</th><th>Views</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id}>
                <td>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.poster || "https://placehold.co/80x120/182034/94a3b8/png?text=?"} alt="" className="h-14 w-10 rounded object-cover" />
                </td>
                <td className="max-w-sm">
                  <div className="font-semibold">{m.title}</div>
                  <div className="text-xs text-[var(--muted)]">/movie/{m.slug}</div>
                </td>
                <td>{m.type}</td>
                <td className="text-xs">{m.quality}</td>
                <td>{m.status === "published" ? "✅ Published" : "📝 Draft"}</td>
                <td>{fmtViews(m.views)}</td>
                <td>
                  <div className="flex gap-1">
                    <Link className="chip" href={`/admin/movies/${m.id}`}>Edit</Link>
                    <Link className="chip" href={`/movie/${m.slug}`} target="_blank">View</Link>
                    <DeleteButton url={`/api/admin/movies?id=${m.id}`} label="Delete" confirmText={`Delete "${m.title}"?`} />
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={7} className="text-[var(--muted)]">No movies found.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
