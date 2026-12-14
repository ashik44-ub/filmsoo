import { notFound } from "next/navigation";
import { getPageBySlug } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function StaticPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) notFound();
  const isHtml = /<[a-z][\s\S]*>/i.test(page.content);
  return (
    <article className="mx-auto max-w-3xl pb-10 pt-8">
      <h1 className="text-3xl font-black">{page.title}</h1>
      {isHtml ? (
        <div className="mt-5 space-y-4 leading-relaxed text-[var(--muted)]" dangerouslySetInnerHTML={{ __html: page.content }} />
      ) : (
        <div className="mt-5 space-y-4 leading-relaxed text-[var(--muted)]">
          {page.content.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
        </div>
      )}
    </article>
  );
}
