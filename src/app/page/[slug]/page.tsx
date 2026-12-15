import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPageBySlug, getSettings } from "@/lib/store";
import { SiteCategoryNav } from "@/components/ui";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [page, settings] = await Promise.all([getPageBySlug(slug), getSettings()]);
  if (!page) return { title: settings.siteName };
  return {
    title: `${page.title} - ${settings.siteName}`,
    alternates: { canonical: `/page/${page.slug}` },
  };
}

export const dynamic = "force-dynamic";

export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) notFound();
  const isHtml = /<[a-z][\s\S]*>/i.test(page.content);
  return (
    <>
    <SiteCategoryNav />
    <article className="mx-auto max-w-3xl break-words pb-10 pt-6 sm:pt-8">
      <h1 className="break-words text-2xl font-black leading-tight sm:text-3xl">{page.title}</h1>
      {isHtml ? (
        <div className="mt-5 space-y-4 leading-relaxed text-[var(--muted)] [&_img]:h-auto [&_img]:max-w-full [&_table]:block [&_table]:overflow-x-auto [&_pre]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: page.content }} />
      ) : (
        <div className="mt-5 space-y-4 leading-relaxed text-[var(--muted)]">
          {page.content.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
      )}
    </article>
    </>
  );
}
