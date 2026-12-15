"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";

/**
 * Reference-style hero carousel: 2 landscape cards visible on desktop
 * (1 on mobile), auto-advances ONE card every 2s with a ~600ms slide,
 * infinite loop via cloned leading slides, pause on hover/touch,
 * pair dots (ceil(n/2)) with elongated white active pill.
 * Autoplay is disabled for prefers-reduced-motion.
 */
export default function HeroSlider({ children }: { children: React.ReactNode }) {
  const slides = Children.toArray(children);
  const n = slides.length;
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const pausedRef = useRef(false);
  const resumeAtRef = useRef(0);
  const touchXRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const advance = useCallback(() => {
    setAnimate(true);
    setIndex((i) => i + 1);
  }, []);

  // Autoplay: one card every 2000ms.
  useEffect(() => {
    if (n <= 2 || reducedMotion()) return;
    const id = setInterval(() => {
      if (!pausedRef.current && Date.now() >= resumeAtRef.current) advance();
    }, 2000);
    return () => clearInterval(id);
  }, [n, advance]);

  // Loop reset: once we have slid onto the clones (index === n),
  // snap back to 0 without animation after the slide finishes.
  useEffect(() => {
    if (index < n) return;
    timerRef.current = setTimeout(() => {
      setAnimate(false);
      setIndex(0);
    }, 620);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [index, n]);

  if (n === 0) return null;

  const loop = n > 2;
  const rendered = loop ? [...slides, ...slides.slice(0, 2)] : slides;
  const dotCount = Math.ceil(n / 2);
  const activeDot = Math.floor((index % n) / 2);

  const go = (dir: 1 | -1) => {
    resumeAtRef.current = Date.now() + 4000;
    setAnimate(true);
    setIndex((i) => {
      const cur = ((i % n) + n) % n;
      return dir === 1 ? cur + 1 : Math.max(0, cur - 1);
    });
  };

  const goToPair = (dot: number) => {
    setAnimate(true);
    setIndex(Math.min(dot * 2, n - 1));
  };

  return (
    <div
      onMouseEnter={() => { pausedRef.current = true; }}
      onMouseLeave={() => { pausedRef.current = false; }}
      onTouchStart={(e) => {
        pausedRef.current = true;
        touchXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        pausedRef.current = false;
        resumeAtRef.current = Date.now() + 4000;
        const startX = touchXRef.current;
        touchXRef.current = null;
        const endX = e.changedTouches[0]?.clientX;
        if (startX == null || endX == null) return;
        const dx = endX - startX;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="-mx-2 overflow-hidden">
        <div
          className="hero-track flex"
          style={{
            transform: `translateX(calc(var(--hero-slide) * ${-index}))`,
            transition: animate && !reducedMotion() ? "transform 600ms ease" : "none",
          }}
        >
          {rendered.map((slide, i) => (
            <div key={i} className="w-full shrink-0 px-2 sm:w-1/2" aria-hidden={i >= n || undefined}>
              {slide}
            </div>
          ))}
        </div>
      </div>
      {dotCount > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {Array.from({ length: dotCount }, (_, d) => (
            <button
              key={d}
              type="button"
              aria-label={`Go to slides ${d * 2 + 1}–${Math.min(d * 2 + 2, n)}`}
              onClick={() => goToPair(d)}
              className="flex h-8 items-center justify-center px-0.5 sm:h-6"
            >
              <span
                aria-hidden="true"
                className={`block h-2 rounded-full transition-all duration-300 ${
                  d === activeDot ? "w-7 bg-white" : "w-2 bg-white/30 hover:bg-white/60"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
