"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

/**
 * Genre section as a 5-across horizontal row with ◀ ▶ arrows beside
 * the SEE ALL button (reference layout). Auto-advances one card every
 * ~2s (smooth scroll, loops to start); pauses on hover/touch/focus
 * and for prefers-reduced-motion so it never fights the user.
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
  const pausedRef = useRef(false);
  const resumeAtRef = useRef(0);

  const step = () => {
    const el = rowRef.current;
    const first = el?.firstElementChild as HTMLElement | null;
    return first ? first.offsetWidth + 14 : 0; // card + gap-3.5
  };

  const scrollBy = (dir: 1 | -1) => {
    const el = rowRef.current;
    if (!el) return;
    resumeAtRef.current = Date.now() + 4000; // don't fight manual scroll
    el.scrollBy({ left: dir * step(), behavior: "smooth" });
  };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const el = rowRef.current;
      if (!el || pausedRef.current || Date.now() < resumeAtRef.current) return;
      if (el.scrollWidth <= el.clientWidth + 8) return; // nothing to scroll
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step(), behavior: "smooth" });
      }
    }, 2000);
    return () => clearInterval(id);
  }, []);

  const arrow =
    "px-1 text-base leading-none text-neutral-400 transition hover:text-white";
  return (
    <section
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onTouchStart={() => { pausedRef.current = true; }}
      onTouchEnd={() => { pausedRef.current = false; resumeAtRef.current = Date.now() + 4000; }}
      onFocus={() => { pausedRef.current = true; }}
      onBlur={() => { pausedRef.current = false; }}
    >
      <div className="mb-4 mt-9 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-xl font-semibold text-white">
          <span className="h-5 w-[3px] shrink-0 bg-cyan-400" aria-hidden="true" />
          {title}
        </h2>
        <span className="flex shrink-0 items-center gap-2">
          <button type="button" aria-label={`Scroll ${title} left`} className={arrow} onClick={() => scrollBy(-1)}>
            ◀
          </button>
          <button type="button" aria-label={`Scroll ${title} right`} className={arrow} onClick={() => scrollBy(1)}>
            ▶
          </button>
          <Link
            href={href}
            className="flex h-[19px] items-center rounded-sm bg-[#4da3e8] px-2 text-[9.5px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110"
          >
            See All
          </Link>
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
