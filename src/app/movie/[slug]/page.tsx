import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMovieBySlug, getSettings, incrementViews, getOttPlatformBySlug, listCategories, listMovies } from "@/lib/store";
import { fmtViews } from "@/lib/types";
import { AdSlot, MovieCard, PosterArt, SectionTitle, Sidebar, isPlaceholderArt } from "@/components/ui";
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

function PanelHeading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-cyan-400" aria-hidden="true" />
      <h2 className="rounded-full border border-yellow-400/70 px-6 py-2 text-center font-serif text-xl font-bold text-yellow-400">
        {children}
      </h2>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-yellow-400" aria-hidden="true" />
    </div>
  );
}

export default async function MoviePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const movie = await getMovieBySlug(slug);
  if (!movie || movie.status !== "published") notFound();
  await incrementViews(slug);

  const [settings, categories, platform] = await Promise.all([
    getSettings(),
    listCategories(),
    movie.platform ? getOttPlatformBySlug(movie.platform) : Promise.resolve(null),
  ]);
  const catName = (s: string) => categories.find((c) => c.slug === s)?.name || s;

  let similar = (await listMovies({ publishedOnly: true, category: movie.categories[0], limit: 9 })).items
    .filter((m) => m.id !== movie.id);
  if (similar.length < 8) {
    const more = (await listMovies({ publishedOnly: true, sort: "views", limit: 9 })).items
      .filter((m) => m.id !== movie.id && !similar.some((s) => s.id === m.id));
    similar = [...similar, ...more];
  }
  similar = similar.slice(0, 4);

  const shareUrl = encodeURIComponent(`${siteUrl()}/movie/${movie.slug}`);
  const shareText = encodeURIComponent(movie.title);
  const trailer = youtubeEmbed(movie.trailerUrl);
  const poster = movie.poster;

  const shareBtn =
    "flex h-9 w-9 items-center justify-center text-[13px] font-extrabold text-white transition hover:brightness-125";

  return (
    <div className="detail-page -mx-4 bg-black px-4 pb-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0 pt-5">
          {/* Title panel */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0f2e35] via-[#10222e] to-[#0b1035] p-5 sm:p-7">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="mx-auto w-[190px] shrink-0 rounded-xl bg-gradient-to-b from-cyan-400 via-teal-400 to-purple-500 p-[2px] sm:mx-0">
                <PosterArt
                  src={poster}
                  title={movie.title}
                  eager
                  className="aspect-[2/3] w-full rounded-[10px] object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-extrabold leading-tight text-white sm:text-[28px]">{movie.title}</h1>
                <span className="mt-3 block h-1 w-16 rounded bg-teal-400" aria-hidden="true" />
                <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="rounded-full bg-white/10 px-3.5 py-1 font-semibold text-neutral-100">
                    Release Date: {movie.year}
                  </span>
                  {movie.rating > 0 && <span className="font-bold text-yellow-400">★ {movie.rating.toFixed(1)}</span>}
                  {movie.duration && <span className="text-neutral-300">⏱ {movie.duration}</span>}
                  {movie.quality && <span className="font-semibold text-neutral-300">{movie.quality}</span>}
                  <span className="text-neutral-400">👁 {fmtViews(movie.views)} views</span>
                </div>
                {(movie.categories.length > 0 || platform) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {platform && (
                      <Link
                        href={`/ott/${platform.slug}`}
                        className="rounded-full border px-3.5 py-1 text-xs font-bold text-white transition hover:brightness-150"
                        style={{ borderColor: platform.color, background: `${platform.color}33` }}
                      >
                        📺 {platform.name}
                      </Link>
                    )}
                    {movie.categories.map((c) => (
                      <Link
                        key={c}
                        href={`/genre/${c}`}
                        className="rounded-full bg-red-600 px-3.5 py-1 text-xs font-bold text-white transition hover:bg-red-500"
                      >
                        {catName(c)}
                      </Link>
                    ))}
                  </div>
                )}
                {movie.synopsis && (
                  <>
                    <h2 className="mt-6 font-bold text-white">Storyline</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-neutral-300">{movie.synopsis}</p>
                  </>
                )}
                {movie.director && (
                  <p className="mt-4 text-sm text-neutral-300"><b className="text-white">Director:</b> {movie.director}</p>
                )}
                {movie.cast && (
                  <p className="mt-1 text-sm text-neutral-300"><b className="text-white">Cast:</b> {movie.cast}</p>
                )}
              </div>
            </div>
          </div>

          <AdSlot code={settings.adDetailBanner} />

          {/* Watch Online */}
          <section className="mt-8 rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-300 to-yellow-400 p-px">
            <div className="rounded-2xl bg-black p-5 sm:p-6">
              <PanelHeading>▶ Watch Online</PanelHeading>
              <div className="relative mt-5 aspect-video w-full overflow-hidden rounded-xl bg-neutral-950">
                {movie.watchUrl ? (
                  <iframe
                    src={movie.watchUrl}
                    className="h-full w-full"
                    allowFullScreen
                    allow="autoplay; encrypted-media"
                    title={`Watch ${movie.title}`}
                  />
                ) : (
                  <>
                    <PosterArt
                      src={isPlaceholderArt(movie.backdrop) ? poster : movie.backdrop}
                      title={movie.title}
                      showTitle={false}
                      className="h-full w-full object-cover opacity-70"
                    />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cyan-500 text-3xl text-white shadow-[0_0_32px_rgba(34,211,238,0.65)]">
                        ▶
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>

          {trailer && (
            <section className="mt-8">
              <PanelHeading>Trailer</PanelHeading>
              <div className="mt-5 aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                <iframe src={trailer} className="h-full w-full" allowFullScreen allow="autoplay; encrypted-media" title={`${movie.title} trailer`} />
              </div>
            </section>
          )}

          {/* Download links */}
          <section className="mt-10">
            <PanelHeading>↓ Download Links ↓</PanelHeading>
            {movie.downloads.length === 0 ? (
              <p className="mt-5 rounded-xl border border-white/10 bg-neutral-950 p-6 text-center text-neutral-400">
                Download links coming soon.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-white/10">
                {movie.downloads.map((d, i) => (
                  <div key={i} className="py-5 text-center">
                    {d.note && <p className="font-serif text-[15px] font-bold text-yellow-400">( {d.note} )</p>}
                    <p className="mt-1 text-lg font-extrabold text-white">
                      {d.label}
                      {d.size && <span className="text-red-500"> [ {d.size} ]</span>}
                    </p>
                    {d.url && d.url !== "#" ? (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noreferrer nofollow"
                        className="mt-3 inline-flex items-center gap-2 rounded-md bg-red-600 px-6 py-2.5 font-bold text-white transition hover:bg-red-500"
                      >
                        ⬇ Download Now
                      </a>
                    ) : (
                      <span className="mt-3 inline-block rounded-md bg-neutral-800 px-5 py-2 text-sm font-semibold text-neutral-300">
                        Uploading Soon
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Share + breadcrumb */}
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-neutral-300">Shared</span>
            <a className={`${shareBtn} bg-[#1877f2]`} target="_blank" rel="noreferrer" aria-label="Share on Facebook"
               href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}>f</a>
            <a className={`${shareBtn} bg-[#1da1f2]`} target="_blank" rel="noreferrer" aria-label="Share on Twitter"
               href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}>𝕏</a>
            <a className={`${shareBtn} bg-[#e60023]`} target="_blank" rel="noreferrer" aria-label="Share on Pinterest"
               href={`https://pinterest.com/pin/create/button/?url=${shareUrl}&description=${shareText}`}>P</a>
            <a className={`${shareBtn} bg-[#25d366]`} target="_blank" rel="noreferrer" aria-label="Share on WhatsApp"
               href={`https://wa.me/?text=${shareText}%20${shareUrl}`}><span className="text-[11px] font-extrabold tracking-tight">WA</span></a>
            <a className={`${shareBtn} bg-[#229ed9]`} target="_blank" rel="noreferrer" aria-label="Share on Telegram"
               href={`https://t.me/share/url?url=${shareUrl}&text=${shareText}`}>✈</a>
          </div>
          <nav className="mt-4 text-[13px] text-neutral-500" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-cyan-400">Home</Link>
            {" › "}
            <Link
              href={movie.type === "series" ? "/browse?type=series" : "/browse?type=movie"}
              className="transition hover:text-cyan-400"
            >
              {movie.type === "series" ? "TV Shows" : "Movies"}
            </Link>
            {" › "}
            <span className="text-neutral-300">{movie.title}</span>
          </nav>

          {similar.length > 0 && (
            <section>
              <SectionTitle>Similar Titles</SectionTitle>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {similar.map((m) => <MovieCard key={m.id} movie={m} />)}
              </div>
            </section>
          )}
        </article>

        <Sidebar />
      </div>
    </div>
  );
}
