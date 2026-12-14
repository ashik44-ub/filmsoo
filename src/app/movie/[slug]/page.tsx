import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMovieBySlug, getSettings, incrementViews, listCategories, listMovies } from "@/lib/store";
import { fmtViews } from "@/lib/types";
import { AdSlot, MovieCard, SectionTitle } from "@/components/ui";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function youtubeEmbed(url: string): string {
  if (!url) return "";
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : url;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [movie, settings] = await Promise.all([getMovieBySlug(slug), getSettings()]);
  if (!movie) return { title: settings.siteName };
  return {
    title: `${movie.title} - ${settings.siteName}`,
    description: movie.synopsis?.slice(0, 160) || settings.seoDescription,
    alternates: { canonical: `/movie/${movie.slug}` },
    openGraph: {
      title: movie.title,
      description: movie.synopsis?.slice(0, 160),
      images: movie.poster ? [movie.poster] : undefined,
      type: "video.movie",
      url: `/movie/${movie.slug}`,
    },
    twitter: {
      card: movie.poster ? "summary_large_image" : "summary",
      title: movie.title,
      description: movie.synopsis?.slice(0, 160),
      images: movie.poster ? [movie.poster] : undefined,
    },
  };
}

export default async function MoviePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const movie = await getMovieBySlug(slug);
  if (!movie || movie.status !== "published") notFound();
  await incrementViews(slug);

  const [settings, categories] = await Promise.all([getSettings(), listCategories()]);
  const catName = (s: string) => categories.find((c) => c.slug === s)?.name || s;

  let similar = (await listMovies({ publishedOnly: true, category: movie.categories[0], limit: 13 })).items
    .filter((m) => m.id !== movie.id);
  if (similar.length < 6) {
    const more = (await listMovies({ publishedOnly: true, sort: "views", limit: 13 })).items
      .filter((m) => m.id !== movie.id && !similar.some((s) => s.id === m.id));
    similar = [...similar, ...more];
  }
  similar = similar.slice(0, 12);

  const shareUrl = encodeURIComponent(`${siteUrl()}/movie/${movie.slug}`);
  const shareText = encodeURIComponent(movie.title);
  const trailer = youtubeEmbed(movie.trailerUrl);

  return (
    <article className="pb-4">
      <nav className="mt-4 text-xs text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--accent2)]">Home</Link>
        {" > "}
        <Link href={movie.type === "series" ? "/browse?type=series" : "/browse?type=movie"} className="hover:text-[var(--accent2)]">
          {movie.type === "series" ? "TV Shows" : "Movies"}
        </Link>
        {" > "}
        <span className="text-[var(--text)]">{movie.title}</span>
      </nav>

      <div
        className="mt-3 overflow-hidden rounded-2xl border border-[var(--line)]"
        style={{
          background: movie.backdrop
            ? `linear-gradient(180deg, rgba(11,15,23,.55), rgba(11,15,23,.97) 70%), url("${movie.backdrop.replace(/"/g, "%22")}") center/cover`
            : "var(--panel)",
        }}
      >
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:p-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={movie.poster || "https://placehold.co/400x600/182034/94a3b8/png?text=No+Poster"}
            alt={movie.title}
            width={400}
            height={600}
            className="w-44 shrink-0 self-center rounded-xl border border-[var(--line)] sm:self-start"
          />
          <div className="min-w-0">
            <h1 className="text-xl font-black leading-tight sm:text-3xl">{movie.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
              {movie.rating > 0 && <span className="font-bold text-[var(--accent2)]">★ {movie.rating.toFixed(1)}</span>}
              <span>{movie.year}</span>
              {movie.duration && <span>⏱ {movie.duration}</span>}
              {movie.quality && <span className="chip !text-[var(--accent2)]">{movie.quality}</span>}
              <span>👁 {fmtViews(movie.views)} views</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {movie.categories.map((c) => (
                <Link key={c} href={`/genre/${c}`} className="chip">{catName(c)}</Link>
              ))}
            </div>
            {movie.synopsis && (
              <>
                <h2 className="mt-5 font-bold">Storyline</h2>
                <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{movie.synopsis}</p>
              </>
            )}
            {movie.director && <p className="mt-3 text-sm"><b>Director:</b> <span className="text-[var(--muted)]">{movie.director}</span></p>}
            {movie.cast && <p className="mt-1 text-sm"><b>Cast:</b> <span className="text-[var(--muted)]">{movie.cast}</span></p>}
            <div className="mt-4 flex gap-2 text-sm">
              <a className="chip" target="_blank" rel="noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}>Share on Facebook</a>
              <a className="chip" target="_blank" rel="noreferrer" href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}>Share on Twitter</a>
              <a className="chip" target="_blank" rel="noreferrer" href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`}>Telegram</a>
            </div>
          </div>
        </div>
      </div>

      <AdSlot code={settings.adDetailBanner} />

      {movie.watchUrl && (
        <>
          <SectionTitle>▶ Watch Online</SectionTitle>
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-[var(--line)] bg-black">
            <iframe src={movie.watchUrl} className="h-full w-full" allowFullScreen allow="autoplay; encrypted-media" title={`Watch ${movie.title}`} />
          </div>
        </>
      )}

      {trailer && (
        <>
          <SectionTitle>Trailer</SectionTitle>
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-[var(--line)] bg-black">
            <iframe src={trailer} className="h-full w-full" allowFullScreen allow="autoplay; encrypted-media" title={`${movie.title} trailer`} />
          </div>
        </>
      )}

      <SectionTitle>↓ Download Links ↓</SectionTitle>
      {movie.downloads.length === 0 ? (
        <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-6 text-center text-[var(--muted)]">
          Download links coming soon.
        </p>
      ) : (
        <table className="dl">
          <tbody>
            {movie.downloads.map((d, i) => (
              <tr key={i}>
                <td>
                  {d.note && <div className="text-sm font-semibold">( {d.note} )</div>}
                  <div className="text-lg font-black">
                    {d.label} {d.size && <span className="text-[var(--accent2)]">[ {d.size} ]</span>}
                  </div>
                  {d.url && d.url !== "#" ? (
                    <a href={d.url} target="_blank" rel="noreferrer nofollow" className="btn small mt-2">
                      ⬇ Download {d.label}
                    </a>
                  ) : (
                    <span className="chip mt-2 inline-block">Uploading Soon</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {similar.length > 0 && (
        <>
          <SectionTitle>Similar Titles</SectionTitle>
          <div className="poster-grid">
            {similar.map((m) => <MovieCard key={m.id} movie={m} />)}
          </div>
        </>
      )}
    </article>
  );
}
