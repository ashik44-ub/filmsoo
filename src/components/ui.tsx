import Link from "next/link";
import type { Category, Movie, Settings } from "@/lib/types";
import { fmtViews } from "@/lib/types";
import { listCategories, listMovies } from "@/lib/store";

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
  return <div className={`ad-slot ${className}`} dangerouslySetInnerHTML={{ __html: code }} />;
}

const CHIP_HUES: [string, string][] = [
  ["#a855f7", "#6366f1"],
  ["#22d3ee", "#2563eb"],
  ["#22c55e", "#14b8a6"],
  ["#ec4899", "#f43f5e"],
  ["#f59e0b", "#ef4444"],
  ["#38bdf8", "#a855f7"],
];

export function Header({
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
  const howTo = pages.some((p) => p.slug === "how-to-download")
    ? "/page/how-to-download"
    : "/page/about";
  const requestPage = pages.some((p) => p.slug === "contact") ? "/page/contact" : null;
  const navLink = "text-[15px] font-medium text-white transition hover:text-[#22d3ee]";
  return (
    <>
    <header className="sticky top-0 z-40 bg-[#111]">
      <div className="mx-auto flex min-h-16 w-full max-w-[1270px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3">
        <Link href="/" className="shrink-0 text-[26px] font-black italic leading-none tracking-tight">
          <LogoText text={settings.logoText} />
        </Link>
        <nav className="order-3 flex w-full flex-wrap items-center gap-x-7 gap-y-2 lg:order-none lg:w-auto">
          <Link href="/" className={navLink}>Home</Link>
          <Link href="/browse?type=movie" className={navLink}>Movies</Link>
          <Link href="/browse" className={navLink}>Genres</Link>
          <Link href="/browse?type=series" className={navLink}>TV Shows</Link>
          <Link href={howTo} className={navLink}>How to Download</Link>
        </nav>
        <form action="/search" className="relative ml-auto w-full max-w-[340px] flex-1 sm:flex-none lg:w-[340px]">
          <input
            name="q"
            placeholder="Search..."
            aria-label="Search"
            className="h-11 w-full rounded-full border border-white/10 bg-[#2a2a2a] pl-5 pr-12 text-[15px] text-white placeholder:text-neutral-400 focus:border-[#22d3ee] focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-1 top-1/2 flex h-9 w-10 -translate-y-1/2 items-center justify-center rounded-full text-neutral-300 transition hover:text-white"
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
      {/* Category chips + CTAs */}
      <div className="mx-auto w-full max-w-[1270px] px-4 pb-1 pt-4">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {nav.map((c, i) => {
            const [a, b] = CHIP_HUES[i % CHIP_HUES.length];
            return (
              <Link
                key={c.id}
                href={`/genre/${c.slug}`}
                className="chip-nav"
                style={{
                  background: `linear-gradient(#0b1035,#0b1035) padding-box, linear-gradient(90deg, ${a}, ${b}) border-box`,
                }}
              >
                {c.name}
              </Link>
            );
          })}
          {settings.socialTelegram && (
            <a
              href={settings.socialTelegram}
              target="_blank"
              rel="noreferrer"
              className="chip-nav !border-0 bg-[#229ed9] font-bold"
            >
              ✈ Telegram
            </a>
          )}
          {requestPage && (
            <Link href={requestPage} className="chip-nav !border-0 bg-slate-600 font-bold">
              Movie Request
            </Link>
          )}
          <Link
            href="/browse"
            className="chip-nav relative !border-0 bg-gradient-to-r from-purple-600 to-fuchsia-600 font-bold"
          >
            Latest Updates
            {totalCount > 0 && (
              <span className="ml-2 rounded-full bg-red-600 px-1.5 py-px text-[11px] font-extrabold leading-none text-white">
                {totalCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </>
  );
}

export function Footer({ settings, pages }: { settings: Settings; pages: { slug: string; title: string }[] }) {
  return (
    <footer className="mx-auto w-full max-w-[1270px] px-4 pb-6 pt-10">
      <AdSlot code={settings.adFooterBanner} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 bg-[#1e1e1e] px-5 py-3.5">
        <p className="text-[13px] text-neutral-400">
          © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
        </p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-neutral-400">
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
          className="ml-auto flex h-8 w-8 items-center justify-center bg-[#2c2c2c] text-neutral-300 transition hover:bg-[#3a3a3a] hover:text-white"
        >
          ↑
        </a>
      </div>
      {settings.footerText && (
        <p className="px-1 pt-3 text-center text-xs leading-relaxed text-neutral-500">{settings.footerText}</p>
      )}
    </footer>
  );
}

export function MovieCard({ movie }: { movie: Movie; showStory?: boolean }) {
  const quality = movie.quality || (movie.language ? `HD [${movie.language}]` : "");
  return (
    <Link href={`/movie/${movie.slug}`} className={`card group ${movie.trending ? "trending-card" : ""}`}>
      <div className="relative overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={movie.poster || "https://placehold.co/400x600/131a4a/9aa7c7/png?text=No+Poster"}
          alt={movie.title}
          className="poster"
          loading="lazy"
          width={400}
          height={600}
        />
        {quality && <span className="badge quality">{quality}</span>}
        {movie.trending && <span className="badge trending">Trending</span>}
        <span className="badge type">{movie.type === "series" ? "Series" : "Movie"}</span>
        <span className="badge views">👁 {fmtViews(movie.views)}</span>
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition duration-200 group-hover:opacity-100">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-xl text-black shadow-lg">▶</span>
        </span>
      </div>
      <div className="bg-black px-2 pb-3 pt-2 text-center">
        <p className="text-xs font-semibold text-green-500">🕐 {relTime(movie.createdAt)}</p>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-bold leading-snug text-white group-hover:text-[#22d3ee] sm:text-[15px]">
          {movie.title}
        </h3>
      </div>
    </Link>
  );
}

/** Wide 16:9 slider card (home hero row). */
export function SliderCard({ movie }: { movie: Movie }) {
  return (
    <Link
      href={`/movie/${movie.slug}`}
      className="group relative block overflow-hidden rounded-2xl border border-cyan-400/60 shadow-[0_0_18px_rgba(34,211,238,0.35)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={movie.backdrop || movie.poster || "https://placehold.co/800x450/131a4a/9aa7c7/png?text=No+Poster"}
        alt={movie.title}
        className="aspect-video w-full object-cover"
        width={800}
        height={450}
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition duration-200 group-hover:opacity-100">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-2xl text-black shadow-lg">▶</span>
      </span>
      <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <span className="min-w-0">
          <span className="line-clamp-2 text-base font-extrabold leading-snug text-white sm:text-lg">{movie.title}</span>
          <span className="mt-0.5 block text-[13px] text-neutral-400">{movie.year}</span>
        </span>
        <span className="shrink-0 bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
          {movie.type === "series" ? "Series" : "Movie"}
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

export function SectionTitle({ children, href }: { children: React.ReactNode; href?: string }) {
  return (
    <div className="mb-4 mt-9 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-xl font-extrabold text-white">
        <span className="h-6 w-1 shrink-0 bg-cyan-400" aria-hidden="true" />
        {children}
      </h2>
      {href && (
        <Link
          href={href}
          className="shrink-0 rounded-full bg-blue-600 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:bg-blue-500"
        >
          See All
        </Link>
      )}
    </div>
  );
}

/** Right sidebar: Popular landscape thumbs, Genres panel, Release years. */
export async function Sidebar() {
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
    <aside className="min-w-0">
      {popular.items.length > 0 && (
        <>
          <SectionTitle href="/browse?sort=views">Popular</SectionTitle>
          <div className="flex flex-col gap-3">
            {popular.items.map((m) => (
              <Link key={m.id} href={`/movie/${m.slug}`} className="group relative block overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.backdrop || m.poster || "https://placehold.co/600x338/131a4a/9aa7c7/png?text=No+Poster"}
                  alt={m.title}
                  className="aspect-video w-full object-cover"
                  loading="lazy"
                  width={600}
                  height={338}
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-3">
                  <span className="line-clamp-2 text-sm font-bold leading-snug text-white group-hover:text-[#22d3ee]">{m.title}</span>
                  <span className="mt-0.5 block text-xs text-neutral-400">{m.year}</span>
                </span>
              </Link>
            ))}
          </div>
        </>
      )}

      <SectionTitle>Genres</SectionTitle>
      <div className="rounded-xl bg-[#0b1035] px-4 py-2">
        <ul className="divide-y divide-white/5">
          {counts.map((c) => (
            <li key={c.id}>
              <Link href={`/genre/${c.slug}`} className="flex items-center gap-2.5 py-2.5 text-sm text-neutral-200 transition hover:text-[#22d3ee]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span className="text-[13px] text-neutral-500">{c.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {years.length > 0 && (
        <>
          <SectionTitle>Release year</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {years.map((y) => (
              <Link
                key={y}
                href={`/search?q=${y}`}
                className="rounded-md border border-white/10 bg-[#0b1035] py-2 text-center text-sm font-semibold text-neutral-200 transition hover:border-cyan-400 hover:text-white"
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
