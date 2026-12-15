"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/**
 * Header nav dropdown: opens on hover (desktop, CSS) and on tap/click
 * (touch) via the toggle button. The menu's first item is the section
 * landing page, so nothing is lost by the label being a toggle.
 */
export default function NavDropdown({
  label,
  items,
  scrollable = false,
}: {
  label: string;
  items: { href: string; label: string }[];
  scrollable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("touchstart", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("touchstart", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span ref={ref} className="nav-drop group relative shrink-0">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="nav-drop-label inline-flex min-h-[40px] cursor-pointer items-center gap-1 py-2 text-[15px] font-medium text-[#cbd5e1] transition hover:text-white group-hover:text-blue-400 lg:min-h-0 lg:py-0"
      >
        {label}{" "}
        <span aria-hidden="true" className="align-middle text-[9px]">▼</span>
      </button>
      <span
        className={`nav-drop-menu absolute left-0 top-full z-50 min-w-[190px] max-w-[calc(100vw-2rem)] pt-2 transition duration-200 ${
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible translate-y-1 opacity-0 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100"
        }`}
      >
        <span
          className={`block overflow-hidden rounded-md bg-black/90 py-1.5 shadow-2xl backdrop-blur ${
            scrollable ? "max-h-[70vh] overflow-y-auto" : ""
          }`}
        >
          {items.map((it) => (
            <Link
              key={it.href + it.label}
              href={it.href}
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm font-medium text-neutral-200 transition hover:bg-white/10 hover:text-blue-400 lg:py-2"
            >
              {it.label}
            </Link>
          ))}
        </span>
      </span>
    </span>
  );
}
