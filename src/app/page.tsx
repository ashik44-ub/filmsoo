import Link from "next/link";
import { getSettings, listCategories, listMovies } from "@/lib/store";
import { AdSlot, MovieCard, OttStrip, SectionTitle, Sidebar, SiteCategoryNav, SliderCard } from "@/components/ui";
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

  // Category rows like the reference: Bangla Movie / Hindi Movie /
  // Bangla Dubbed first (shown with >=1 title), then other genres (>=2).
  const rowName = (name: string) =>
    name === "Bangla" ? "Bangla Movie"
    : name === "Hindi" ? "Hindi Movie"
    : name === "Bangla Dubbed" ? "Bangali Dubbed"
    : name;
  const priority = ["bangla", "hindi", "bangla-dubbed"];
  const navCats = categories.filter((c) => c.showInNav);
  const orderedCats = [
    ...priority.map((slug) => navCats.find((c) => c.slug === slug)).filter(Boolean),
    ...navCats.filter((c) => !priority.includes(c.slug)),
  ] as typeof navCats;
  const genreSections: { name: string; slug: string; items: typeof latest.items }[] = [];
  for (const cat of orderedCats.slice(0, 10)) {
    const { items } = await listMovies({ publishedOnly: true, category: cat.slug, limit: 10 });
    const min = priority.includes(cat.slug) ? 1 : 2;
    if (items.length >= min) genreSections.push({ name: rowName(cat.name), slug: cat.slug, items });
    if (genreSections.length >= 4) break;
  }

  return (
    <>
    <SiteCategoryNav />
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
            className="inline-flex h-[42px] w-[310px] max-w-full items-center justify-center gap-2 rounded-md border border-green-200/80 bg-gradient-to-b from-[#35c759] via-[#1faa3d] to-[#0f7a28] px-6 text-[13px] font-bold uppercase tracking-[0.14em] text-white shadow-[0_0_14px_rgba(47,191,79,0.45)] transition hover:brightness-110"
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
                  className="inline-flex h-[62px] w-[230px] items-center justify-between gap-3 rounded-full border border-white/15 bg-black py-2 pl-2.5 pr-2 text-[16px] font-bold text-white shadow-[0_10px_30px_rgba(0,0,0,0.55)] transition hover:border-white/35"
                >
                  <span aria-hidden="true" className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#ff1a1a] shadow-[0_0_18px_rgba(255,26,26,0.75)]">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4" />
                    </svg>
                  </span>
                  See All
                  <span aria-hidden="true" className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-[#1c1c22] text-[18px] leading-none text-white">→</span>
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
    </>
  );
}