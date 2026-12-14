import Link from "next/link";
import { getSettings, listCategories, listMovies } from "@/lib/store";
import { AdSlot, MovieCard, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSettings();
  const categories = await listCategories();
  const [trending, latest, featured] = await Promise.all([
    listMovies({ publishedOnly: true, trending: true, sort: "views", limit: 18 }),
    listMovies({ publishedOnly: true, limit: 24 }),
    listMovies({ publishedOnly: true, featured: true, limit: 6 }),
  ]);
  const hero = featured.items[0] || trending.items[0] || latest.items[0];

  // A few genre sections like the reference layout (first nav categories with content)
  const genreSections: { name: string; slug: string; items: typeof latest.items }[] = [];
  for (const cat of categories.filter((c) => c.showInNav).slice(0, 8)) {
    const { items } = await listMovies({ publishedOnly: true, category: cat.slug, limit: 12 });
    if (items.length >= 2) genreSections.push({ name: cat.name, slug: cat.slug, items });
    if (genreSections.length >= 3) break;
  }

  return (
    <div className="pb-4">
      {hero && (
        <section
          className="relative mt-4 overflow-hidden rounded-2xl border border-[var(--line)]"
          style={{
            background: hero.backdrop
              ? `linear-gradient(90deg, rgba(11,15,23,.95) 30%, rgba(11,15,23,.35)), url("${hero.backdrop.replace(/"/g, "%22")}") center/cover`
              : "linear-gradient(120deg,#1a1033,#3b0a12 60%,#0b0f17)",
          }}
        >
          <div className="max-w-2xl p-6 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent2)]">
              {settings.tagline}
            </p>
            <h1 className="mt-2 text-2xl font-black leading-tight sm:text-4xl">{hero.title}</h1>
            <p className="mt-3 line-clamp-3 text-sm text-[var(--muted)]">{hero.synopsis}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`/movie/${hero.slug}`} className="btn">▶ Watch / Download</Link>
              <Link href="/browse" className="btn secondary">Browse all</Link>
            </div>
          </div>
        </section>
      )}

      <AdSlot code={settings.adHomeBanner} />

      {trending.items.length > 0 && (
        <>
          <SectionTitle href="/browse?sort=views">🔥 Trending</SectionTitle>
          <div className="rail">
            {trending.items.map((m) => <MovieCard key={m.id} movie={m} />)}
          </div>
        </>
      )}

      <SectionTitle href="/browse">Latest Updates</SectionTitle>
      {latest.items.length === 0 ? (
        <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
          No movies yet. Add your first movie from <Link href="/admin" className="font-bold text-[var(--accent2)]">Admin</Link>.
        </p>
      ) : (
        <div className="poster-grid">
          {latest.items.map((m) => <MovieCard key={m.id} movie={m} />)}
        </div>
      )}

      {genreSections.map((section) => (
        <section key={section.slug}>
          <SectionTitle href={`/genre/${section.slug}`}>{section.name}</SectionTitle>
          <div className="rail">
            {section.items.map((m) => <MovieCard key={m.id} movie={m} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
