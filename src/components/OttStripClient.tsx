"use client";

import { useState } from "react";
import Link from "next/link";
import type { OttPlatform } from "@/lib/types";

export function OttCircle({ platform, size = 82 }: { platform: OttPlatform; size?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full p-px transition duration-300 group-hover:scale-[1.06] group-hover:brightness-150 group-hover:shadow-[0_0_18px_rgba(0,212,255,0.45)]"
      style={{
        width: size, height: size,
        background: "linear-gradient(135deg,rgba(233,30,156,0.55),rgba(0,212,255,0.55))",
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
          className="flex h-5 shrink-0 cursor-pointer items-center rounded-sm bg-[#4da3e8] px-2 text-[10px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110"
        >
          {expanded ? "Show Less ↑" : "All Platforms →"}
        </button>
      </div>
      <div
        key={expanded ? "expanded" : "collapsed"}
        className={
          expanded
            ? "ott-expand flex flex-wrap justify-center gap-x-4 gap-y-5 pb-2 pt-2.5"
            : "ott-strip flex gap-4 overflow-x-auto pb-2 pt-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        }
      >
        {items.map(({ platform: p, count }) => (
          <Link
            key={p.id}
            href={`/ott/${p.slug}`}
            className="group flex w-[90px] shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative">
              <OttCircle platform={p} />
              <span className="absolute -right-1.5 -top-1 min-w-[24px] rounded-full bg-red-600 px-1.5 py-px text-center text-[11px] font-extrabold leading-tight text-white shadow">
                {count}
              </span>
            </span>
            <span className="w-full truncate text-center text-xs font-semibold text-neutral-200 group-hover:text-white">
              {p.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
