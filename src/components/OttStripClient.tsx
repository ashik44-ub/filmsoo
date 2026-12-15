"use client";

import { useState } from "react";
import Link from "next/link";
import type { OttPlatform } from "@/lib/types";

export function OttCircle({ platform, size = 82 }: { platform: OttPlatform; size?: number }) {
  return (
    <span
      className="ott-circle flex shrink-0 items-center justify-center rounded-full p-[3px]"
      style={{
        width: size, height: size,
        background: "linear-gradient(135deg,#ff1493,#ff8a00 30%,#2ee66b 55%,#00d4ff 80%,#7a5cff)",
      }}
    >
      {platform.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={platform.logoUrl} alt={platform.name} className="h-full w-full rounded-full object-cover" loading="lazy" />
      ) : (
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#070b1f] text-lg font-extrabold text-white">
          {platform.shortText}
        </span>
      )}
    </span>
  );
}

export interface OttStripItem {
  platform: OttPlatform;
  count: number;
}

/**
 * "WATCH BY OTT" strip: collapsed = one horizontal scroll row with right
 * fade; "ALL PLATFORMS →" expands in place to wrapped centred rows and
 * becomes "SHOW LESS ↑" (reference behaviour, no navigation).
 */
export default function OttStripClient({ items }: { items: OttStripItem[] }) {
  const [expanded, setExpanded] = useState(false);
  if (items.length === 0) return null;
  return (
    <section className="pt-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-white">
          <span className="h-4 w-[3px] shrink-0 bg-cyan-400" aria-hidden="true" />
          Watch by OTT
        </h2>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="flex h-8 shrink-0 cursor-pointer items-center rounded-sm bg-[#4da3e8] px-2.5 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110 sm:h-5 sm:px-2 sm:text-[10px]"
        >
          {expanded ? "Show Less ↑" : "All Platforms →"}
        </button>
      </div>
      <div
        key={expanded ? "expanded" : "collapsed"}
        className={
          expanded
            ? "ott-expand flex flex-wrap justify-center gap-x-4 gap-y-5 pb-2 pt-2.5 sm:gap-x-5"
            : "ott-strip -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 pt-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:gap-5 sm:px-0"
        }
      >
        {items.map(({ platform: p, count }) => (
          <Link
            key={p.id}
            href={`/ott/${p.slug}`}
            className="ott-link group flex w-[78px] shrink-0 flex-col items-center gap-1.5 sm:w-[92px]"
          >
            <span className="relative">
              <OttCircle platform={p} />
              <span className="absolute -right-1.5 -top-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-red-600 px-1.5 text-center text-[11px] font-extrabold leading-none text-white shadow">
                {count}
              </span>
            </span>
            <span className="w-full truncate text-center text-[13px] font-semibold text-neutral-200 group-hover:text-white">
              {p.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
