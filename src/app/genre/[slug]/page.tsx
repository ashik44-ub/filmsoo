import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSettings, listCategories, listMovies } from "@/lib/store";
import { MovieCard, Pagination, SectionTitle, SiteCategoryNav } from "@/components/ui";

export const dynamic = "force-dynamic";
const PER_PAGE = 24;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [categories, settings] = await Promise.all([listCategories(), getSettings()]);
  const cat = categories.find((c) => c.slug === slug);
  return cat
    ? {
        title: `${cat.name} - ${settings.siteName}`,
        description: `Watch and download ${cat.name} movies and series in HD quality on ${settings.siteName}.`,
        alternates: { canonical: `/genre/${cat.slug}` },
      }
    : { title: settings.siteName };
}

export default async function GenrePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const categories = await listCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  let { items, total } = await listMovies({
    publishedOnly: true,
    category: slug,
    limit: PER_PAGE,
    skip: (page - 1) * PER_PAGE,
  });
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  if (safePage !== page && total > 0) {
    ({ items, total } = await listMovies({
      publishedOnly: true, category: slug,
      limit: PER_PAGE, skip: (safePage - 1) * PER_PAGE,
    }));
  }

  return (
    <div className="pb-4">
      <SiteCategoryNav />
      <SectionTitle>{cat.name}</SectionTitle>
      <p className="-mt-1 mb-4 text-sm text-[var(--muted)]">{total} titles</p>
      {items.length === 0 ? (
        <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
          Nothing here yet.
        </p>
      ) : (
        <div className="poster-grid">
          {items.map((m) => <MovieCard key={m.id} movie={m} showStory />)}
        </div>
      )}
      <Pagination page={safePage} totalPages={totalPages} base={`/genre/${slug}`} />
    </div>
  );
}
