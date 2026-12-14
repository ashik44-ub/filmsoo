import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMovieBySlug, getSettings, incrementViews, getOttPlatformBySlug, listCategories, listMovies } from "@/lib/store";
import { fmtViews } from "@/lib/types";
import { AdSlot, EyeIcon, PosterArt, Sidebar, isPlaceholderArt } from "@/components/ui";
import { siteUrl } from "@/lib/site";
import SimilarCarousel from "@/components/SimilarCarousel";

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
      <h2 className="heading-glow rounded-full border border-yellow-400/70 px-6 py-2 text-center font-serif text-xl font-bold text-yellow-400">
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

  let similar = (await listMovies({ publishedOnly: true, category: movie.categories[0], limit: 13 })).items
    .filter((m) => m.id !== movie.id);
  if (similar.length < 12) {
    const more = (await listMovies({ publishedOnly: true, sort: "views", limit: 13 })).items
      .filter((m) => m.id !== movie.id && !similar.some((s) => s.id === m.id));
    similar = [...similar, ...more];
  }
  similar = similar.slice(0, 12);

  const shareUrl = encodeURIComponent(`${siteUrl()}/movie/${movie.slug}`);
  const shareText = encodeURIComponent(movie.title);
  const trailer = youtubeEmbed(movie.trailerUrl);
  const poster = movie.poster;
  const shotImages = (movie.screenshots?.length
    ? movie.screenshots
    : [movie.backdrop, movie.poster].filter((u) => u && !isPlaceholderArt(u))
  ).slice(0, 8);

  const shareBtn =
    "flex h-9 w-9 items-center justify-center text-[13px] font-extrabold text-white transition hover:brightness-125";

  return (
    <div className="detail-page -mx-4 bg-[#141414] px-4 pb-6">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0 pt-5">
          {/* Title panel */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0f2e35] via-[#10222e] to-[#0b1035] p-5 sm:p-7">
            <div className="flex flex-col gap-6 sm:flex-row">
              <div className="mx-auto w-[190px] shrink-0 rounded-xl bg-gradient-to-br from-red-600 via-fuchsia-600 to-blue-600 p-[2px] sm:mx-0">
                <PosterArt
                  src={poster}
                  title={movie.title}
                  eager
                  className="aspect-[2/3] w-full rounded-[10px] object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-[27px] font-extrabold leading-tight text-white">{movie.title}</h1>
                <span className="mt-3 block h-1 w-16 rounded bg-teal-400" aria-hidden="true" />
                <div className="mt-4 flex flex-wrap items-center gap-2.5 text-sm">
                  <span className="rounded-full border border-teal-400/70 bg-transparent px-3.5 py-1 font-semibold text-teal-200">
                    Release Date: {movie.year}
                  </span>
                  {movie.rating > 0 && <span className="font-bold text-yellow-400">★ {movie.rating.toFixed(1)}</span>}
                  {movie.duration && <span className="text-neutral-300">⏱ {movie.duration}</span>}
                  {movie.quality && <span className="font-semibold text-neutral-300">{movie.quality}</span>}
                  <span className="inline-flex items-center gap-1 text-neutral-400"><EyeIcon /> {fmtViews(movie.views)} views</span>
                </div>
                {(movie.categories.length > 0 || platform) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {platform && (
                      <Link
                        href={`/ott/${platform.slug}`}
                        className="rounded-full border px-3.5 py-1 text-xs font-bold text-white transition duration-300 hover:!bg-teal-600/60 hover:brightness-125"
                        style={{ borderColor: platform.color, background: `${platform.color}33` }}
                      >
                        📺 {platform.name}
                      </Link>
                    )}
                    {movie.categories.map((c) => (
                      <Link
                        key={c}
                        href={`/genre/${c}`}
                        className="rounded-full bg-[#8b0000] px-3.5 py-1 text-xs font-bold text-white transition duration-300 hover:bg-teal-600"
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

          {/* Info / Links tabs below the hero card, bottom-left */}
          <div className="mt-4 flex items-center gap-5 text-[15px] font-semibold">
            <span className="rounded-md bg-blue-600 px-5 py-1.5 text-white">Info</span>
            <a href="#download-links" className="text-neutral-300 transition hover:text-white">Links</a>
          </div>

          <AdSlot code={settings.adDetailBanner} />

          {/* Watch Online */}
          <section className="fade-slide-in mt-8 rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-300 to-yellow-400 p-px">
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
                      className="ken-burns h-full w-full object-cover opacity-70"
                    />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="play-pulse flex h-20 w-20 cursor-pointer items-center justify-center rounded-full bg-cyan-500 text-3xl text-white">
                        ▶
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>


          {shotImages.length > 0 && (
            <section className="mt-10">
              <div className="flex items-center gap-4">
                <span className="h-px flex-1 bg-gradient-to-r from-transparent to-cyan-400" aria-hidden="true" />
                <h2 className="flex items-center gap-2.5 rounded-full border border-white/25 bg-black px-6 py-2 text-center font-serif text-xl font-bold tracking-wide">
                  <span aria-hidden="true">📷</span>
                  <span><span className="text-[#ff2a2a]">S</span><span className="text-[#ff8a00]">C</span><span className="text-[#ffd400]">R</span><span className="text-[#2ee66b]">E</span><span className="text-[#00d4ff]">E</span><span className="text-[#4d7cff]">N</span><span className="text-[#b04dff]">S</span><span className="text-[#ff2a9c]">H</span><span className="text-[#ff2a2a]">O</span><span className="text-[#ff8a00]">T</span></span>
                  <span aria-hidden="true">📷</span>
                </h2>
                <span className="h-px flex-1 bg-gradient-to-l from-transparent to-yellow-400" aria-hidden="true" />
              </div>
              <div className="mt-5 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
                {shotImages.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={src}
                    alt={`${movie.title} screenshot ${i + 1}`}
                    loading="lazy"
                    className={`w-full object-cover ${
                      shotImages.length === 1
                        ? "col-span-2 aspect-video sm:col-span-3"
                        : i === 0 && shotImages.length > 2
                          ? "col-span-2 aspect-video sm:col-span-1 sm:row-span-2 sm:aspect-auto sm:h-full"
                          : "aspect-video"
                    }`}
                  />
                ))}
              </div>
            </section>
          )}

          {trailer && (
            <section className="mt-8">
              <PanelHeading>Trailer</PanelHeading>
              <div className="mt-5 aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                <iframe src={trailer} className="h-full w-full" allowFullScreen allow="autoplay; encrypted-media" title={`${movie.title} trailer`} />
              </div>
            </section>
          )}

          {/* Download links */}
          <section className="mt-10" id="download-links">
            <PanelHeading>↓ Download Links ↓</PanelHeading>
            {movie.downloads.length === 0 ? (
              <p className="mt-5 rounded-xl border border-white/10 bg-neutral-950 p-6 text-center text-neutral-400">
                Download links coming soon.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-white/10">
                {movie.downloads.map((d, i) => (
                  <div key={i} className="py-5 text-center">
                    {(d.note || movie.language) && (
                      <p className="font-serif text-[15px] font-bold text-yellow-400">( {d.note || movie.language} )</p>
                    )}
                    <p className="mt-1 text-lg font-extrabold text-white">
                      {d.label}
                      {d.size && <span className="text-red-500"> [ {d.size} ]</span>}
                    </p>
                    {d.url && d.url !== "#" ? (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noreferrer nofollow"
                        className="dl-btn mt-3 inline-flex h-9 w-[155px] items-center justify-center rounded-md bg-[#c80028] font-bold text-white"
                      >
                        Download Now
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

          {/* Share */}
          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-neutral-300">Shared 0</span>
            <a className="flex h-9 items-center gap-2 bg-[#1877f2] px-4 text-sm font-bold text-white transition hover:brightness-125" target="_blank" rel="noreferrer" aria-label="Share on Facebook"
               href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.5-1 1-1h2.5V2.5H14c-2.9 0-4 2.1-4 4v2H7.5V12H10v9.5h4V12h2.7l.4-3.5H14Z" /></svg>
              Facebook
            </a>
            <a className="flex h-9 items-center gap-2 bg-[#1da1f2] px-4 text-sm font-bold text-white transition hover:brightness-125" target="_blank" rel="noreferrer" aria-label="Share on Twitter"
               href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}>
              <span aria-hidden="true">𝕏</span> Twitter
            </a>
            <a className={`${shareBtn} bg-[#e60023]`} target="_blank" rel="noreferrer" aria-label="Share on Pinterest"
               href={`https://pinterest.com/pin/create/button/?url=${shareUrl}&description=${shareText}`}>P</a>
            <a className={`${shareBtn} bg-[#25d366]`} target="_blank" rel="noreferrer" aria-label="Share on WhatsApp"
               href={`https://wa.me/?text=${shareText}%20${shareUrl}`}><span className="text-[11px] font-extrabold tracking-tight">WA</span></a>
          </div>

          {similar.length > 0 && (
            <section className="mt-10">
              <h2 className="text-[17px] font-semibold text-white">Similar Titles</h2>
              <SimilarCarousel>
                {similar.map((m) => (
                  <Link
                    key={m.id}
                    href={`/movie/${m.slug}`}
                    className="group block w-[calc((100%-24px)/3)] shrink-0 overflow-hidden sm:w-[calc((100%-60px)/6)]"
                    title={m.title}
                  >
                    <PosterArt
                      src={m.poster}
                      title={m.title}
                      showTitle={false}
                      className="aspect-[2/3] w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </Link>
                ))}
              </SimilarCarousel>
            </section>
          )}

          <nav className="mt-6 text-[13px] text-white" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-cyan-400">Home</Link>
            {" ➜ "}
            <Link
              href={movie.type === "series" ? "/browse?type=series" : "/browse?type=movie"}
              className="transition hover:text-cyan-400"
            >
              {movie.type === "series" ? "TV Shows" : "Movies"}
            </Link>
            {" ➜ "}
            <span>{movie.title}</span>
          </nav>
        </article>

        <Sidebar popularOnly />
      </div>
    </div>
  );
}
