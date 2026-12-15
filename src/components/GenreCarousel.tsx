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
    const gap = el ? parseFloat(getComputedStyle(el).columnGap) || 14 : 14;
    return first ? first.offsetWidth + gap : 0;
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
    "flex h-10 w-8 items-center justify-center text-base leading-none text-neutral-400 transition hover:text-white sm:h-auto sm:w-auto sm:px-1";
  return (
    <section
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onTouchStart={() => { pausedRef.current = true; }}
      onTouchEnd={() => { pausedRef.current = false; resumeAtRef.current = Date.now() + 4000; }}
      onFocus={() => { pausedRef.current = true; }}
      onBlur={() => { pausedRef.current = false; }}
    >
      <div className="mb-4 mt-8 flex items-center justify-between gap-3 sm:mt-9">
        <h2 className="flex min-w-0 items-center gap-2.5 text-lg font-semibold leading-snug text-white sm:text-xl">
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
            className="flex h-[28px] items-center rounded-sm bg-[#4da3e8] px-2.5 text-[11px] font-extrabold uppercase tracking-wider text-white transition hover:brightness-110 sm:h-[19px] sm:px-2 sm:text-[9.5px]"
          >
            See All
          </Link>
        </span>
      </div>
      <div
        ref={rowRef}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:gap-3.5 sm:px-0"
      >
        {children}
      </div>
    </section>
  );
}

/** Fixed-width slot so 5 cards show across on desktop, next ones scroll. */
export function CarouselSlot({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-[42%] shrink-0 snap-start sm:w-[calc(33.333%-10px)] lg:w-[calc(20%-12px)]">
      {children}
    </div>
  );
}
