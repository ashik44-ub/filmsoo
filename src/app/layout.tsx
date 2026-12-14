import type { Metadata } from "next";
import "./globals.css";
import { getSettings, listCategories, listMovies, listPages } from "@/lib/store";
import { Header, Footer, CategoryNav } from "@/components/ui";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: s.seoTitle || s.siteName,
    description: s.seoDescription,
    alternates: { canonical: "/" },
    verification: s.googleVerification ? { google: s.googleVerification } : undefined,
    openGraph: {
      title: s.seoTitle || s.siteName,
      description: s.seoDescription,
      type: "website",
      url: "/",
      siteName: s.siteName,
    },
    twitter: {
      card: "summary",
      title: s.seoTitle || s.siteName,
      description: s.seoDescription,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, categories, pages, catalogue] = await Promise.all([
    getSettings(),
    listCategories(),
    listPages(),
    listMovies({ publishedOnly: true, limit: 1 }),
  ]);
  const footerPages = pages.filter((p) => p.showInFooter);
  return (
    <html lang="en">
      <head>
        {/* Critical base styles inline: guarantees the dark theme paints
            even if the external stylesheet is delayed or blocked. */}
        <style>{`body{background:#000;color:#f1f5ff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0}a{color:inherit;text-decoration:none}img{max-width:100%}`}</style>
        {/* Bare JS analytics code goes in a script tag; full snippets
            (with their own <script> tags) are rendered raw in the body. */}
        {settings.analyticsCode?.trim() && !settings.analyticsCode.includes("<") && (
          <script dangerouslySetInnerHTML={{ __html: settings.analyticsCode }} />
        )}
      </head>
      <body id="top">
        <Header
          settings={settings}
          howToHref={pages.some((p) => p.slug === "how-to-download") ? "/page/how-to-download" : "/page/about"}
        />
        <div className="page-panel mx-auto w-full max-w-[1270px] px-4">
          <CategoryNav settings={settings} categories={categories} pages={pages} totalCount={catalogue.total} />
          <main>{children}</main>
          <Footer settings={settings} pages={footerPages} />
        </div>
        {settings.analyticsCode?.trim() && settings.analyticsCode.includes("<") && (
          <div dangerouslySetInnerHTML={{ __html: settings.analyticsCode }} />
        )}
        {settings.adPopunder?.trim() && (
          <div dangerouslySetInnerHTML={{ __html: settings.adPopunder }} />
        )}
        {settings.adSocialBar?.trim() && (
          <div dangerouslySetInnerHTML={{ __html: settings.adSocialBar }} />
        )}
      </body>
    </html>
  );
}
