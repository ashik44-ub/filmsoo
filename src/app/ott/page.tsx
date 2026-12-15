import type { Metadata } from "next";
import Link from "next/link";
import { getSettings, listMovies, listOttPlatforms } from "@/lib/store";
import { OttCircle, SectionTitle, Sidebar, SiteCategoryNav } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: `Watch by OTT - ${settings.siteName}`,
    description: `Browse movies and series by OTT platform on ${settings.siteName}.`,
    alternates: { canonical: "/ott" },
  };
}

export default async function OttIndexPage() {
  const platforms = await listOttPlatforms({ visibleOnly: true });
  const counts = await Promise.all(
    platforms.map(async (p) => (await listMovies({ publishedOnly: true, platform: p.slug, limit: 1 })).total)
  );

  return (
    <>
    <SiteCategoryNav />
    <div className="grid gap-6 pb-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
      <div className="min-w-0">
        <SectionTitle>Watch by OTT</SectionTitle>
        {platforms.length === 0 ? (
          <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-8 text-center text-[var(--muted)]">
            No OTT platforms yet.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-x-2 gap-y-7 pt-2 sm:grid-cols-4 sm:gap-x-3 lg:grid-cols-5">
            {platforms.map((p, i) => (
              <Link key={p.id} href={`/ott/${p.slug}`} className="ott-link group flex min-w-0 flex-col items-center gap-1.5 py-1">
                <span className="relative">
                  <OttCircle platform={p} />
                  {counts[i] > 0 && (
                    <span className="absolute -right-1 -top-1 min-w-[22px] rounded-full bg-red-600 px-1 py-px text-center text-[11px] font-extrabold leading-tight text-white shadow">
                      {counts[i]}
                    </span>
                  )}
                </span>
                <span className="w-full truncate text-center text-[13px] font-semibold text-neutral-200 group-hover:text-white">
                  {p.name}
                </span>
                <span className="text-xs text-neutral-500">{counts[i]} titles</span>
              </Link>
            ))}
          </div>
        )}
      </div>
      <Sidebar />
    </div>
    </>
  );
}
