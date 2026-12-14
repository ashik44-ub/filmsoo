import Link from "next/link";
import type { Category, Movie, OttPlatform, Settings } from "@/lib/types";
import { fmtViews } from "@/lib/types";
import { getSettings, listCategories, listMovies, listOttPlatforms, listPages } from "@/lib/store";

/** Relative time for card footers, e.g. "2 days ago". */
export function relTime(ts: number): string {
  const diff = Date.now() - ts;
  if (!Number.isFinite(diff) || diff < 60_000) return "just now";
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  const weeks = Math.floor(days / 7);
  if (days < 30) return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (days < 365) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(days / 365);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}


/** Small inline SVG icons (reference-style, no emoji glyphs). */
export function EyeIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  );
}
export function ClockIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
    </svg>
  );
}
function PlaneIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.9 3.3 2.7 10.6c-.9.35-.87 1.62.05 1.93l4.7 1.58 1.8 5.62c.24.74 1.17.98 1.74.45l2.48-2.3 4.66 3.4c.7.51 1.7.13 1.9-.71l2.5-15.6c.16-1-.83-1.85-1.63-1.67ZM8.6 13.1l11-6.9-9.3 8.4-.4 3.4-1.3-4.9Z" />
    </svg>
  );
}
function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 8.5V6.8c0-.8.5-1 1-1h2.5V2.5H14c-2.9 0-4 2.1-4 4v2H7.5V12H10v9.5h4V12h2.7l.4-3.5H14Z" />
    </svg>
  );
}

/** Two-tone logo: split at the second capital (Movie|Peak) or halfway. */
export function LogoText({ text }: { text: string }) {
  const idx = text.slice(1).search(/[A-Z]/);
  const cut = idx >= 0 ? idx + 1 : Math.ceil(text.length / 2);
  return (
    <>
      <span className="text-[#e50914]">{text.slice(0, cut)}</span>
      <span className="text-white">{text.slice(cut)}</span>
    </>
  );
}

export function AdSlot({ code, className = "" }: { code: string; className?: string }) {
  if (!code?.trim()) return null;
  return (
    <div
      className={`ad-slot mx-auto flex justify-center text-center [&_iframe]:mx-auto [&_iframe]:block ${className}`}
      dangerouslySetInnerHTML={{ __html: code }}
    />
  );
}

/** True for empty / placehold.co artwork URLs (demo seed posters). */
export function isPlaceholderArt(url?: string | null): boolean {
  return !url || url.includes("placehold.co");
}

/**
 * Poster/backdrop artwork. Real URLs render as <img>; placeholder or
 * empty URLs render a styled gradient block with the title instead of
 * the tiny-text placehold.co image.
 */
export function PosterArt({
  src,
  title,
  className = "",
  showTitle = true,
  eager = false,
}: {
  src?: string | null;
  title: string;
  className?: string;
  showTitle?: boolean;
  eager?: boolean;
}) {
  if (!isPlaceholderArt(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src as string} alt={title} className={className} loading={eager ? undefined : "lazy"} />
    );
  }
  return (
    <div
      role="img"
      aria-label={title}
      className={`flex flex-col items-center justify-center gap-2 bg-[linear-gradient(150deg,#1b2456_0%,#0b1035_45%,#050a2e_100%)] p-3 text-center ${className}`}
    >
      <span className="text-3xl opacity-80" aria-hidden="true">🎬</span>
      {showTitle && (
        <span className="line-clamp-3 text-base font-extrabold leading-snug text-white/95">{title}</span>
      )}
    </div>
  );
}


export function Header({ settings, howToHref = "/page/about" }: { settings: Settings; howToHref?: string }) {
  const navLink = "text-[15px] font-medium text-[#cbd5e1] transition hover:text-white";
  return (
    <header className="sticky top-0 z-40 bg-[#0a0f2e]">
      <div className="mx-auto flex min-h-16 w-full max-w-[1270px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3">
        <Link href="/" className="shrink-0 text-[26px] font-black italic leading-none tracking-tight">
          <LogoText text={settings.logoText} />
        </Link>
        <nav className="order-3 flex w-full flex-wrap items-center gap-x-7 gap-y-2 lg:order-none lg:w-auto">
          <Link href="/" className={navLink}>Home</Link>
          <Link href="/browse?type=movie" className={navLink}>Movies <span aria-hidden="true" className="text-[9px] align-middle">▼</span></Link>
          <Link href="/browse" className={navLink}>Genres <span aria-hidden="true" className="text-[9px] align-middle">▼</span></Link>
          <Link href="/browse?type=series" className={navLink}>TV Shows</Link>
          <Link href={howToHref} className={navLink}>How to Download</Link>
        </nav>
        <form action="/search" className="relative ml-auto w-full max-w-[300px] flex-1 sm:flex-none lg:w-[300px]">
          <input
            name="q"
            placeholder="Search..."
            aria-label="Search"
            className="h-11 w-full rounded-md border border-white/10 bg-[#2a2a2a] pl-4 pr-11 text-[15px] text-white placeholder:text-neutral-400 focus:border-[#22d3ee] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-neutral-300 transition hover:text-white"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.8-3.8" />
            </svg>
          </button>
        </form>
      </div>
      <AdSlot code={settings.adHeaderBanner} />
    </header>
  );
}

/** Category chips (one row on desktop) + CTA row, inside the page panel. */
export function CategoryNav({
  settings,
  categories,
  pages,
  totalCount,
}: {
  settings: Settings;
  categories: Category[];
  pages: { slug: string; title: string }[];
  totalCount: number;
}) {
  const nav = categories.filter((c) => c.showInNav);
  const chipLabel = (name: string) =>
    name === "Romance" ? "Romantic" : name === "TV Shows" ? "Web-Series" : name;
  const requestPage = pages.some((p) => p.slug === "contact") ? "/page/contact" : null;
  return (
    <div className="pb-1 pt-4">
      <div className="flex flex-wrap items-center justify-center gap-1.5 lg:flex-nowrap lg:justify-between lg:gap-1 lg:pb-1">
        {nav.map((c) => (
          <Link
            key={c.id}
            href={`/genre/${c.slug}`}
            className="chip-nav shrink-0"
            style={{
              background:
                "linear-gradient(#000,#000) padding-box, linear-gradient(90deg,#e91e9c,#00d4ff 55%,#2ee66b) border-box",
            }}
          >
            {chipLabel(c.name)}
          </Link>
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
        <a
          href={settings.socialTelegram || "/page/contact"}
          {...(settings.socialTelegram ? { target: "_blank", rel: "noreferrer" } : {})}
          className="inline-flex h-[38px] min-w-[155px] items-center justify-center gap-2 rounded-lg bg-[#229ed9] px-5 text-sm font-bold text-white transition hover:brightness-110"
        >
          <PlaneIcon /> Telegram
        </a>
        {requestPage && (
          <Link
            href={requestPage}
            className="inline-flex h-[38px] min-w-[155px] items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#3a4a7d] to-[#232f52] px-5 text-sm font-bold text-white transition hover:brightness-125"
          >
            <FacebookIcon /> Movie Request
          </Link>
        )}
        <Link
          href="/browse"
          className="relative inline-flex h-[38px] min-w-[155px] items-center justify-center gap-2 rounded-lg bg-[#8b1fd8] px-5 text-sm font-bold text-white transition hover:brightness-110"
        >
          <ClockIcon size={16} /> Latest Updates
          {(
            <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-extrabold leading-none text-white">
              {totalCount}
            </span>
          )}
        </Link>
      </div>
    </div>
  );
}


/** CategoryNav with its own data fetching, for pages that show chips.
 *  Detail + admin pages simply don't render it. */
export async function SiteCategoryNav() {
  const [settings, categories, pages, catalogue] = await Promise.all([
    getSettings(),
    listCategories(),
    listPages(),
    listMovies({ publishedOnly: true, limit: 1 }),
  ]);
  return <CategoryNav settings={settings} categories={categories} pages={pages} totalCount={catalogue.total} />;
}

export function Footer({ settings, pages }: { settings: Settings; pages: { slug: string; title: string }[] }) {
  return (
    <footer className="-mx-4 mt-10 w-[calc(100%+2rem)]">
      <AdSlot code={settings.adFooterBanner} />
      <div className="flex min-h-[115px] flex-wrap items-center gap-x-5 gap-y-2 bg-[#1e1e1e] px-5 py-4">
        <p className="text-[13px] font-medium text-neutral-300">
          © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
        </p>
        <nav className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-neutral-500">
          {pages.map((p) => (
            <Link key={p.slug} href={`/page/${p.slug}`} className="transition hover:text-white">
              {p.title}
            </Link>
          ))}
          {settings.socialFacebook && <a href={settings.socialFacebook} target="_blank" rel="noreferrer" className="transition hover:text-white">Facebook</a>}
          {settings.socialTwitter && <a href={settings.socialTwitter} target="_blank" rel="noreferrer" className="transition hover:text-white">Twitter</a>}
          {settings.socialTelegram && <a href={settings.socialTelegram} target="_blank" rel="noreferrer" className="transition hover:text-white">Telegram</a>}
          {settings.socialYoutube && <a href={settings.socialYoutube} target="_blank" rel="noreferrer" className="transition hover:text-white">YouTube</a>}
        </nav>
        <a
          href="#top"
          aria-label="Back to top"
          className="ml-auto flex h-7 w-[46px] items-center justify-center rounded-full bg-[#2c2c2c] text-neutral-300 transition hover:bg-[#3a3a3a] hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 15 7-7 7 7" /></svg>
        </a>
        {settings.footerText && (
          <p className="w-full text-[11px] leading-relaxed text-neutral-600">{settings.footerText}</p>
        )}
      </div>
    </footer>
  );
}

export function MovieCard({
  movie,
  variant = "default",
}: {
  movie: Movie;
  showStory?: boolean;
  /** "trending" = inside the Trending section: yellow Trending badge,
   *  no red quality badge. Everywhere else trending titles show the
   *  red quality badge like normal cards. */
  variant?: "trending" | "default";
}) {
  const quality = movie.quality || (movie.language ? `HD [${movie.language}]` : "");
  const inTrending = variant === "trending" && movie.trending;
  return (
    <Link href={`/movie/${movie.slug}`} className={`card group ${inTrending ? "border border-cyan-400/80" : ""}`}>
      <div className="relative overflow-hidden">
        <PosterArt src={movie.poster} title={movie.title} className="poster aspect-[2/3] w-full object-cover" />
        {quality && !inTrending && <span className="badge quality">{quality}</span>}
        {inTrending && <span className="badge trending">Trending</span>}
        <span className="badge type">{movie.type === "series" ? "Series" : "Movie"}</span>
        <span className="badge views inline-flex items-center gap-1"><EyeIcon /> {fmtViews(movie.views)}</span>
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition duration-200 group-hover:opacity-100">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-xl text-black shadow-lg">▶</span>
        </span>
        {movie.rating > 0 && (
          <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-black/85 px-2.5 py-0.5 text-xs font-extrabold text-yellow-400 opacity-0 transition duration-200 group-hover:opacity-100">
            ★ {movie.rating.toFixed(1)}
          </span>
        )}
      </div>
      <div className="bg-[#161616] px-2 pb-3 pt-2 text-center">
        <p className="flex items-center justify-center gap-1 text-xs font-semibold text-green-500">
<ClockIcon />
          {relTime(movie.createdAt)}
        </p>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-white group-hover:text-[#22d3ee]">
          {movie.title}
        </h3>
      </div>
    </Link>
  );
}

/** Wide 16:9 slider card (home hero row), artwork inset in a navy frame. */
export function SliderCard({ movie }: { movie: Movie }) {
  const quality = movie.quality || (movie.language ? `HD [${movie.language}]` : "");
  return (
    <Link
      href={`/movie/${movie.slug}`}
      className="group block rounded-2xl border-2 border-[#1e7bff] bg-[#0a1145] p-2.5 shadow-[0_0_18px_rgba(30,123,255,0.55)]"
    >
      <span className="relative block overflow-hidden rounded-xl">
        <PosterArt
          src={isPlaceholderArt(movie.backdrop) ? movie.poster : movie.backdrop}
          title={movie.title}
          showTitle={false}
          className="aspect-video w-full object-cover"
        />
        <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />
        {quality && <span className="badge quality">{quality}</span>}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition duration-200 group-hover:opacity-100">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-2xl text-black shadow-lg">▶</span>
        </span>
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3.5">
          <span className="min-w-0">
            <span className="block truncate text-base font-normal leading-snug text-white">{movie.title}</span>
            <span className="mt-0.5 block text-[13px] text-neutral-400">{movie.year}</span>
          </span>
          <span className="shrink-0 bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
            {movie.type === "series" ? "Series" : "Movie"}
          </span>
        </span>
      </span>
    </Link>
  );
}

export function Pagination({ page, totalPages, base }: { page: number; totalPages: number; base: string }) {
  if (totalPages <= 1) return null;
  const sep = base.includes("?") ? "&" : "?";
  return (
    <nav className="mt-8 flex items-center justify-center gap-2 text-sm">
      {page > 1 && <Link className="chip" href={`${base}${sep}page=${page - 1}`}>← Prev</Link>}
      <span className="text-[var(--muted)]">Page {page} of {totalPages}</span>
      {page < totalPages && <Link className="chip" href={`${base}${sep}page=${page + 1}`}>Next →</Link>}
    </nav>
  );
}

export function SectionTitle({ children, href, actions }: { children: React.ReactNode; href?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-4 mt-9 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-xl font-semibold text-white">
        <span className="h-5 w-[3px] shrink-0 bg-cyan-400" aria-hidden="true" />
        {children}
      </h2>
      <span className="flex shrink-0 items-center gap-2">
        {actions}
        {href && (
          <Link
            href={href}
            className="flex h-[19px] items-center rounded-sm bg-[#4da3e8] px-2 text-[9.5px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110"
          >
            See All
          </Link>
        )}
      </span>
    </div>
  );
}

/** Right sidebar: Popular landscape thumbs, Genres panel, Release years. */
export async function Sidebar({ popularOnly = false }: { popularOnly?: boolean } = {}) {
  const [popular, categories, catalogue] = await Promise.all([
    listMovies({ publishedOnly: true, sort: "views", limit: 6 }),
    listCategories(),
    listMovies({ publishedOnly: true, limit: 200 }),
  ]);
  const counts = await Promise.all(
    categories.map(async (c) => ({
      ...c,
      count: (await listMovies({ publishedOnly: true, category: c.slug, limit: 1 })).total,
    }))
  );
  const years = [...new Set(catalogue.items.map((m) => m.year).filter(Boolean))].sort((a, b) => b - a);
  return (
    <aside className="min-w-0 pt-5 lg:border-l lg:border-[#1e2a6b] lg:pl-6">
      {popular.items.length > 0 && (
        <>
          <h2 className="mb-4 text-base font-normal text-white">Popular</h2>
          <div className="flex flex-col gap-[22px]">
            {popular.items.map((m) => (
              <Link key={m.id} href={`/movie/${m.slug}`} className="group relative block overflow-hidden rounded-lg">
                <PosterArt
                  src={isPlaceholderArt(m.backdrop) ? m.poster : m.backdrop}
                  title={m.title}
                  showTitle={false}
                  className="aspect-[15/7] w-full object-cover"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-3">
                  <span className="block truncate text-sm font-normal leading-snug text-white group-hover:text-[#22d3ee]">{m.title}</span>
                  <span className="mt-0.5 block text-xs text-neutral-400">{m.year}</span>
                  {popularOnly && (m.quality || m.language) && (
                    <span className="mt-0.5 block text-xs font-semibold text-yellow-400">
                      {m.quality || `HD [${m.language}]`}
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      {!popularOnly && counts.some((c) => c.count > 0) && (
        <>
          <h2 className="mb-1 mt-9 flex items-center justify-between text-[17px] font-extrabold text-neutral-400">
            Genres <span aria-hidden="true" className="text-xs">▼</span>
          </h2>
          <ul className="divide-y divide-[#1e2a6b]/70">
            {counts.filter((c) => c.count > 0).map((c) => (
              <li key={c.id}>
                <Link href={`/genre/${c.slug}`} className="flex min-h-[38px] items-center gap-2.5 py-2 text-sm font-bold text-[#7d8fc4] transition hover:text-[#22d3ee]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-neutral-400" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m10 8 4 4-4 4" /></svg>
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <span className="text-[13px] text-neutral-500">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {!popularOnly && years.length > 0 && (
        <>
          <h2 className="mb-4 mt-9 flex items-center justify-between text-[17px] font-extrabold text-neutral-400">
            Release year <span aria-hidden="true" className="text-xs">▼</span>
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {years.map((y) => (
              <Link
                key={y}
                href={`/search?q=${y}`}
                className="rounded-sm bg-[#23283d] py-2 text-center text-sm font-semibold text-neutral-300 transition hover:bg-[#2e3552] hover:text-white"
              >
                {y}
              </Link>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}

/** Circular OTT badge: logo image if set, else short-text letter, gradient ring. */
export function OttCircle({ platform, size = 82 }: { platform: OttPlatform; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full p-px transition group-hover:brightness-150"
      style={{
        width: size, height: size,
        background: "linear-gradient(135deg,rgba(233,30,156,0.55),rgba(0,212,255,0.55))",
      }}
    >
      {platform.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={platform.logoUrl} alt={platform.name} className="h-full w-full rounded-full object-cover" loading="lazy" />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#070b1f] text-lg font-extrabold text-white">
          {platform.shortText}
        </span>
      )}
    </span>
  );
}

/** "WATCH BY OTT" circular platform strip, driven by Admin → OTT Platforms. */
export async function OttStrip() {
  const platforms = await listOttPlatforms({ visibleOnly: true });
  if (platforms.length === 0) return null;
  const counts = await Promise.all(
    platforms.map(async (p) => (await listMovies({ publishedOnly: true, platform: p.slug, limit: 1 })).total)
  );
  return (
    <section className="pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-white">
          <span className="h-4 w-[3px] shrink-0 bg-cyan-400" aria-hidden="true" />
          Watch by OTT
        </h2>
        <Link href="/ott" className="flex h-5 shrink-0 items-center rounded-sm bg-[#4da3e8] px-2 text-[10px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110">
          All Platforms →
        </Link>
      </div>
      <div className="ott-strip flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {platforms.map((p, i) => (
          <Link
            key={p.id}
            href={`/ott/${p.slug}`}
            className="group flex w-[90px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative">
              <OttCircle platform={p} />
              <span className="absolute -right-1.5 -top-1 min-w-[24px] rounded-full bg-red-600 px-1.5 py-px text-center text-[11px] font-extrabold leading-tight text-white shadow">
                {counts[i]}
              </span>
            </span>
            <span className="w-full truncate text-center text-xs font-semibold text-neutral-200 group-hover:text-white">
              {p.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
