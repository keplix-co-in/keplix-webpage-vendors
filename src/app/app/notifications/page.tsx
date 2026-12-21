"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhNotifs } from "@/components/phone/PhNotifs";
import { api, type FeedItem } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Page, TitleBlock } from "@/components/work";

/** Notifications (Notifications board). Rows come from GET /notifications/feed (live data, role-scoped). "Read" is remembered in this browser. */
const TABS = [tk("All"), tk("Approvals"), tk("Payments"), tk("Staff"), tk("System")] as const;
const COLORS: Record<FeedItem["tone"], [string, string]> = { approve: ["#fdf0c8", "#7a4b05"], pay: ["#d8f3e1", "#135c32"], staff: ["#dde8fd", "#1d3f99"], sys: ["#efece5", "#4a443b"], warn: ["#fde0dc", "#9b1c1c"] };
const ICONS: Record<string, string> = {
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2",
  box: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  book: "M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM4 17a3 3 0 0 1 3-3h11",
  user: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  wrench: "M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  tag: "M3 12V4h8l10 10-8 8zM7.5 7.5h.01",
};
const KEY = "gos-notifications-read";
const subscribe = (cb: () => void) => { window.addEventListener("gos-read", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("gos-read", cb); window.removeEventListener("storage", cb); }; };
const readRaw = () => { try { return localStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; } };

function when(iso: string) {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const diff = Math.round((new Date(day(new Date())).getTime() - new Date(day(d)).getTime()) / 86_400_000);
  if (diff <= 0) return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).replace(/ ([ap]m)/i, " $1").toLowerCase();
  if (diff === 1) return tk("Yesterday");
  if (diff < 7) return d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}

function NotificationsDesk() {
  const tr = useT();
  const can = useCan();
  const q = useQuery({ queryKey: ["notifications", "feed"], queryFn: api.notificationsFeed, refetchInterval: 60_000 });
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const read = useMemo(() => { try { return new Set<string>(JSON.parse(raw)); } catch { return new Set<string>(); } }, [raw]);
  const items = q.data ?? [];
  const shown = items.filter((n) => tab === "All" || n.tab === tab);
  const unread = (t: string) => items.filter((n) => (t === "All" || n.tab === t) && !read.has(n.id)).length;
  const save = (s: Set<string>) => { try { localStorage.setItem(KEY, JSON.stringify([...s].slice(-300))); } catch { /* ignore */ } window.dispatchEvent(new Event("gos-read")); };
  const markAll = () => save(new Set([...read, ...items.map((n) => n.id)]));
  const mech = !can("jobs.view_all") && can("jobs.view_own");
  const note = mech ? tr("You only get news about your own jobs and part requests. No prices, no customer numbers.")
    : !can("jobs.view_all") ? tr("You get payments, UTRs to check and udhaar. Job updates are not sent to you.")
      : can("roles.manage") ? tr("You get everything, including plan, role and audit alerts.")
        : tr("You get approvals, payments and what the team marks done. Roles, plan and audit alerts go to the owner.");

  return (
    <Page>
      <TitleBlock title={tr("Notifications")} subtitle={tr("Things that need you, and things that just happened.")}>
        <button type="button" onClick={markAll} disabled={unread("All") === 0} className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink disabled:cursor-default disabled:opacity-50"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>{tr("Mark all as read")}</button>
      </TitleBlock>
      <div role="tablist" aria-label={tr("Notification type")} className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const on = tab === t;
          return (
            <button key={t} type="button" role="tab" aria-selected={on} onClick={() => setTab(t)} className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-[650] ${on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>
              {tr(t)}<span className={`rounded-full px-2 py-px text-xs tabular-nums text-ink ${on ? "bg-white" : "bg-[#f2efe8]"}`}>{unread(t)}</span>
            </button>
          );
        })}
      </div>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <div className="flex flex-wrap items-start gap-5">
        <section className="flex min-w-0 flex-[999_1_480px] flex-col rounded-2xl border border-line bg-white">
          {shown.map((n, i) => {
            const [bg, fg] = COLORS[n.tone];
            const isNew = !read.has(n.id);
            return (
              <div key={n.id} className={`flex flex-wrap items-center gap-3.5 px-[18px] py-3.5 ${i ? "border-t border-[#f0ece4]" : ""} ${i === 0 ? "rounded-t-2xl" : ""} ${i === shown.length - 1 ? "rounded-b-2xl" : ""}`} style={{ background: isNew ? "#faf8f4" : "#ffffff" }}>
                <span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px]" style={{ background: bg, color: fg }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[n.icon] ?? ICONS.clock} /></svg></span>
                <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-0.5"><span className="text-[15px]" style={{ fontWeight: isNew ? 650 : 500 }}>{isNew && <span className="sr-only">{tr("New:")} </span>}{n.title}</span><span className="text-[13px] text-muted">{n.note}</span></div>
                <span className="text-[13px] tabular-nums text-muted">{tr(when(n.at))}</span>
                <Link href={n.href} onClick={() => save(new Set([...read, n.id]))} className="inline-flex min-h-10 items-center rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink no-underline hover:bg-paper">{n.cta}</Link>
              </div>
            );
          })}
          {!q.isLoading && shown.length === 0 && (
            <div className="flex flex-col items-center gap-1.5 px-6 py-12 text-center">
              <span aria-hidden className="grid size-12 place-items-center rounded-2xl bg-[#f2efe8] text-ink-2"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg></span>
              <span className="text-base font-[650]">{tr("All clear in this tab")}</span><span className="text-sm text-muted">{tr("Nothing needs you right now.")}</span>
            </div>
          )}
        </section>
        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5">
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
            <span className="text-[15px] font-[650]">{tr("Notification settings")}</span>
            <span className="text-sm text-ink-2">{tr("Choose what reaches your phone as a push, and what only shows here.")}</span>
            <Link href="/app/more" className="text-sm font-semibold">{tr("Open my notification settings")}</Link>
          </section>
          <section className="rounded-2xl border border-line bg-white p-[18px] text-sm text-ink-2">{note}</section>
        </aside>
      </div>
    </Page>
  );
}

export default function NotificationsPage() { return <PhoneSplit phone={<PhNotifs />}><NotificationsDesk /></PhoneSplit>; }
