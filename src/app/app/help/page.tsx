"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCan } from "@/hooks/useMe";
import { ARTICLES, VIDEOS } from "@/components/help/articles";
import { whatsappHref } from "@/components/marketing/shared";
import { Page } from "@/components/work";

/** Help (AppHelp board): the help panel from the top-bar "?" button. Mechanics see articles for their own screens. */
export default function HelpPage() {
  const tr = useT();
  const router = useRouter();
  const can = useCan();
  const mech = !can("jobs.view_all") && can("jobs.view_own");
  const base = ARTICLES.filter((a) => (mech ? a.forMechanic : !a.forMechanic));
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const s = q.trim().toLowerCase();
  const list = (s ? base.filter((a) => `${a.t} ${a.body} ${a.topic} ${tr(a.t)} ${tr(a.body)}`.toLowerCase().includes(s)) : base).slice(0, s ? 8 : 4);
  const wa = whatsappHref();
  const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold text-ink no-underline hover:bg-paper";
  return (
    <Page>
      <aside role="dialog" aria-label={tr("Help")} className="ml-auto flex w-full max-w-[440px] flex-col gap-[18px] rounded-[20px] border border-line bg-white p-6 shadow-[0_1px_2px_rgba(23,20,15,.05),0_24px_48px_-16px_rgba(23,20,15,.25)]">
        <div className="flex items-center justify-between gap-3">
          <h1 className="m-0 font-heading text-[22px] font-bold tracking-[-0.02em]">{tr("How can we help?")}</h1>
          <button type="button" aria-label={tr("Close help")} onClick={() => router.back()} className="grid size-11 cursor-pointer place-items-center rounded-xl border border-line bg-white text-ink"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="h-q" className="text-[13px] font-semibold text-ink-2">{tr("Search help")}</label>
          <input id="h-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("For example: send estimate on WhatsApp")} className="h-11 w-full box-border rounded-[10px] border border-line-strong bg-white px-3 text-[15px] text-ink" />
        </div>
        <div className="flex flex-col">
          <span className="pb-1.5 text-[13px] font-[650] text-ink-2">{s ? tr("Results") : mech ? tr("Top articles for mechanics") : tr("Top articles")}</span>
          {list.map((a) => (
            <div key={a.t} className="border-t border-[#f0ece4]">
              <button type="button" aria-expanded={open === a.t} onClick={() => setOpen(open === a.t ? null : a.t)} className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent py-2 text-left">
                <span className="flex flex-col"><span className="text-[15px] font-semibold text-ink">{tr(a.t)}</span><span className="text-[13px] text-muted">{tr("{a} min read", { a: a.mins })}</span></span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`flex-none text-muted transition-transform ${open === a.t ? "rotate-90" : ""}`}><path d="M9 6l6 6-6 6" /></svg>
              </button>
              {open === a.t && <p className="m-0 pb-3 text-sm leading-relaxed text-ink-2">{tr(a.body)}</p>}
            </div>
          ))}
          {list.length === 0 && <span className="border-t border-[#f0ece4] py-4 text-sm text-ink-2">{tr("No article matches. Try another word, or ask us below.")}</span>}
        </div>
        {!mech && (
          <div className="flex flex-col">
            <span className="pb-1.5 text-[13px] font-[650] text-ink-2">{tr("Video guides")}</span>
            {VIDEOS.slice(0, 2).map((v) => (
              <Link key={v.t} href="/help" className="flex min-h-12 items-center justify-between gap-3 border-t border-[#f0ece4] text-[15px] font-semibold text-ink no-underline"><span>{tr(v.t)}</span><span className="text-[13px] font-normal text-muted">{v.len.startsWith("1") ? tr("1 min") : tr("3 min")}</span></Link>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-2 rounded-xl bg-paper p-3.5">
          <span className="text-[15px] font-[650]">{tr("Talk to a person")}</span>
          <span className="text-[13px] text-ink-2">{tr("Reply on WhatsApp or email, usually the same day.")}</span>
          <div className="flex flex-wrap gap-2">
            {<a href={wa ?? "mailto:support@keplix.co.in"} target="_blank" rel="noreferrer" className={btn}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 5h16v11H9l-5 4z" /></svg>{tr("Chat on WhatsApp")}</a>}
            <a href="mailto:support@keplix.co.in" className={btn}>{tr("Contact")}</a>
          </div>
        </div>
        <div className="flex flex-col gap-1"><span className="text-[15px] font-[650]">{tr("What is new")}</span><span className="text-sm text-ink-2">{tr("Search from the top bar, a bell that shows what needs you right now, and a workload board for your mechanics.")}</span></div>
      </aside>
      <p className="m-0 text-[13px] text-muted">{tr("See the latest changes in the")} <Link href="/help">{tr("changelog")}</Link>{tr(". Opened from the help button in the top bar. Everyone can open help; mechanics see articles for their own screens.")} <Link href="/help">{tr("Help centre")}</Link> · <Link href="/app/today">{tr("Today")}</Link></p>
    </Page>
  );
}
