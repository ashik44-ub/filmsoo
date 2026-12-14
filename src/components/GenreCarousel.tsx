"use client";

import { useRef } from "react";
import Link from "next/link";

/**
 * Genre section as a 5-across horizontal scroll row with ◀ ▶ arrows
 * beside the SEE ALL button (reference layout). Cards are passed in as
 * server-rendered children, each wrapped in a snap-aligned slot.
 */
export default function GenreCarousel({
  title,
  href,
  children,
}: {
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: 1 | -1) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  const arrow =
    "px-1 text-base leading-none text-neutral-400 transition hover:text-white";
  return (
    <section>
      <div className="mb-4 mt-9 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-xl font-semibold text-white">
          <span className="h-5 w-[3px] shrink-0 bg-cyan-400" aria-hidden="true" />
          {title}
        </h2>
        <span className="flex shrink-0 items-center gap-2">
          <Link
            href={href}
            className="flex h-[19px] items-center rounded-sm bg-[#4da3e8] px-2 text-[9.5px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110"
          >
            See All
          </Link>
          <button type="button" aria-label={`Scroll ${title} left`} className={arrow} onClick={() => scrollBy(-1)}>
            ◀
          </button>
          <button type="button" aria-label={`Scroll ${title} right`} className={arrow} onClick={() => scrollBy(1)}>
            ▶
          </button>
        </span>
      </div>
      <div
        ref={rowRef}
        className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
}

/** Fixed-width slot so 5 cards show across on desktop, next ones scroll. */
export function CarouselSlot({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-[calc(50%-7px)] shrink-0 snap-start sm:w-[calc(33.333%-10px)] lg:w-[calc(20%-12px)]">
      {children}
    </div>
  );
}
