"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type FeedItem } from "@/lib/api";
import { feedIcon } from "@/lib/feedIcons";
import { PhFilters } from "./index";
import { serverLine, serverText } from "@/lib/serverText";

/** Ph-Notifications: All / Unread / Money, one row per event, "Mark all as read". Read state is the same one the desktop page keeps. */
const KEY = "gos-notifications-read";
const sub = (cb: () => void) => { window.addEventListener("gos-read", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("gos-read", cb); window.removeEventListener("storage", cb); }; };
const raw = () => { try { return localStorage.getItem(KEY) ?? "[]"; } catch { return "[]"; } };
const TINT: Record<FeedItem["tone"], [string, string]> = { approve: ["#fdf0c8", "#7a4b05"], pay: ["#d8f3e1", "#135c32"], staff: ["#dde8fd", "#1d3f99"], sys: ["#efece5", "#4a443b"], warn: ["#fde0dc", "#9b1c1c"] };
function when(iso: string) {
  const d = new Date(iso); const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const diff = Math.round((new Date(day(new Date())).getTime() - new Date(day(d)).getTime()) / 86_400_000);
  if (diff <= 0) return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toLowerCase();
  return diff === 1 ? tk("Yesterday") : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
}
export function PhNotifs() {
  const tr = useT();
  const q = useQuery({ queryKey: ["notifications", "feed"], queryFn: api.notificationsFeed, refetchInterval: 60_000 });
  const [f, setF] = useState("All");
  const r = useSyncExternalStore(sub, raw, () => "[]");
  const read = useMemo(() => { try { return new Set<string>(JSON.parse(r)); } catch { return new Set<string>(); } }, [r]);
  const items = q.data ?? [];
  const shown = items.filter((n) => (f === "All" ? true : f === "Unread" ? !read.has(n.id) : n.tab === "Payments"));
  const markAll = () => { try { localStorage.setItem(KEY, JSON.stringify([...new Set([...read, ...items.map((n) => n.id)])].slice(-300))); } catch { /* ignore */ } window.dispatchEvent(new Event("gos-read")); };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <Link href="/app/more" aria-label={tr("Back to More")} className="grid size-11 place-items-center rounded-xl border border-line bg-white text-ink"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg></Link>
        <div className="flex flex-col"><h1 className="m-0 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">{tr("Notifications")}</h1><p className="m-0 text-sm text-ink-2">{tr("What happened since you last looked.")}</p></div>
      </div>
      <PhFilters label={tr("Filter notifications")} options={[tk("All"), tk("Unread"), tk("Money")]} value={f} onChange={setF} />
      <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
        {shown.map((n, i) => { const [bg, fg] = TINT[n.tone]; return (
          <Link key={n.id} href={n.href} className={`flex min-h-[60px] items-center gap-3 px-3.5 py-2.5 text-ink no-underline ${i ? "border-t border-line-soft" : ""}`} style={{ background: read.has(n.id) ? "#fff" : "#fffaf3" }}>
            <span aria-hidden className="grid size-9 flex-none place-items-center rounded-[10px]" style={{ background: bg, color: fg }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={feedIcon(n.icon)} /></svg></span>
            <span className="flex min-w-0 flex-1 flex-col"><span className="text-sm" style={{ fontWeight: read.has(n.id) ? 500 : 650 }}>{serverText(tr, n.title)}</span><span className="text-[13px] text-ink-2">{serverLine(tr, n.note)}</span></span>
            <span className="flex-none text-xs text-muted">{tr(when(n.at))}</span>
          </Link>); })}
        {q.isSuccess && shown.length === 0 && <p className="m-0 p-4 text-sm text-ink-2">{tr("Nothing here.")}</p>}
      </div>
      <button type="button" onClick={markAll} className="min-h-12 cursor-pointer rounded-xl border border-[#d4cec2] bg-white text-[15px] font-semibold">{tr("Mark all as read")}</button>
    </div>
  );
}
