import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMovieBySlug, getSettings, incrementViews, getOttPlatformBySlug, listCategories, listMovies } from "@/lib/store";
import { AdSlot, PosterArt, Sidebar, isPlaceholderArt } from "@/components/ui";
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

/** Watch Online heading: black pill, gradient border, cyan play disc,
 *  yellow serif text, cyan/yellow side lines. */
function WatchHeading() {
  return (
    <div className="flex items-center gap-2 sm:gap-4">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#01e5d0]" aria-hidden="true" />
      <h2
        className="flex h-[42px] w-[196px] shrink-0 items-center justify-center gap-2 rounded-[8px] border-2 border-transparent font-serif text-[19px] font-bold text-yellow-400 sm:h-[44px] sm:w-[210px] sm:gap-2.5 sm:text-[22px]"
        style={{
          background:
            "linear-gradient(#000,#000) padding-box, linear-gradient(90deg,#01e5d0,#ffe600) border-box",
        }}
      >
        <span aria-hidden="true" className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#01e5d0]">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="#000" aria-hidden="true" className="ml-0.5"><path d="M6 4.5v15l13-7.5Z" /></svg>
        </span>
        Watch Online
      </h2>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-yellow-400" aria-hidden="true" />
    </div>
  );
}

function CameraIcon() {
  return (
    <svg width="24" height="24" className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" viewBox="0 0 24 24" fill="none" stroke="#e5e5e5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

const SHOT_COLOURS = ["#ff2a2a", "#ff8a00", "#ffd400", "#2ee66b", "#00d4ff", "#4d7cff", "#b04dff", "#ff2a9c", "#ff2a2a", "#ff8a00"];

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

  return (
    <div className="detail-page -mx-4 bg-[#0a0a0a] px-4 pb-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_301px] lg:gap-8">
        <article className="min-w-0 pt-3">
          {/* Title panel: flush, subtle dark slate + teal bloom top-right */}
          <div
            className="rounded-[18px] p-5 sm:p-[25px]"
            style={{
              background:
                "radial-gradient(560px 300px at 92% -60px, #1c3a3c 0%, rgba(28,58,60,0) 70%), linear-gradient(135deg,#131926 0%,#12161d 55%,#10141c 100%)",
            }}
          >
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:gap-6 sm:text-left">
              <div
                className="detail-poster mx-auto h-[236px] w-[160px] shrink-0 rounded-[12px] p-[2px] sm:mx-0 sm:h-[280px] sm:w-[190px]"
                style={{
                  background:
                    "linear-gradient(135deg,#fd1a1b 0%,#fd1a1b 42%,#22a2ff 58%,#22a2ff 100%)",
                }}
              >
                <PosterArt
                  src={poster}
                  title={movie.title}
                  eager
                  className="h-full w-full rounded-[10px] object-cover"
                />
              </div>
              <div className="min-w-0 w-full flex-1">
                <h1 className="break-words text-[22px] font-extrabold leading-tight tracking-tight text-white sm:text-[28px]">{movie.title}</h1>
                <span className="mx-auto mt-3 block h-[3px] w-[55px] rounded bg-[#41c5b2] sm:mx-0" aria-hidden="true" />
                <div className="mt-4">
                  <span className="inline-flex h-[28px] items-center rounded-[6px] bg-gradient-to-r from-[#0f3d3a] to-[#14532d] px-3 text-[12px] font-semibold text-white">
                    Release Date: {movie.year}
                  </span>
                </div>
                {(movie.categories.length > 0 || platform) && (
                  <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                    {platform && (
                      <Link
                        href={`/ott/${platform.slug}`}
                        className="genre-pill inline-flex h-[34px] items-center rounded-full bg-[#a32323] px-3.5 text-[13px] font-semibold text-white sm:h-[28px]"
                      >
                        {platform.name}
                      </Link>
                    )}
                    {movie.categories.map((c) => (
                      <Link
                        key={c}
                        href={`/genre/${c}`}
                        className="genre-pill inline-flex h-[34px] items-center rounded-full bg-[#a32323] px-3.5 text-[13px] font-semibold text-white sm:h-[28px]"
                      >
                        {catName(c)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Info / Links tabs */}
          <div className="mt-4 flex items-center gap-5">
            <span className="flex h-[38px] w-[68px] items-center justify-center rounded-[4px] bg-[#3b80d8] text-[14px] font-semibold text-white sm:h-[32px] sm:w-[64px]">Info</span>
            <a href="#download-links" className="inline-flex min-h-[38px] items-center text-[14px] font-medium text-neutral-400 transition hover:text-white sm:min-h-0">Links</a>
          </div>

          {/* Storyline block (Info area, below tabs) */}
          {(movie.synopsis || movie.director || movie.cast) && (
            <div className="mt-5">
              {movie.synopsis && (
                <>
                  <h2 className="font-bold text-white">Storyline</h2>
                  <p className="mt-1.5 break-words text-[15px] leading-relaxed text-neutral-300 sm:text-sm">{movie.synopsis}</p>
                </>
              )}
              {movie.director && (
                <p className="mt-4 text-sm text-neutral-300"><b className="text-white">Director:</b> {movie.director}</p>
              )}
              {movie.cast && (
                <p className="mt-1 text-sm text-neutral-300"><b className="text-white">Cast:</b> {movie.cast}</p>
              )}
              {(movie.rating > 0 || movie.duration || movie.quality) && (
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-neutral-400">
                  {movie.rating > 0 && <span className="font-bold text-yellow-400">★ {movie.rating.toFixed(1)}</span>}
                  {movie.duration && <span>{movie.duration}</span>}
                  {movie.quality && <span className="font-semibold text-neutral-300">{movie.quality}</span>}
                </p>
              )}
            </div>
          )}

          <AdSlot code={settings.adDetailBanner} />

          {/* Watch Online */}
          <section
            className="fade-slide-in mt-8 rounded-[12px] p-px"
            style={{ background: "linear-gradient(90deg,#01e5d0,#ffe600)" }}
          >
            <div className="rounded-[12px] bg-black p-3 sm:p-4">
              <WatchHeading />
              <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-[8px] bg-neutral-950">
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
                      <span className="watch-play flex h-[60px] w-[60px] items-center justify-center rounded-full sm:h-[68px] sm:w-[68px]">
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="#000" aria-hidden="true" className="ml-1"><path d="M6 4.5v15l13-7.5Z" /></svg>
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>

          {shotImages.length > 0 && (
            <section className="mt-10">
              <h2
                className="mx-auto flex h-[48px] w-full max-w-[380px] items-center justify-center gap-2 rounded-full border-[3px] border-transparent bg-black px-2 font-serif text-[16px] font-bold sm:h-[52px] sm:gap-3 sm:text-[22px]"
                style={{
                  background:
                    "linear-gradient(#000,#000) padding-box, linear-gradient(90deg,#ff2a2a,#ff8a00,#ffd400,#2ee66b,#00d4ff,#4d7cff,#b04dff,#ff2a9c) border-box",
                }}
              >
                <CameraIcon />
                <span aria-label="Screenshot" className="tracking-[0.12em] sm:tracking-[0.18em]">
                  {"SCREENSHOT".split("").map((ch, i) => (
                    <span key={i} aria-hidden="true" style={{ color: SHOT_COLOURS[i] }}>{ch}</span>
                  ))}
                </span>
                <CameraIcon />
              </h2>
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
              <h2 className="text-center font-serif text-xl font-bold text-yellow-400">Trailer</h2>
              <div className="mt-4 aspect-video w-full overflow-hidden rounded-[8px] border border-white/10 bg-black">
                <iframe src={trailer} className="h-full w-full" allowFullScreen allow="autoplay; encrypted-media" title={`${movie.title} trailer`} />
              </div>
            </section>
          )}

          {/* Download links */}
          <section className="mt-10" id="download-links">
            <h2 className="text-center text-[20px] font-bold text-white">
              <span aria-hidden="true" className="mr-2 text-white">↓</span>
              Download Links
              <span aria-hidden="true" className="ml-2 text-red-500">↓</span>
            </h2>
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
                    <p className="mt-1 break-words text-lg font-extrabold text-white">
                      {d.label}
                      {d.size && <span className="text-red-500"> [ {d.size} ]</span>}
                    </p>
                    {d.url && d.url !== "#" ? (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noreferrer nofollow"
                        className="dl-btn mt-3 inline-flex h-[46px] w-full max-w-[300px] items-center justify-center rounded-[8px] bg-[#c80028] font-bold text-white sm:h-[38px] sm:w-[155px]"
                      >
                        Download Now
                      </a>
                    ) : (
                      <span className="mt-3 inline-flex h-[46px] w-full max-w-[300px] items-center justify-center rounded-[8px] bg-[#c80028] font-bold text-white sm:h-[38px] sm:w-[155px]">
                        Uploading Soon
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Share */}
          <div className="mt-8 flex flex-wrap items-center gap-2 sm:gap-1.5">
            <span className="mr-1 text-[12px] font-medium text-neutral-400">Shared 0</span>
            <a className="flex h-[36px] items-center gap-1.5 rounded-[3px] bg-[#1877f2] px-3 text-[13px] font-bold text-white transition hover:brightness-125 sm:h-[24px] sm:px-2.5 sm:text-[12px]" target="_blank" rel="noreferrer" aria-label="Share on Facebook"
               href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8.5V6.8c0-.8.5-1 1-1h2.5V2.5H14c-2.9 0-4 2.1-4 4v2H7.5V12H10v9.5h4V12h2.7l.4-3.5H14Z" /></svg>
              Facebook
            </a>
            <a className="flex h-[36px] items-center gap-1.5 rounded-[3px] bg-[#1da1f2] px-3 text-[13px] font-bold text-white transition hover:brightness-125 sm:h-[24px] sm:px-2.5 sm:text-[12px]" target="_blank" rel="noreferrer" aria-label="Share on Twitter"
               href={`https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.5 22H3.3l7.3-8.3L1 2h6.5l4.4 5.9L18.9 2Zm-1.1 18h1.7L7.6 3.8H5.7L17.8 20Z" /></svg>
              Twitter
            </a>
            <a className="flex h-[36px] w-[36px] items-center justify-center rounded-[3px] bg-[#e60023] text-white transition hover:brightness-125 sm:h-[24px] sm:w-[24px]" target="_blank" rel="noreferrer" aria-label="Share on Pinterest"
               href={`https://pinterest.com/pin/create/button/?url=${shareUrl}&description=${shareText}`}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.4 1.8-2.4.9 0 1.3.6 1.3 1.4 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.9 0-2.5-1.8-4.3-4.4-4.3a4.6 4.6 0 0 0-4.8 4.6c0 .9.4 1.9.8 2.4.1.1.1.2.1.3l-.3 1.2c0 .2-.2.2-.4.1-1.2-.6-2-2.3-2-3.8 0-3.1 2.2-5.9 6.5-5.9 3.4 0 6 2.4 6 5.7 0 3.4-2.1 6.1-5.1 6.1-1 0-1.9-.5-2.3-1.1l-.6 2.4c-.2.9-.8 2-1.2 2.6A10 10 0 1 0 12 2Z" /></svg>
            </a>
            <a className="flex h-[36px] w-[36px] items-center justify-center rounded-[3px] bg-[#25d366] text-white transition hover:brightness-125 sm:h-[24px] sm:w-[24px]" target="_blank" rel="noreferrer" aria-label="Share on WhatsApp"
               href={`https://wa.me/?text=${shareText}%20${shareUrl}`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z" /></svg>
            </a>
          </div>

          {similar.length > 0 && (
            <section className="mt-10">
              <h2 className="text-[16px] font-bold text-white">Similar titles</h2>
              <SimilarCarousel>
                {similar.map((m) => (
                  <Link
                    key={m.id}
                    href={`/movie/${m.slug}`}
                    className="similar-item group block w-[30%] max-w-[112px] shrink-0 overflow-hidden sm:w-[112px]"
                    title={m.title}
                  >
                    <PosterArt
                      src={m.poster}
                      title={m.title}
                      showTitle={false}
                      className="similar-img aspect-[112/168] w-full object-cover sm:h-[168px] sm:w-[112px]"
                    />
                  </Link>
                ))}
              </SimilarCarousel>
            </section>
          )}

          <nav className="mt-8 break-words bg-[#111111] px-4 py-3 text-[12px] leading-relaxed text-neutral-400" aria-label="Breadcrumb">
            <Link href="/" className="transition hover:text-white">Home</Link>
            {" ➜ "}
            <Link
              href={movie.type === "series" ? "/browse?type=series" : "/browse?type=movie"}
              className="transition hover:text-white"
            >
              {movie.type === "series" ? "TV Shows" : "Movies"}
            </Link>
            {" ➜ "}
            <span className="text-neutral-300">{movie.title}</span>
          </nav>
        </article>

        <Sidebar popularOnly />
      </div>
    </div>
  );
}
