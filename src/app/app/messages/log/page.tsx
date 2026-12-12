"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page, TABLE_HEAD, TABLE_ROW, TitleBlock } from "@/components/work";
import { Back, Bar, Card, Pill, TONE } from "@/components/work/crm";

const GRID = "grid-cols-[110px_minmax(0,1.2fr)_130px_minmax(0,1.2fr)_minmax(0,1.2fr)_70px]";
const tone = (s: string): keyof typeof TONE => (s === "Failed" ? "red" : s === "Read" ? "green" : s === "Delivered" ? "blue" : "grey");
const when = (iso: string) => { const d = new Date(iso); return { t: d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }), d: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) }; };

/** Message log: every WhatsApp message opened from Keplix, and what happened to it. */
export default function MessageLogPage() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("appointments.manage");
  const [failed, setFailed] = useState(false);
  const q = useQuery({ queryKey: ["crm", "log", failed], queryFn: () => apiC.log(failed), enabled: allowed });
  if (!allowed) return <Page><NoAccess need="See the message log" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const max = Math.max(1, ...(d.split as { v: number }[]).map((s) => s.v));
  return (
    <Page>
      <Back href="/app/messages">WhatsApp messages</Back>
      <TitleBlock title="Message log" subtitle="Every WhatsApp message you opened from Keplix. Delivered and read marks come only when the WhatsApp sending service is on.">
        <Link href="/app/settings/whatsapp" className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">WhatsApp setup</Link>
      </TitleBlock>
      <div className="flex flex-wrap gap-4">
        <Card title="Messages this month" className="flex-[1_1_320px]"><div className="flex items-baseline gap-2"><span className="font-heading text-[34px] font-bold tabular-nums">{d.thisMonth}</span><span className="text-sm text-ink-2">opened in your own WhatsApp</span></div><span className="text-[13px] text-muted">Free. No credits used.</span></Card>
        <Card title={`Where the ${d.thisMonth} went`} className="flex-[1_1_320px]">
          {(d.split as { k: string; v: number }[]).map((s) => <div key={s.k} className="flex items-center gap-3 text-sm"><span className="w-40 truncate">{s.k}</span><Bar pct={(s.v / max) * 100} color="#1d4ed8" /><span className="w-8 text-right tabular-nums">{s.v}</span></div>)}
          {d.split.length === 0 && <span className="text-sm text-ink-2">Nothing sent this month yet.</span>}
        </Card>
      </div>
      <Card title="Messages" aside={<div role="group" aria-label="Filter" className="flex gap-1 rounded-xl bg-[#efece5] p-1">{[false, true].map((f) => <button key={String(f)} type="button" aria-pressed={failed === f} onClick={() => setFailed(f)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${failed === f ? "bg-white" : "text-ink-2"}`}>{f ? "Failed only" : "All"}</button>)}</div>}>
        <div role="table" aria-label="Messages" className="overflow-x-auto"><div className="min-w-[820px]">
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Time</span><span role="columnheader">Customer</span><span role="columnheader">Phone</span><span role="columnheader">Message</span><span role="columnheader">Status</span><span role="columnheader">Credits</span></div>
          {(d.rows as any[]).map((m) => { const w = when(m.at); return (  
            <div role="row" key={m.id} className={`${TABLE_ROW} ${GRID}`}>
              <span role="cell" className="flex flex-col"><span className="font-semibold">{w.t}</span><span className="text-[13px] text-muted">{w.d}</span></span>
              <span role="cell" className="font-semibold">{m.name}</span><span role="cell" className="tabular-nums text-ink-2">{m.phone}</span>
              <span role="cell"><Link href="/app/messages">{m.template}</Link></span>
              <span role="cell" className="flex flex-col gap-0.5"><span><Pill tone={tone(m.status)}>{m.status}</Pill></span>{m.why && <span className="text-[13px] text-muted">{m.why}</span>}</span>
              <span role="cell" className="tabular-nums">{m.credits}</span>
            </div>); })}
          {d.rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">{failed ? "No failed messages. Nice." : "No messages yet. They appear here when you send a reminder, a review request or a campaign."}</div>}
        </div></div>
        <p className="m-0 text-[13px] text-muted">Failed usually means the number is not on WhatsApp or the customer blocked the garage. Fix the number on the customer page and send again.</p>
      </Card>
    </Page>
  );
}
