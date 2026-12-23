"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

/** App top bar (AppTopbar board): search with "/" shortcut, New job, bell with count, help. */
export function Topbar({ canNewJob, placeholder }: { canNewJob: boolean; placeholder: string }) {
  const tr = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const n = useQuery({ queryKey: ["notifications"], queryFn: api.notifications, refetchInterval: 60_000 });
  const unread = n.data?.unread ?? 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && !(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable))) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex items-center gap-2 border-b border-line bg-white px-4 md:flex-wrap md:gap-3 py-3 md:px-8">
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) router.push(`/app/search?q=${encodeURIComponent(q.trim())}`); }}
        className="flex min-h-11 min-w-0 max-w-[520px] flex-1 md:flex-[1_1_320px] items-center gap-2 rounded-xl border border-line bg-sunken px-3">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5f594f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg>
        <label htmlFor="gos-search" className="sr-only">{tr("Search")}</label>
        <input ref={input} id="gos-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
          className="h-[42px] min-w-0 flex-1 border-0 bg-transparent text-[15px] text-ink outline-offset-4 placeholder:text-muted focus:outline-none" />
        <kbd className="hidden rounded-md md:inline border border-line-strong bg-white px-1.5 py-px font-sans text-xs text-muted" aria-hidden>/</kbd>
      </form>
      <div className="ml-auto flex items-center gap-2">
        {canNewJob && (
          <Link href="/app/jobs/new" className="hidden min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-[15px] font-semibold text-white hover:bg-accent-dark md:inline-flex">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>{tr("New job")}
          </Link>
        )}
        <Link href="/app/notifications" aria-label={tr("Notifications, {a} waiting", { a: unread })} className="relative grid h-11 w-11 place-items-center rounded-xl border border-line bg-white text-ink hover:bg-paper">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9zM10 20a2 2 0 0 0 4 0" /></svg>
          {unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">{unread > 99 ? "99+" : unread}</span>}
        </Link>
        <Link href="/app/help" aria-label={tr("Help")} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white text-base font-bold text-ink no-underline hover:bg-paper">?</Link>
      </div>
    </div>
  );
}
