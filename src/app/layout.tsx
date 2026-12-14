import type { Metadata } from "next";
import "./globals.css";
import { getSettings, listCategories, listPages } from "@/lib/store";
import { Header, Footer } from "@/components/ui";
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
  const [settings, categories, pages] = await Promise.all([
    getSettings(),
    listCategories(),
    listPages(),
  ]);
  const footerPages = pages.filter((p) => p.showInFooter);
  return (
    <html lang="en">
      <head>
        {/* Critical base styles inline: guarantees the dark theme paints
            even if the external stylesheet is delayed or blocked. */}
        <style>{`body{background:#0b0f17;color:#e6ebf5;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0}a{color:inherit;text-decoration:none}img{max-width:100%}`}</style>
        {/* Bare JS analytics code goes in a script tag; full snippets
            (with their own <script> tags) are rendered raw in the body. */}
        {settings.analyticsCode?.trim() && !settings.analyticsCode.includes("<") && (
          <script dangerouslySetInnerHTML={{ __html: settings.analyticsCode }} />
        )}
      </head>
      <body>
        <Header settings={settings} categories={categories} />
        <main className="mx-auto w-full max-w-7xl px-4">{children}</main>
        <Footer settings={settings} pages={footerPages} />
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
