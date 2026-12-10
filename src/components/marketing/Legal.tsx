import type { ReactNode } from "react";
import { Shell } from "./Chrome";

/** Simple legal page in the site style. Draft text: the owner's lawyer should review before launch. */
export function Legal({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <Shell>
      <main className="mx-auto flex max-w-[760px] flex-col gap-6 px-6 py-20">
        <h1 className="m-0 text-balance font-heading text-[34px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{title}</h1>
        <p className="m-0 text-sm text-muted">Last updated {updated}</p>
        <div className="flex flex-col gap-4 text-base leading-[1.65] text-ink-2">{children}</div>
      </main>
    </Shell>
  );
}
export const H = ({ children }: { children: ReactNode }) => <h2 className="m-0 mt-4 font-heading text-2xl font-semibold tracking-[-0.02em] text-ink">{children}</h2>;
