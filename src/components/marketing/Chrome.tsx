import Link from "next/link";
import type { ReactNode } from "react";

export function SiteHeader() {
  return (
    <header className="bg-night text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between p-4">
        <Link href="/" className="font-heading text-xl font-bold text-accent">Garage OS</Link>
        <nav aria-label="Site" className="flex items-center gap-4 text-sm">
          <Link href="/pricing">Pricing</Link>
          <Link href="/login">Log in</Link>
          <Link href="/signup" className="rounded-lg bg-accent px-3 py-2 font-semibold">Start free</Link>
        </nav>
      </div>
    </header>
  );
}
export function SiteFooter() {
  return <footer className="mt-16 border-t border-line p-6 text-center text-sm text-muted">© Garage OS · Made for Indian garages</footer>;
}
export function Shell({ children }: { children: ReactNode }) {
  return <><SiteHeader />{children}<SiteFooter /></>;
}
