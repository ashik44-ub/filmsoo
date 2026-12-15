import type { Metadata } from "next";
import { getSettings, listMovies } from "@/lib/store";
import { MovieCard, Pagination, SectionTitle, SiteCategoryNav } from "@/components/ui";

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
      <SiteCategoryNav />
      <SectionTitle><span className="break-all">Search{q ? `: ${q}` : ""}</span></SectionTitle>
      <form action="/search" className="relative mb-5 max-w-xl">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search..."
          aria-label="Search"
          className="h-12 w-full rounded-full border border-white/10 bg-[#2a2a2a] pl-5 pr-[104px] text-base text-white placeholder:text-neutral-400 focus:border-cyan-400 focus:outline-none sm:h-11 sm:pr-24 sm:text-[15px]"
        />
        <button
          type="submit"
          className="absolute right-1 top-1/2 h-10 -translate-y-1/2 rounded-full bg-blue-600 px-4 text-sm font-bold text-white transition hover:bg-blue-500 sm:h-9 sm:px-5"
        >
          Search
        </button>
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
