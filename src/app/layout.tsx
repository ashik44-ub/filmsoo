import type { Metadata } from "next";
import "./globals.css";
import { getSettings, listCategories, listPages } from "@/lib/store";
import { Header, Footer } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: s.seoTitle || s.siteName,
    description: s.seoDescription,
    verification: s.googleVerification ? { google: s.googleVerification } : undefined,
    openGraph: { title: s.seoTitle || s.siteName, description: s.seoDescription, type: "website" },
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
        {settings.analyticsCode?.trim() && (
          <script dangerouslySetInnerHTML={{ __html: settings.analyticsCode }} />
        )}
      </head>
      <body>
        <Header settings={settings} categories={categories} />
        <main className="mx-auto w-full max-w-7xl px-4">{children}</main>
        <Footer settings={settings} pages={footerPages} />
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
