import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./shared";

/** Minimal frame for the public in-app help page. Marketing, plans and pricing live on the main KEPLIX website. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-paper text-ink">
        <nav aria-label="Main" className="mx-auto flex max-w-[1200px] items-center gap-3 px-6 py-3.5">
          <Link href="/" className="inline-flex items-center gap-2.5 text-ink no-underline">
            <Logo />
            <span className="font-heading text-xl font-bold tracking-[-0.02em]">KEPLIX</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/login" className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-[15px] font-semibold text-ink no-underline hover:bg-chip">Sign in</Link>
            <Link href="/signup" className="inline-flex min-h-11 items-center rounded-xl bg-accent px-[18px] text-[15px] font-semibold text-white no-underline hover:bg-accent-dark">Sign up</Link>
          </div>
        </nav>
      </header>
      <div className="font-sans">{children}</div>
    </>
  );
}
