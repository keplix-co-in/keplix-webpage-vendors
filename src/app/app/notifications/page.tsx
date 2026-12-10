"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Notice } from "@/lib/api";
import { Card, ErrorNote, Loading, PageHeader } from "@/components/ui";

const TONE: Record<Notice["tone"], string> = { warn: "bg-[#fdf0c8] text-[#7a4b05]", info: "bg-[#dde8fd] text-[#1d3f99]", ok: "bg-[#d8f3e1] text-[#135c32]", bad: "bg-[#fde0dc] text-[#9b1c1c]" };
const TABS: { key: string; name: string; kinds: string[] }[] = [
  { key: "all", name: "All", kinds: [] },
  { key: "money", name: "Money", kinds: ["utr", "udhaar"] },
  { key: "jobs", name: "Jobs", kinds: ["ready", "estimate", "mine", "appt"] },
  { key: "stock", name: "Stock", kinds: ["lowstock"] },
];
const CTA: Record<string, string> = { utr: "Check UTRs", ready: "Open jobs", estimate: "Open jobs", mine: "My jobs", appt: "Appointments", lowstock: "See parts", udhaar: "Open udhaar" };

/** Notifications (Notifications board). Built live from garage data, so a notice goes away when the work is done. */
export default function NotificationsPage() {
  const q = useQuery({ queryKey: ["notifications"], queryFn: api.notifications });
  const [tab, setTab] = useState("all");
  const all = q.data?.notifications ?? [];
  const t = TABS.find((x) => x.key === tab)!;
  const items = t.kinds.length ? all.filter((n) => t.kinds.includes(n.kind)) : all;
  return (
    <>
      <PageHeader title="Notifications" subtitle="Things that need you right now." />
      <div role="tablist" aria-label="Notification type" className="mb-5 flex flex-wrap gap-2">
        {TABS.map((x) => {
          const c = x.kinds.length ? all.filter((n) => x.kinds.includes(n.kind)).length : all.length;
          return (
            <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold ${tab === x.key ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink"}`}>
              {x.name}<span className={`rounded-full px-1.5 text-xs ${tab === x.key ? "bg-white/20" : "bg-chip"}`}>{c}</span>
            </button>
          );
        })}
      </div>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="flex flex-col gap-2.5">
          {items.map((n) => (
            <div key={n.kind} className="flex flex-wrap items-center gap-3.5 rounded-xl border border-line-soft bg-paper p-3">
              <span className={`grid h-10 w-10 flex-none place-items-center rounded-[10px] text-sm font-bold ${TONE[n.tone]}`}>{n.count}</span>
              <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5"><span className="text-[15px] font-semibold">{n.title}</span><span className="text-[13px] text-muted">{n.note}</span></span>
              <Link href={n.href} className="inline-flex min-h-10 items-center rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold hover:bg-paper">{CTA[n.kind] ?? "Open"}</Link>
            </div>
          ))}
          {!q.isLoading && items.length === 0 && (
            <div className="flex flex-col items-center gap-1 py-10 text-center"><span className="font-semibold">All clear in this tab</span><span className="text-sm text-muted">Nothing needs you right now.</span></div>
          )}
        </Card>
        <aside className="flex flex-col gap-3">
          <Card><p className="text-sm text-ink-2">You only see notices for the work your role can open. They update every minute and clear by themselves once the work is done.</p></Card>
        </aside>
      </div>
    </>
  );
}
