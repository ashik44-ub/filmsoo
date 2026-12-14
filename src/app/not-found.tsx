import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="text-6xl font-black text-[var(--accent)]">404</p>
      <h1 className="mt-3 text-2xl font-black">Page not found</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        This title may have been removed or the link is wrong.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn">🏠 Home</Link>
        <Link href="/browse" className="btn secondary">Browse movies</Link>
      </div>
    </div>
  );
}
