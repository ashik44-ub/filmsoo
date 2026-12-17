import mongoose from "mongoose";
import { randomUUID } from "crypto";
import type { Category, Movie, OttPlatform, Page, Settings } from "./types";
import { defaultSettings } from "./types";
import { demoCategories, demoMovies, demoOttPlatforms, demoPages } from "./demo";
import { cap, safeUrl } from "./site";

/**
 * Data layer. With MONGODB_URI set everything lives in MongoDB.
 * Without it the app runs in demo mode on in-memory data (admin edits
 * work but reset on restart) so the site builds/runs before deploy setup.
 */

const uri = process.env.MONGODB_URI || "";
export const hasDb = Boolean(uri);

let connPromise: Promise<typeof mongoose> | null = null;
async function db() {
  if (!hasDb) throw new Error("No MONGODB_URI");
  if (!connPromise) {
    connPromise = mongoose
      .connect(uri, {
        dbName: process.env.MONGODB_DB || "filmsoo",
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        connPromise = null; // allow retry after a transient failure
        throw err;
      });
  }
  return connPromise;
}

const movieSchema = new mongoose.Schema(
  {
    title: String, slug: { type: String, index: true }, type: String,
    poster: String, backdrop: String, year: Number, rating: Number,
    duration: String, quality: String, language: String,
    platform: String,
    categories: [String], synopsis: String, director: String, cast: String,
    trailerUrl: String, watchUrl: String,
    downloads: [{ label: String, note: String, size: String, url: String, _id: false }],
    screenshots: [String],
    featured: Boolean, trending: Boolean, status: String, views: Number,
    createdAt: Number, updatedAt: Number,
    bloggerPostId: String, bloggerSyncedAt: Number, bloggerSyncError: String,
  },
  { versionKey: false }
);
const categorySchema = new mongoose.Schema(
  { name: String, slug: { type: String, index: true }, sort: Number, showInNav: Boolean },
  { versionKey: false }
);
const ottPlatformSchema = new mongoose.Schema(
  {
    name: String, slug: { type: String, index: true }, shortText: String,
    logoUrl: String, color: String, order: Number, visible: Boolean,
  },
  { versionKey: false }
);
const pageSchema = new mongoose.Schema(
  { title: String, slug: { type: String, index: true }, content: String, showInFooter: Boolean },
  { versionKey: false }
);
const settingsSchema = new mongoose.Schema({ key: String, value: mongoose.Schema.Types.Mixed }, { versionKey: false });

function models() {
  return {
    Movie: mongoose.models.Movie || mongoose.model("Movie", movieSchema),
    Category: mongoose.models.Category || mongoose.model("Category", categorySchema),
    Page: mongoose.models.Page || mongoose.model("Page", pageSchema),
    OttPlatform: mongoose.models.OttPlatform || mongoose.model("OttPlatform", ottPlatformSchema),
    Setting: mongoose.models.Setting || mongoose.model("Setting", settingsSchema),
  };
}

// ---- in-memory demo store ---------------------------------------------------
// globalThis so API routes and pages share one demo store in the same process
const g = globalThis as unknown as { __filmsooMem?: typeof memShape };
const memShape = {
  movies: [...demoMovies] as Movie[],
  categories: [...demoCategories] as Category[],
  pages: [...demoPages] as Page[],
  ottPlatforms: [...demoOttPlatforms] as OttPlatform[],
  settings: { ...defaultSettings } as Settings,
};
const mem = g.__filmsooMem ?? (g.__filmsooMem = memShape);

let seedChecked = false;
async function maybeSeed() {
  if (!hasDb || seedChecked) return;
  seedChecked = true;
  try {
    await db();
    const { Movie, Category, Page, OttPlatform } = models();
    // Default OTT platforms: seed only when the collection is completely
    // empty, so platforms the admin deletes are not resurrected.
    if ((await OttPlatform.countDocuments()) === 0) {
      for (const { id, ...rest } of demoOttPlatforms) {
        await OttPlatform.updateOne({ slug: rest.slug }, { $setOnInsert: rest }, { upsert: true });
      }
    }
    if (process.env.SEED_DEMO === "1" && (await Movie.countDocuments()) === 0) {
      // Upsert by slug so concurrent serverless instances cannot duplicate seed data
      for (const { id, ...rest } of demoCategories) {
        await Category.updateOne({ slug: rest.slug }, { $setOnInsert: rest }, { upsert: true });
      }
      for (const { id, ...rest } of demoPages) {
        await Page.updateOne({ slug: rest.slug }, { $setOnInsert: rest }, { upsert: true });
      }
      for (const { id, ...rest } of demoMovies) {
        await Movie.updateOne({ slug: rest.slug }, { $setOnInsert: rest }, { upsert: true });
      }
    }
  } catch {
    /* seeding is best-effort */
  }
}

function toMovie(doc: Record<string, unknown>): Movie {
  // platform/screenshots default for movies saved before the fields existed
  return {
    ...(doc as unknown as Movie),
    platform: (doc.platform as string) || "",
    screenshots: Array.isArray(doc.screenshots) ? (doc.screenshots as string[]) : [],
    // Blogger sync fields default for movies saved before they existed
    bloggerPostId: (doc.bloggerPostId as string) || "",
    bloggerSyncedAt: Number(doc.bloggerSyncedAt) || 0,
    bloggerSyncError: (doc.bloggerSyncError as string) || "",
    id: String(doc._id),
  };
}
function toOttPlatform(doc: Record<string, unknown>): OttPlatform {
  return { ...(doc as unknown as OttPlatform), id: String(doc._id) };
}
function toCategory(doc: Record<string, unknown>): Category {
  return { ...(doc as unknown as Category), id: String(doc._id) };
}
function toPage(doc: Record<string, unknown>): Page {
  return { ...(doc as unknown as Page), id: String(doc._id) };
}

// ---- settings ---------------------------------------------------------------
export async function getSettings(): Promise<Settings> {
  if (!hasDb) return { ...mem.settings };
  try {
    await db();
    const { Setting } = models();
    const doc = await Setting.findOne({ key: "site" }).lean();
    const merged = { ...defaultSettings, ...((doc?.value as Partial<Settings>) || {}) };
    // Empty ad/verification fields fall back to the built-in codes so a
    // settings doc saved before they existed doesn't blank them out.
    for (const k of ["adPopunder", "adSocialBar", "adHomeBanner", "adDetailBanner", "googleVerification"] as const) {
      if (!merged[k]?.trim()) merged[k] = defaultSettings[k];
    }
    return merged;
  } catch {
    return { ...defaultSettings };
  }
}

const SETTINGS_KEYS = Object.keys(defaultSettings) as (keyof Settings)[];

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const clean: Partial<Settings> = {};
  for (const key of SETTINGS_KEYS) {
    if (patch[key] !== undefined) {
      clean[key] = key.startsWith("social") ? safeUrl(patch[key]) : cap(patch[key], 20000);
    }
  }
  const next = { ...(await getSettings()), ...clean };
  if (!hasDb) {
    mem.settings = next;
    return next;
  }
  await db();
  const { Setting } = models();
  await Setting.updateOne({ key: "site" }, { $set: { value: next } }, { upsert: true });
  return next;
}

// ---- movies -----------------------------------------------------------------
export async function listMovies(opts: {
  publishedOnly?: boolean;
  category?: string;
  platform?: string;
  type?: string;
  search?: string;
  trending?: boolean;
  featured?: boolean;
  sort?: "latest" | "views" | "rating";
  limit?: number;
  skip?: number;
} = {}): Promise<{ items: Movie[]; total: number }> {
  await maybeSeed();
  if (!hasDb) {
    let items = [...mem.movies];
    if (opts.publishedOnly) items = items.filter((m) => m.status === "published");
    if (opts.category) items = items.filter((m) => m.categories.includes(opts.category!));
    if (opts.platform) items = items.filter((m) => (m.platform || "") === opts.platform);
    if (opts.type) items = items.filter((m) => m.type === opts.type);
    if (opts.trending) items = items.filter((m) => m.trending);
    if (opts.featured) items = items.filter((m) => m.featured);
    if (opts.search) {
      const q = opts.search.toLowerCase();
      items = items.filter((m) => m.title.toLowerCase().includes(q));
    }
    items.sort((a, b) =>
      opts.sort === "views" ? b.views - a.views
      : opts.sort === "rating" ? b.rating - a.rating
      : b.createdAt - a.createdAt
    );
    const total = items.length;
    const skip = opts.skip || 0;
    return { items: items.slice(skip, skip + (opts.limit || 60)), total };
  }
  try {
    await db();
    const { Movie } = models();
    const filter: Record<string, unknown> = {};
    if (opts.publishedOnly) filter.status = "published";
    if (opts.category) filter.categories = opts.category;
    if (opts.platform) filter.platform = opts.platform;
    if (opts.type) filter.type = opts.type;
    if (opts.trending) filter.trending = true;
    if (opts.featured) filter.featured = true;
    if (opts.search) filter.title = { $regex: opts.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const sort = opts.sort === "views" ? { views: -1 } : opts.sort === "rating" ? { rating: -1 } : { createdAt: -1 };
    const [docs, total] = await Promise.all([
      Movie.find(filter).sort(sort as never).skip(opts.skip || 0).limit(opts.limit || 60).lean(),
      Movie.countDocuments(filter),
    ]);
    return { items: docs.map((d) => toMovie(d as Record<string, unknown>)), total };
  } catch {
    return { items: [], total: 0 };
  }
}

export async function getMovieBySlug(slug: string): Promise<Movie | null> {
  await maybeSeed();
  if (!hasDb) return mem.movies.find((m) => m.slug === slug) || null;
  try {
    await db();
    const { Movie } = models();
    const doc = await Movie.findOne({ slug }).lean();
    return doc ? toMovie(doc as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function getMovieById(id: string): Promise<Movie | null> {
  if (!hasDb) return mem.movies.find((m) => m.id === id) || null;
  try {
    await db();
    const { Movie } = models();
    const doc = await Movie.findById(id).lean();
    return doc ? toMovie(doc as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function uniqueSlug(
  kind: "movie" | "category" | "page" | "ott",
  slug: string,
  selfId?: string
): Promise<string> {
  const taken = new Set<string>();
  if (!hasDb) {
    const list = kind === "movie" ? mem.movies : kind === "category" ? mem.categories : kind === "ott" ? mem.ottPlatforms : mem.pages;
    for (const item of list) if (item.id !== selfId) taken.add(item.slug);
  } else {
    await db();
    const { Movie, Category, Page, OttPlatform } = models();
    const Model = kind === "movie" ? Movie : kind === "category" ? Category : kind === "ott" ? OttPlatform : Page;
    const docs = await Model.find({ slug: new RegExp(`^${slug}(-\\d+)?$`) }).select("slug").lean();
    for (const d of docs as { _id: unknown; slug: string }[]) {
      if (String(d._id) !== selfId) taken.add(d.slug);
    }
  }
  if (!taken.has(slug)) return slug;
  for (let n = 2; ; n++) {
    const candidate = `${slug}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export async function saveMovie(input: Partial<Movie>): Promise<Movie> {
  const now = Date.now();
  const existing = input.id ? await getMovieById(input.id) : null;
  const base: Movie = {
    id: input.id || randomUUID(),
    title: cap(input.title || "Untitled", 300),
    slug: await uniqueSlug("movie", cap(input.slug || "untitled", 120), input.id),
    type: input.type === "series" ? "series" : "movie",
    poster: safeUrl(input.poster),
    backdrop: safeUrl(input.backdrop),
    year: Math.min(2100, Math.max(1900, Number(input.year) || new Date().getFullYear())),
    rating: Math.min(10, Math.max(0, Number(input.rating) || 0)),
    duration: cap(input.duration, 60),
    quality: cap(input.quality || "HD", 80),
    language: cap(input.language, 80),
    platform: cap(String(input.platform || "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, ""), 80),
    categories: Array.isArray(input.categories)
      ? input.categories.slice(0, 30).map((c) => cap(c, 80))
      : [],
    synopsis: cap(input.synopsis, 10000),
    director: cap(input.director, 200),
    cast: cap(input.cast, 1000),
    trailerUrl: safeUrl(input.trailerUrl),
    watchUrl: safeUrl(input.watchUrl),
    downloads: Array.isArray(input.downloads)
      ? input.downloads.slice(0, 30).map((d) => ({
          label: cap(d?.label, 40),
          note: cap(d?.note, 120),
          size: cap(d?.size, 40),
          url: d?.url === "#" ? "#" : safeUrl(d?.url),
        }))
      : [],
    screenshots: Array.isArray(input.screenshots)
      ? input.screenshots.slice(0, 24).map((u) => safeUrl(u)).filter(Boolean)
      : [],
    featured: Boolean(input.featured),
    trending: Boolean(input.trending),
    status: input.status === "draft" ? "draft" : "published",
    // Admin can set views explicitly (form sends current value);
    // createdAt is server-owned and must not reset on edit.
    views: input.views !== undefined && input.views !== null
      ? Math.max(0, Number(input.views) || 0)
      : existing ? existing.views : 0,
    createdAt: existing ? existing.createdAt : input.createdAt || now,
    updatedAt: now,
    // Blogger sync fields are server-owned (like createdAt). On update the
    // existing values always win: the admin form round-trips the whole
    // movie object, so trusting the input could resurrect a stale/empty
    // bloggerPostId and duplicate the Blogspot post on the next sync.
    // Input values are honoured only for a brand-new movie (e.g. import).
    bloggerPostId: existing
      ? existing.bloggerPostId || ""
      : cap(input.bloggerPostId, 200),
    bloggerSyncedAt: existing
      ? existing.bloggerSyncedAt || 0
      : Math.max(0, Number(input.bloggerSyncedAt) || 0),
    bloggerSyncError: existing
      ? existing.bloggerSyncError || ""
      : cap(input.bloggerSyncError, 1000),
  };
  if (!hasDb) {
    const i = mem.movies.findIndex((m) => m.id === base.id);
    if (i >= 0) mem.movies[i] = base;
    else mem.movies.unshift(base);
    return base;
  }
  await db();
  const { Movie } = models();
  const { id, ...rest } = base;
  if (input.id && mongoose.isValidObjectId(input.id)) {
    const doc = await Movie.findByIdAndUpdate(input.id, rest, { new: true }).lean();
    if (doc) return toMovie(doc as Record<string, unknown>);
  }
  const created = await Movie.create(rest);
  return toMovie(created.toObject() as Record<string, unknown>);
}

/**
 * Update ONLY the Blogger sync bookkeeping fields of a movie.
 * Deliberately does not touch updatedAt (or anything else), so a sync
 * does not make the movie look freshly edited. Only the keys present
 * in `patch` are written. Returns the updated movie, or null if the
 * movie does not exist.
 */
export async function updateMovieBloggerSync(
  id: string,
  patch: Partial<Pick<Movie, "bloggerPostId" | "bloggerSyncedAt" | "bloggerSyncError">>
): Promise<Movie | null> {
  const clean: Record<string, string | number> = {};
  if (patch.bloggerPostId !== undefined) clean.bloggerPostId = cap(patch.bloggerPostId, 200);
  if (patch.bloggerSyncedAt !== undefined)
    clean.bloggerSyncedAt = Math.max(0, Number(patch.bloggerSyncedAt) || 0);
  if (patch.bloggerSyncError !== undefined) clean.bloggerSyncError = cap(patch.bloggerSyncError, 1000);
  if (!hasDb) {
    const m = mem.movies.find((x) => x.id === id);
    if (!m) return null;
    Object.assign(m, clean);
    return { ...m };
  }
  if (!mongoose.isValidObjectId(id)) return null;
  await db();
  const { Movie } = models();
  const doc = await Movie.findByIdAndUpdate(id, { $set: clean }, { new: true }).lean();
  return doc ? toMovie(doc as Record<string, unknown>) : null;
}

export async function deleteMovie(id: string): Promise<void> {
  if (!hasDb) {
    mem.movies = mem.movies.filter((m) => m.id !== id);
    return;
  }
  await db();
  const { Movie } = models();
  await Movie.findByIdAndDelete(id);
}

export async function incrementViews(slug: string): Promise<void> {
  if (!hasDb) {
    const m = mem.movies.find((x) => x.slug === slug);
    if (m) m.views += 1;
    return;
  }
  try {
    await db();
    const { Movie } = models();
    await Movie.updateOne({ slug }, { $inc: { views: 1 } });
  } catch { /* ignore */ }
}

// ---- categories -------------------------------------------------------------
export async function listCategories(): Promise<Category[]> {
  await maybeSeed();
  if (!hasDb) return [...mem.categories].sort((a, b) => a.sort - b.sort);
  try {
    await db();
    const { Category } = models();
    const docs = await Category.find().sort({ sort: 1 }).lean();
    return docs.map((d) => toCategory(d as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function saveCategory(input: Partial<Category>): Promise<Category> {
  const base: Category = {
    id: input.id || randomUUID(),
    name: cap(input.name || "Category", 120),
    slug: await uniqueSlug("category", cap(input.slug || "category", 120), input.id),
    sort: Number(input.sort) || 0,
    showInNav: input.showInNav !== false,
  };
  if (!hasDb) {
    const i = mem.categories.findIndex((c) => c.id === base.id);
    if (i >= 0) mem.categories[i] = base;
    else mem.categories.push(base);
    return base;
  }
  await db();
  const { Category } = models();
  const { id, ...rest } = base;
  if (input.id && mongoose.isValidObjectId(input.id)) {
    const doc = await Category.findByIdAndUpdate(input.id, rest, { new: true }).lean();
    if (doc) return toCategory(doc as Record<string, unknown>);
  }
  const created = await Category.create(rest);
  return toCategory(created.toObject() as Record<string, unknown>);
}

export async function deleteCategory(id: string): Promise<void> {
  if (!hasDb) {
    mem.categories = mem.categories.filter((c) => c.id !== id);
    return;
  }
  await db();
  const { Category } = models();
  await Category.findByIdAndDelete(id);
}

// ---- pages ------------------------------------------------------------------
export async function listPages(): Promise<Page[]> {
  await maybeSeed();
  if (!hasDb) return [...mem.pages];
  try {
    await db();
    const { Page } = models();
    const docs = await Page.find().lean();
    return docs.map((d) => toPage(d as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const pages = await listPages();
  return pages.find((p) => p.slug === slug) || null;
}

export async function savePage(input: Partial<Page>): Promise<Page> {
  const base: Page = {
    id: input.id || randomUUID(),
    title: cap(input.title || "Page", 200),
    slug: await uniqueSlug("page", cap(input.slug || "page", 120), input.id),
    content: cap(input.content, 100000),
    showInFooter: input.showInFooter !== false,
  };
  if (!hasDb) {
    const i = mem.pages.findIndex((p) => p.id === base.id);
    if (i >= 0) mem.pages[i] = base;
    else mem.pages.push(base);
    return base;
  }
  await db();
  const { Page } = models();
  const { id, ...rest } = base;
  if (input.id && mongoose.isValidObjectId(input.id)) {
    const doc = await Page.findByIdAndUpdate(input.id, rest, { new: true }).lean();
    if (doc) return toPage(doc as Record<string, unknown>);
  }
  const created = await Page.create(rest);
  return toPage(created.toObject() as Record<string, unknown>);
}

export async function deletePage(id: string): Promise<void> {
  if (!hasDb) {
    mem.pages = mem.pages.filter((p) => p.id !== id);
    return;
  }
  await db();
  const { Page } = models();
  await Page.findByIdAndDelete(id);
}

// ---- OTT platforms ----------------------------------------------------------
export async function listOttPlatforms(opts: { visibleOnly?: boolean } = {}): Promise<OttPlatform[]> {
  await maybeSeed();
  if (!hasDb) {
    const items = [...mem.ottPlatforms].sort((a, b) => a.order - b.order);
    return opts.visibleOnly ? items.filter((p) => p.visible) : items;
  }
  try {
    await db();
    const { OttPlatform } = models();
    const docs = await OttPlatform.find(opts.visibleOnly ? { visible: { $ne: false } } : {})
      .sort({ order: 1 })
      .lean();
    return docs.map((d) => toOttPlatform(d as Record<string, unknown>));
  } catch {
    return [];
  }
}

export async function getOttPlatformBySlug(slug: string): Promise<OttPlatform | null> {
  const platforms = await listOttPlatforms();
  return platforms.find((p) => p.slug === slug) || null;
}

export async function saveOttPlatform(input: Partial<OttPlatform>): Promise<OttPlatform> {
  const name = cap(input.name || "Platform", 120);
  const colorRaw = String(input.color || "").trim();
  const base: OttPlatform = {
    id: input.id || randomUUID(),
    name,
    slug: await uniqueSlug("ott", cap(input.slug || "platform", 120), input.id),
    shortText: cap(String(input.shortText || "").trim() || name.charAt(0).toUpperCase(), 6),
    logoUrl: safeUrl(input.logoUrl),
    color: /^#[0-9a-fA-F]{6}$/.test(colorRaw) ? colorRaw.toLowerCase() : "#22d3ee",
    order: Math.min(9999, Math.max(-9999, Number(input.order) || 0)),
    visible: input.visible !== false,
  };
  if (!hasDb) {
    const i = mem.ottPlatforms.findIndex((p) => p.id === base.id);
    if (i >= 0) mem.ottPlatforms[i] = base;
    else mem.ottPlatforms.push(base);
    return base;
  }
  await db();
  const { OttPlatform } = models();
  const { id, ...rest } = base;
  if (input.id && mongoose.isValidObjectId(input.id)) {
    const doc = await OttPlatform.findByIdAndUpdate(input.id, rest, { new: true }).lean();
    if (doc) return toOttPlatform(doc as Record<string, unknown>);
  }
  const created = await OttPlatform.create(rest);
  return toOttPlatform(created.toObject() as Record<string, unknown>);
}

export async function deleteOttPlatform(id: string): Promise<void> {
  if (!hasDb) {
    mem.ottPlatforms = mem.ottPlatforms.filter((p) => p.id !== id);
    return;
  }
  await db();
  const { OttPlatform } = models();
  await OttPlatform.findByIdAndDelete(id);
}
