import Link from "next/link";
import type { Category, Movie, Settings } from "@/lib/types";
import { fmtViews } from "@/lib/types";

/** Two-tone logo: split at the second capital (Movie|Peak) or halfway. */
export function LogoText({ text }: { text: string }) {
  const idx = text.slice(1).search(/[A-Z]/);
  const cut = idx >= 0 ? idx + 1 : Math.ceil(text.length / 2);
  return (
    <>
      <span className="text-[var(--accent)]">{text.slice(0, cut)}</span>
      {text.slice(cut)}
    </>
  );
}

export function AdSlot({ code, className = "" }: { code: string; className?: string }) {
  if (!code?.trim()) return null;
  return <div className={`ad-slot ${className}`} dangerouslySetInnerHTML={{ __html: code }} />;
}

export function Header({ settings, categories }: { settings: Settings; categories: Category[] }) {
  const nav = categories.filter((c) => c.showInNav);
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[#0b0f17]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link href="/" className="shrink-0 text-xl font-black tracking-tight sm:text-2xl">
          <LogoText text={settings.logoText} />
        </Link>
        <nav className="hidden items-center gap-4 text-sm font-semibold lg:flex">
          <Link href="/browse?type=movie" className="hover:text-[var(--accent2)]">Movies</Link>
          <Link href="/browse?type=series" className="hover:text-[var(--accent2)]">TV Shows</Link>
          <Link href="/browse?sort=views" className="hover:text-[var(--accent2)]">Trending</Link>
        </nav>
        <form action="/search" className="ml-auto flex w-full min-w-0 max-w-xs">
          <input
            name="q"
            placeholder="Search movies…"
            className="input !rounded-r-none"
            aria-label="Search"
          />
          <button className="btn !rounded-l-none" type="submit" aria-label="Search">🔍</button>
        </form>
      </div>
      <div className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2">
          {nav.map((c) => (
            <Link key={c.id} href={`/genre/${c.slug}`} className="chip whitespace-nowrap">
              {c.name}
            </Link>
          ))}
        </div>
      </div>
      <AdSlot code={settings.adHeaderBanner} />
    </header>
  );
}

export function Footer({ settings, pages }: { settings: Settings; pages: { slug: string; title: string }[] }) {
  return (
    <footer className="mt-14 border-t border-[var(--line)] bg-[var(--panel)]">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <AdSlot code={settings.adFooterBanner} />
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xl font-black">
            <LogoText text={settings.logoText} />
          </span>
          <span className="text-sm text-[var(--muted)]">{settings.tagline}</span>
          <nav className="ml-auto flex flex-wrap gap-4 text-sm">
            {pages.map((p) => (
              <Link key={p.slug} href={`/page/${p.slug}`} className="hover:text-[var(--accent2)]">
                {p.title}
              </Link>
            ))}
            {settings.socialFacebook && <a href={settings.socialFacebook} target="_blank" rel="noreferrer">Facebook</a>}
            {settings.socialTwitter && <a href={settings.socialTwitter} target="_blank" rel="noreferrer">Twitter</a>}
            {settings.socialTelegram && <a href={settings.socialTelegram} target="_blank" rel="noreferrer">Telegram</a>}
            {settings.socialYoutube && <a href={settings.socialYoutube} target="_blank" rel="noreferrer">YouTube</a>}
          </nav>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">{settings.footerText}</p>
        <p className="mt-2 text-xs text-[var(--muted)]">
          © {new Date().getFullYear()} {settings.siteName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export function MovieCard({ movie, showStory = false }: { movie: Movie; showStory?: boolean }) {
  return (
    <Link href={`/movie/${movie.slug}`} className="card group block">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={movie.poster || "https://placehold.co/400x600/182034/94a3b8/png?text=No+Poster"}
          alt={movie.title}
          className="poster transition group-hover:scale-[1.03]"
          loading="lazy"
          width={400}
          height={600}
        />
        {movie.trending && <span className="badge trending">Trending</span>}
        {movie.quality && <span className="badge quality">{movie.quality}</span>}
        <span className="badge" style={{ left: "auto", right: 6 }}>
          {movie.type === "series" ? "Series" : "Movie"}
        </span>
      </div>
      <div className="p-2.5">
        <h3 className="line-clamp-2 min-h-10 text-[13px] font-semibold leading-snug group-hover:text-[var(--accent2)]">
          {movie.title}
        </h3>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--muted)]">
          {movie.rating > 0 && <span className="font-bold text-[var(--accent2)]">★ {movie.rating.toFixed(1)}</span>}
          <span>{movie.year}</span>
          {movie.duration && <span>{movie.duration}</span>}
          <span className="ml-auto">👁 {fmtViews(movie.views)}</span>
        </div>
        {showStory && movie.synopsis && (
          <p className="mt-1 line-clamp-2 text-[11px] text-[var(--muted)]">{movie.synopsis}</p>
        )}
      </div>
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
    <div className="mb-3 mt-8 flex items-center justify-between">
      <h2 className="border-l-4 border-[var(--accent)] pl-3 text-lg font-extrabold uppercase tracking-wide">
        {children}
      </h2>
      {href && <Link href={href} className="text-sm font-semibold text-[var(--accent2)]">View all →</Link>}
    </div>
  );
}
