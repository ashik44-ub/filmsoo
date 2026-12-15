import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSettings, listCategories, listPages } from "@/lib/store";
import BackToTop from "@/components/BackToTop";
import { Header, Footer } from "@/components/ui";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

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
  const [settings, pages, categories] = await Promise.all([getSettings(), listPages(), listCategories()]);
  const footerPages = pages.filter((p) => p.showInFooter);
  return (
    <html lang="en">
      <head>
        {/* Critical base styles inline: guarantees the dark theme paints
            even if the external stylesheet is delayed or blocked. */}
        <style>{`html,body{overflow-x:clip}body{background:#000;color:#f1f5ff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;-webkit-text-size-adjust:100%}a{color:inherit;text-decoration:none}img,video,iframe{max-width:100%}`}</style>
        {/* Bare JS analytics code goes in a script tag; full snippets
            (with their own <script> tags) are rendered raw in the body. */}
        {settings.analyticsCode?.trim() && !settings.analyticsCode.includes("<") && (
          <script dangerouslySetInnerHTML={{ __html: settings.analyticsCode }} />
        )}
      </head>
      <body id="top">
        <Header
          settings={settings}
          categories={categories}
          howToHref={pages.some((p) => p.slug === "how-to-download") ? "/page/how-to-download" : "/page/about"}
        />
        <div className="page-panel mx-auto w-full max-w-[1270px] px-4">
          <main>{children}</main>
          <Footer settings={settings} pages={footerPages} />
        </div>
        {settings.analyticsCode?.trim() && settings.analyticsCode.includes("<") && (
          <div dangerouslySetInnerHTML={{ __html: settings.analyticsCode }} />
        )}
        {settings.adPopunder?.trim() && (
          <div className="ad-inject" dangerouslySetInnerHTML={{ __html: settings.adPopunder }} />
        )}
        <BackToTop />
        {settings.adSocialBar?.trim() && (
          <div className="ad-inject" dangerouslySetInnerHTML={{ __html: settings.adSocialBar }} />
        )}
      </body>
    </html>
  );
}
