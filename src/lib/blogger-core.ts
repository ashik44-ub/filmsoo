/**
 * Pure helpers for building a Blogspot (Blogger) post from a movie.
 * No imports and no I/O, so this file can be unit-tested directly with
 * Node's type stripping (see tests/blogger.test.mjs). The network side
 * lives in src/lib/blogger.ts.
 *
 * Everything interpolated into the HTML is escaped, and every URL is
 * restricted to http/https — movie fields are admin-entered, but a
 * pasted `javascript:` link or stray `<script>` must never reach Blogspot.
 */

export interface BloggerDownload {
  label?: string;
  note?: string;
  size?: string;
  url?: string;
}

/** Structural subset of Movie (src/lib/types.ts) that a post needs. */
export interface BloggerMovieInput {
  title: string;
  slug?: string;
  type?: string;
  poster?: string;
  year?: number;
  rating?: number;
  duration?: string;
  quality?: string;
  language?: string;
  platform?: string;
  categories?: string[];
  synopsis?: string;
  director?: string;
  cast?: string;
  trailerUrl?: string;
  watchUrl?: string;
  downloads?: BloggerDownload[];
  screenshots?: string[];
}

export interface BloggerPostOptions {
  /** Map of category slug -> display name, for labels and the Genres row. */
  categoryNames?: Record<string, string>;
  /** Display name of the OTT platform (movie.platform is only a slug). */
  platformName?: string;
  /** Public FilmSoo URL, e.g. https://filmsoo.vercel.app (no trailing slash needed). */
  siteUrl?: string;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Returns the URL only if it is a valid http/https URL, else "". */
export function safeHttpUrl(value: unknown): string {
  const v = String(value ?? "").trim();
  if (!v) return "";
  try {
    const u = new URL(v);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.href;
  } catch {
    return "";
  }
}

function cleanLabel(raw: unknown): string {
  // Blogger labels cannot contain commas; also collapse whitespace.
  return String(raw ?? "")
    .replace(/,/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

/**
 * Blogger labels for a movie: genre names, OTT platform, language,
 * year and Movie/Series. De-duplicated case-insensitively, no empty
 * labels, commas stripped, capped at 20.
 */
export function bloggerLabels(
  movie: BloggerMovieInput,
  categoryNames?: Record<string, string>,
  platformName?: string
): string[] {
  const candidates: string[] = [];
  for (const slug of movie.categories || []) {
    candidates.push((categoryNames && categoryNames[slug]) || slug);
  }
  if (platformName) candidates.push(platformName);
  else if (movie.platform) candidates.push(movie.platform);
  if (movie.language) candidates.push(movie.language);
  if (movie.year && movie.year > 0) candidates.push(String(movie.year));
  candidates.push(movie.type === "series" ? "Series" : "Movie");

  const seen = new Set<string>();
  const labels: string[] = [];
  for (const raw of candidates) {
    const label = cleanLabel(raw);
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    labels.push(label);
    if (labels.length >= 20) break;
  }
  return labels;
}

function genreNames(movie: BloggerMovieInput, categoryNames?: Record<string, string>): string[] {
  return (movie.categories || [])
    .map((slug) => String((categoryNames && categoryNames[slug]) || slug || "").trim())
    .filter(Boolean);
}

export function buildBloggerPost(
  movie: BloggerMovieInput,
  opts: BloggerPostOptions = {}
): { title: string; content: string; labels: string[] } {
  const rawTitle = String(movie.title || "Untitled").trim() || "Untitled";
  const year = Number(movie.year) || 0;
  const title =
    year > 0 && !rawTitle.includes(`(${year})`) ? `${rawTitle} (${year})` : rawTitle;

  const parts: string[] = [];

  const poster = safeHttpUrl(movie.poster);
  if (poster) {
    parts.push(
      `<p><img src="${escapeHtml(poster)}" alt="${escapeHtml(rawTitle)}" style="max-width:100%;height:auto;" /></p>`
    );
  }

  const synopsis = String(movie.synopsis || "").trim();
  if (synopsis) {
    for (const para of synopsis.split(/\n\s*\n/)) {
      const text = para.trim();
      if (!text) continue;
      parts.push(`<p>${escapeHtml(text).replace(/\n/g, "<br />")}</p>`);
    }
  }

  const details: Array<[string, string]> = [];
  if (year > 0) details.push(["Year", String(year)]);
  const rating = Number(movie.rating) || 0;
  if (rating > 0) details.push(["Rating", `${rating}/10`]);
  if (movie.duration?.trim()) details.push(["Duration", movie.duration.trim()]);
  if (movie.quality?.trim()) details.push(["Quality", movie.quality.trim()]);
  if (movie.language?.trim()) details.push(["Language", movie.language.trim()]);
  const platform = (opts.platformName || movie.platform || "").trim();
  if (platform) details.push(["Platform", platform]);
  const genres = genreNames(movie, opts.categoryNames);
  if (genres.length) details.push(["Genres", genres.join(", ")]);
  if (movie.director?.trim()) details.push(["Director", movie.director.trim()]);
  if (movie.cast?.trim()) details.push(["Cast", movie.cast.trim()]);
  details.push(["Type", movie.type === "series" ? "Series" : "Movie"]);

  parts.push(
    "<ul>" +
      details
        .map(([k, v]) => `<li><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</li>`)
        .join("") +
      "</ul>"
  );

  const watchUrl = safeHttpUrl(movie.watchUrl);
  if (watchUrl) {
    parts.push(
      `<p><a href="${escapeHtml(watchUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:10px 22px;background:#e50914;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;">&#9654; Watch Online</a></p>`
    );
  }

  const trailerUrl = safeHttpUrl(movie.trailerUrl);
  if (trailerUrl) {
    parts.push(
      `<p><a href="${escapeHtml(trailerUrl)}" target="_blank" rel="noopener noreferrer">Watch Trailer</a></p>`
    );
  }

  const downloads = (movie.downloads || []).filter(
    (d) => d && (String(d.label || "").trim() || String(d.url || "").trim())
  );
  if (downloads.length) {
    const items = downloads.map((d) => {
      const label = String(d.label || "Download").trim() || "Download";
      const size = String(d.size || "").trim();
      const note = String(d.note || "").trim();
      const url = safeHttpUrl(d.url);
      if (url) {
        const text = `Download ${label}${size ? ` ${size}` : ""}`;
        const noteHtml = note ? ` <span>(${escapeHtml(note)})</span>` : "";
        return `<li><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>${noteHtml}</li>`;
      }
      // "#" / unsafe / missing URL: plain text, never a link.
      const text = `${label}${size ? ` ${size}` : ""} — ${note || "Uploading Soon"}`;
      return `<li>${escapeHtml(text)}</li>`;
    });
    parts.push(`<h3>Download</h3><ul>${items.join("")}</ul>`);
  }

  const screenshots = (movie.screenshots || []).map(safeHttpUrl).filter(Boolean);
  if (screenshots.length) {
    const imgs = screenshots
      .map(
        (src) =>
          `<p><img src="${escapeHtml(src)}" alt="${escapeHtml(rawTitle)} screenshot" loading="lazy" style="max-width:100%;height:auto;" /></p>`
      )
      .join("");
    parts.push(`<h3>Screenshots</h3>${imgs}`);
  }

  const site = safeHttpUrl(opts.siteUrl);
  if (site && movie.slug) {
    const href = `${site.replace(/\/+$/, "")}/movie/${encodeURIComponent(movie.slug)}`;
    parts.push(
      `<p><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">More on FilmSoo</a></p>`
    );
  }

  return {
    title,
    content: parts.join("\n"),
    labels: bloggerLabels(movie, opts.categoryNames, opts.platformName),
  };
}
