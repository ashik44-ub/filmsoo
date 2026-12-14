import Link from "next/link";
import { getSettings, listCategories, listMovies } from "@/lib/store";
import { AdSlot, MovieCard, OttStrip, SectionTitle, Sidebar, SliderCard } from "@/components/ui";
import GenreCarousel, { CarouselSlot } from "@/components/GenreCarousel";

export const dynamic = "force-dynamic";

const GRID_5 = "grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5";
const GRID_4 = "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4";

export default async function HomePage() {
  const settings = await getSettings();
  const categories = await listCategories();
  const [trending, latest, featured] = await Promise.all([
    listMovies({ publishedOnly: true, trending: true, sort: "views", limit: 10 }),
    listMovies({ publishedOnly: true, limit: 12 }),
    listMovies({ publishedOnly: true, featured: true, limit: 2 }),
  ]);
  const sliderPool = [...featured.items, ...trending.items, ...latest.items];
  const slider = sliderPool.filter((m, i) => sliderPool.findIndex((x) => x.id === m.id) === i).slice(0, 2);

  // Genre sections like the reference layout (nav categories with content)
  const genreSections: { name: string; slug: string; items: typeof latest.items }[] = [];
  for (const cat of categories.filter((c) => c.showInNav).slice(0, 8)) {
    const { items } = await listMovies({ publishedOnly: true, category: cat.slug, limit: 10 });
    if (items.length >= 2) genreSections.push({ name: cat.name, slug: cat.slug, items });
    if (genreSections.length >= 3) break;
  }

  return (
    <div className="grid gap-10 pb-4 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <OttStrip />
        {slider.length > 0 && (
          <section className="pt-5">
            <h1 className="sr-only">{settings.siteName} — {settings.tagline}</h1>
            <div className="grid gap-4 sm:grid-cols-2">
              {slider.map((m) => <SliderCard key={m.id} movie={m} />)}
            </div>
            <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
              <span className="h-2 w-6 rounded-full bg-white" />
              <span className="h-2 w-2 rounded-full bg-white/30" />
              <span className="h-2 w-2 rounded-full bg-white/30" />
              <span className="h-2 w-2 rounded-full bg-white/30" />
              <span className="h-2 w-2 rounded-full bg-white/30" />
            </div>
          </section>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/browse"
            className="inline-flex w-[320px] max-w-full items-center justify-center gap-2 rounded-lg border border-emerald-300/70 bg-gradient-to-r from-green-600 to-emerald-500 px-6 py-3 text-[15px] font-extrabold uppercase tracking-wide text-white shadow-[0_0_0_2px_rgba(5,10,46,1),0_0_0_4px_rgba(34,197,94,0.55),0_6px_24px_rgba(22,163,74,0.45)] transition hover:brightness-110"
          >
            Latest Movies &amp; Series <span aria-hidden="true">➜</span>
          </Link>
        </div>

        <AdSlot code={settings.adHomeBanner} />

        {trending.items.length > 0 && (
          <section>
            <SectionTitle href="/browse?sort=views">Trending on {settings.siteName}</SectionTitle>
            <div className={GRID_5}>
              {trending.items.map((m) => <MovieCard key={m.id} movie={m} variant="trending" />)}
            </div>
          </section>
        )}

        <section>
          <SectionTitle href="/browse">
            All Movies &amp; Web Series
            {latest.total > 0 && <span className="text-base font-bold text-neutral-400">({latest.total})</span>}
          </SectionTitle>
          {latest.items.length === 0 ? (
            <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
              No movies yet. Add your first movie from <Link href="/admin" className="font-bold text-cyan-400">Admin</Link>.
            </p>
          ) : (
            <>
              <div className={GRID_4}>
                {latest.items.map((m) => <MovieCard key={m.id} movie={m} />)}
              </div>
              <div className="mt-6 text-center">
                <Link
                  href="/browse"
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black px-6 py-2.5 text-[15px] font-bold text-white transition hover:border-white/35"
                >
                  <span aria-hidden="true">🎬</span> See All
                  <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full border border-white/50 text-[11px] leading-none">→</span>
                </Link>
              </div>
            </>
          )}
        </section>

        {genreSections.map((section) => (
          <GenreCarousel key={section.slug} title={section.name} href={`/genre/${section.slug}`}>
            {section.items.map((m) => (
              <CarouselSlot key={m.id}>
                <MovieCard movie={m} />
              </CarouselSlot>
            ))}
          </GenreCarousel>
        ))}
      </div>

      <Sidebar />
    </div>
  );
}
