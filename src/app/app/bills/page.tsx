"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type Bill } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Chip, FOOT_NOTE, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, type Tone } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

type Tab = "all" | "unpaid" | "utr" | "paid";
const GRID = "grid-cols-[minmax(0,.8fr)_minmax(0,.9fr)_minmax(0,1.4fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,.9fr)]";

function Bills() {
  const can = useCan(); const { data: me } = useMe();
  const [tab, setTab] = useState<Tab>(useSearchParams().get("unpaid") ? "unpaid" : "all");
  const allowed = can("bills.view");
  const q = useQuery({ queryKey: ["bills", "all"], queryFn: () => api.bills(), enabled: allowed });
  const pend = useQuery({ queryKey: ["payments", "pending"], queryFn: () => api.payments("pending"), enabled: allowed && can("payments.view") });
  if (!allowed) return <Page><NoAccess need="View bills" role={me?.role.name} person={me?.user.name} /></Page>;
  const bills = q.data ?? [];
  const utrIds = new Set((pend.data ?? []).map((p) => p.billId));
  const kind = (b: Bill): "cancelled" | "utr" | "paid" | "unpaid" | "partial" => b.status === "cancelled" ? "cancelled" : utrIds.has(b.id) ? "utr" : b.balancePaise <= 0 ? "paid" : b.paidPaise > 0 ? "partial" : "unpaid";
  const live = bills.filter((b) => b.status !== "cancelled");
  const tabFn: Record<Tab, (b: Bill) => boolean> = { all: () => true, unpaid: (b) => b.status === "issued" && b.balancePaise > 0, utr: (b) => utrIds.has(b.id), paid: (b) => b.status === "issued" && b.balancePaise <= 0 };
  const rows = bills.filter(tabFn[tab]);
  const sum = (f: (b: Bill) => number) => live.reduce((s, b) => s + f(b), 0);
  const tabs: { v: Tab; label: string; n: number }[] = [{ v: "all", label: "All", n: bills.length }, { v: "unpaid", label: "Unpaid", n: bills.filter(tabFn.unpaid).length }, ...(can("payments.view") ? [{ v: "utr" as Tab, label: "UTR to check", n: bills.filter(tabFn.utr).length }] : []), { v: "paid", label: "Paid", n: bills.filter(tabFn.paid).length }];
  const chip: Record<string, [string, Tone]> = { cancelled: ["Cancelled", "received"], utr: ["UTR to check", "estimate"], paid: ["Paid", "done"], unpaid: ["Unpaid", "estimate"], partial: ["Part paid", "estimate"] };
  return (
    <Page>
      <TitleBlock title="Bills" subtitle="Every GST bill you made. Money goes straight to your UPI ID, Garage OS takes nothing." />
      <div className={TILE_GRID}>
        <Tile label={`Billed (these ${live.length} bills)`} value={formatPaise(sum((b) => b.totalPaise))} note={`${live.length} bills`} />
        <Tile label="Received" value={formatPaise(sum((b) => b.paidPaise))} note="All payments so far" color="#15803d" />
        {can("payments.view") && <Tile label="UTR to check" value={String(utrIds.size)} note={utrIds.size === 1 ? "1 payment" : `${utrIds.size} payments`} color="#7a4b05" />}
        <Tile label="Still to collect" value={formatPaise(sum((b) => b.balancePaise))} note={`${bills.filter(tabFn.unpaid).length} bills`} color="#b42318" />
      </div>
      <div role="group" aria-label="Filter bills" className="flex flex-wrap gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
        {tabs.map((t) => <button key={t.v} type="button" aria-pressed={tab === t.v} onClick={() => setTab(t.v)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${tab === t.v ? "bg-ink text-paper" : "text-ink"}`}>{t.label} <span className="font-medium tabular-nums opacity-80">{t.n}</span></button>)}
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      <TableShell label="Bills" minW={880}>
        <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Bill no.</span><span role="columnheader">Date</span><span role="columnheader">Customer</span><span role="columnheader">Vehicle</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Status</span><span role="columnheader"><span className="sr-only">Action</span></span></div>
        {rows.map((b) => { const k = kind(b); return (
          <div role="row" key={b.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
            <span role="cell"><Link href={`/app/bills/${b.id}`} className="font-mono text-[13px] font-semibold no-underline">#{b.number}</Link></span>
            <span role="cell" className="text-ink-2">{fmtDate(b.issuedAt)}</span>
            <span role="cell" className="font-semibold">{b.customer?.name ?? "—"}</span>
            <span role="cell">{b.vehicle?.plate ? <Plate plate={b.vehicle.plate} size="sm" /> : b.job ? `Job #${b.job.number}` : "—"}</span>
            <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(b.totalPaise)}</span>
            <span role="cell"><Chip tone={chip[k][1]}>{chip[k][0]}</Chip></span>
            <span role="cell" className="text-right"><Link href={k === "utr" ? "/app/payments" : `/app/bills/${b.id}`} className="text-sm font-semibold">{k === "utr" ? "Check UTR" : k === "paid" || k === "cancelled" ? "Open" : "Record payment"}</Link></span>
          </div>); })}
        {rows.length === 0 && !q.isLoading && <div className="px-4 py-8 text-center text-[15px] text-ink-2">Nothing in this tab. Nice.</div>}
      </TableShell>
      <p className={FOOT_NOTE}>UTR to check means the customer typed a UTR number after paying. Match it with your bank app, then confirm.</p>
    </Page>
  );
}
export default function BillsPage() { return <Suspense fallback={<Loading />}><Bills /></Suspense>; }
