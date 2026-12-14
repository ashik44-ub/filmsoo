import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOttPlatformBySlug, getSettings, listMovies } from "@/lib/store";
import { MovieCard, Pagination, SectionTitle, Sidebar, SiteCategoryNav } from "@/components/ui";

export const dynamic = "force-dynamic";
const PER_PAGE = 20;
const GRID_4 = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [platform, settings] = await Promise.all([getOttPlatformBySlug(slug), getSettings()]);
  return platform
    ? {
        title: `${platform.name} Movies & Series - ${settings.siteName}`,
        description: `Watch and download ${platform.name} movies and series in HD quality on ${settings.siteName}.`,
        alternates: { canonical: `/ott/${platform.slug}` },
      }
    : { title: settings.siteName };
}

export default async function OttPlatformPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const platform = await getOttPlatformBySlug(slug);
  if (!platform) notFound();

  let { items, total } = await listMovies({
    publishedOnly: true,
    platform: slug,
    limit: PER_PAGE,
    skip: (page - 1) * PER_PAGE,
  });
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  if (safePage !== page && total > 0) {
    ({ items, total } = await listMovies({
      publishedOnly: true, platform: slug,
      limit: PER_PAGE, skip: (safePage - 1) * PER_PAGE,
    }));
  }

  return (
    <>
    <SiteCategoryNav />
    <div className="grid gap-10 pb-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <div className="flex items-center gap-5 pt-7">
          <span className="h-px flex-1 bg-[#2a3a8f]" aria-hidden="true" />
          <h1 className="flex items-center gap-3.5 text-center text-3xl font-extrabold text-white sm:text-4xl">
            {platform.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={platform.logoUrl}
                alt={`${platform.name} logo`}
                className="h-14 w-14 shrink-0 rounded-full border-2 object-cover sm:h-16 sm:w-16"
                style={{ borderColor: platform.color }}
              />
            )}
            {platform.name}
          </h1>
          <span className="h-px flex-1 bg-[#2a3a8f]" aria-hidden="true" />
        </div>

        <SectionTitle>Recently added</SectionTitle>
        {items.length === 0 ? (
          <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
            No titles yet for {platform.name}.
          </p>
        ) : (
          <div className={GRID_4}>
            {items.map((m) => <MovieCard key={m.id} movie={m} />)}
          </div>
        )}
        <Pagination page={safePage} totalPages={totalPages} base={`/ott/${slug}`} />
      </div>
      <Sidebar />
    </div>
    </>
  );
}
