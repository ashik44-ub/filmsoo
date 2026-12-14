export interface DownloadLink {
  label: string; // e.g. "1080p"
  note: string; // e.g. "Bangla Dubbed ORG" or "Uploading Soon"
  size: string; // e.g. "2.38 GB"
  url: string;
}

export interface Movie {
  id: string;
  title: string;
  slug: string;
  type: "movie" | "series";
  poster: string;
  backdrop: string;
  year: number;
  rating: number; // 0 = unrated
  duration: string; // e.g. "124 min" or "S01 E01-08"
  quality: string; // badge, e.g. "HD [Bangla Dubbed]"
  language: string;
  categories: string[]; // category slugs
  synopsis: string;
  director: string;
  cast: string; // comma separated
  trailerUrl: string; // YouTube watch/embed URL
  watchUrl: string; // embed URL for Watch Online
  downloads: DownloadLink[];
  featured: boolean;
  trending: boolean;
  status: "published" | "draft";
  views: number;
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sort: number;
  showInNav: boolean;
}

export interface Page {
  id: string;
  title: string;
  slug: string;
  content: string; // plain text / simple HTML
  showInFooter: boolean;
}

export interface Settings {
  siteName: string;
  logoText: string;
  tagline: string;
  footerText: string;
  socialFacebook: string;
  socialTwitter: string;
  socialTelegram: string;
  socialYoutube: string;
  // Ads (Adsterra etc.) — admin pastes raw codes
  adPopunder: string;
  adSocialBar: string;
  adHeaderBanner: string;
  adHomeBanner: string;
  adDetailBanner: string;
  adFooterBanner: string;
  // SEO
  seoTitle: string;
  seoDescription: string;
  googleVerification: string; // Search Console meta content value
  analyticsCode: string; // e.g. GA4 snippet, injected in head
}

export const defaultSettings: Settings = {
  siteName: "MoviePeak",
  logoText: "MoviePeak",
  tagline: "Enjoy your movies and series totally free",
  footerText: "All posters and titles belong to their respective owners. This site only indexes links shared by users.",
  socialFacebook: "",
  socialTwitter: "",
  socialTelegram: "",
  socialYoutube: "",
  adPopunder: "",
  adSocialBar: "",
  adHeaderBanner: "",
  adHomeBanner: "",
  adDetailBanner: "",
  adFooterBanner: "",
  seoTitle: "MoviePeak - Enjoy your movies and series totally free",
  seoDescription: "Watch and download Bangla, Hindi and dubbed movies and series in HD quality — 1080p, 720p and 480p.",
  googleVerification: "",
  analyticsCode: "",
};

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90) || "item";
}

export function fmtViews(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
