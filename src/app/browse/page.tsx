import Link from "next/link";
import { listCategories, listMovies } from "@/lib/store";
import { MovieCard, Pagination, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";
const PER_PAGE = 24;

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; sort?: string; page?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const type = sp.type === "series" || sp.type === "movie" ? sp.type : undefined;
  const sort = sp.sort === "views" || sp.sort === "rating" ? sp.sort : "latest";
  const categories = await listCategories();

  const { items, total } = await listMovies({
    publishedOnly: true,
    type,
    category: sp.category,
    sort,
    limit: PER_PAGE,
    skip: (page - 1) * PER_PAGE,
  });
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const title = type === "series" ? "TV Shows" : type === "movie" ? "Movies" : sort === "views" ? "Trending" : "Browse All";
  const base = `/browse?${new URLSearchParams({
    ...(type ? { type } : {}),
    ...(sp.category ? { category: sp.category } : {}),
    ...(sort !== "latest" ? { sort } : {}),
  }).toString()}`;

  return (
    <div className="pb-4">
      <SectionTitle>{title}</SectionTitle>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link className="chip" href="/browse">All</Link>
        <Link className="chip" href="/browse?type=movie">Movies</Link>
        <Link className="chip" href="/browse?type=series">TV Shows</Link>
        <Link className="chip" href="/browse?sort=views">Most Viewed</Link>
        <Link className="chip" href="/browse?sort=rating">Top Rated</Link>
        {categories.slice(0, 8).map((c) => (
          <Link key={c.id} className="chip" href={`/genre/${c.slug}`}>{c.name}</Link>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">Nothing here yet.</p>
      ) : (
        <div className="poster-grid">
          {items.map((m) => <MovieCard key={m.id} movie={m} showStory />)}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} base={base} />
    </div>
  );
}
