"use client";

import { useEffect, useRef } from "react";

/**
 * Similar Titles poster carousel: auto-advances one poster every ~2s
 * (smooth scroll, loops to start), pauses on hover/touch and for
 * prefers-reduced-motion. Manual swipe/scroll still works.
 */
export default function SimilarCarousel({ children }: { children: React.ReactNode }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const el = rowRef.current;
      if (!el || pausedRef.current) return;
      const first = el.firstElementChild as HTMLElement | null;
      if (!first) return;
      const step = first.offsetWidth + (parseFloat(getComputedStyle(el).columnGap) || 25);
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    }, 2000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      ref={rowRef}
      className="similar-scroll -mx-4 mt-4 flex gap-3.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:gap-[25px] sm:px-0"
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onTouchStart={() => { pausedRef.current = true; }}
      onTouchEnd={() => { setTimeout(() => { pausedRef.current = false; }, 3000); }}
    >
      {children}
    </div>
  );
}
