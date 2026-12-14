import type { Metadata } from "next";
import { getSettings, listMovies } from "@/lib/store";
import { MovieCard, Pagination, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const settings = await getSettings();
  const q = (sp.q || "").trim();
  return {
    title: q ? `Search: ${q} - ${settings.siteName}` : `Search - ${settings.siteName}`,
    robots: { index: false, follow: true },
    alternates: { canonical: "/search" },
  };
}
const PER_PAGE = 24;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  let { items, total } = q
    ? await listMovies({ publishedOnly: true, search: q, limit: PER_PAGE, skip: (page - 1) * PER_PAGE })
    : { items: [], total: 0 };
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  if (q && safePage !== page && total > 0) {
    ({ items, total } = await listMovies({
      publishedOnly: true, search: q, limit: PER_PAGE, skip: (safePage - 1) * PER_PAGE,
    }));
  }

  return (
    <div className="pb-4">
      <SectionTitle>Search{q ? `: ${q}` : ""}</SectionTitle>
      <form action="/search" className="mb-5 flex max-w-xl">
        <input name="q" defaultValue={q} placeholder="Search movies & series…" className="input !rounded-r-none" aria-label="Search" />
        <button className="btn !rounded-l-none" type="submit">Search</button>
      </form>
      {q && <p className="mb-4 text-sm text-[var(--muted)]">{total} result{total === 1 ? "" : "s"} found</p>}
      {q && items.length === 0 ? (
        <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
          No results for “{q}”. Try another title.
        </p>
      ) : (
        <div className="poster-grid">
          {items.map((m) => <MovieCard key={m.id} movie={m} showStory />)}
        </div>
      )}
      <Pagination page={safePage} totalPages={totalPages} base={`/search?q=${encodeURIComponent(q)}`} />
    </div>
  );
}
