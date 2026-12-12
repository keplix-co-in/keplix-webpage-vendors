"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type BillRow } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Chip, FOOT_NOTE, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass, type Tone } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate, todayIST } from "@/lib/dates";
import { billNo, downloadCsv } from "@/lib/moneyUi";

type Tab = "all" | "unpaid" | "utr" | "paid" | "udhaar";
type Kind = "cancelled" | "utr" | "paid" | "unpaid" | "udhaar";
const GRID = "grid-cols-[minmax(0,1.5fr)_80px_minmax(0,1.4fr)_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_110px]";
const CHIP: Record<Kind, [string, Tone]> = { cancelled: ["Cancelled", "received"], utr: ["UTR to check", "estimate"], paid: ["Paid", "done"], unpaid: ["Unpaid", "estimate"], udhaar: ["Udhaar", "bad"] };
const MODE: Record<string, string> = { upi: "UPI", cash: "Cash", card: "Card", bank: "Bank" };
const istDay = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) : "");

function Bills() {
  const can = useCan(); const { data: me } = useMe();
  const [tab, setTab] = useState<Tab>(useSearchParams().get("unpaid") ? "unpaid" : "all");
  const allowed = can("bills.view"); const canExport = can("money.view");
  const q = useQuery({ queryKey: ["bills", "all"], queryFn: () => api.bills(), enabled: allowed });
  const [busy, setBusy] = useState(false);
  if (!allowed) return <Page><NoAccess need="View bills" role={me?.role.name} person={me?.user.name} /></Page>;
  const bills = q.data ?? [];
  const today = todayIST();
  // Unpaid = made today and not paid. Udhaar = made earlier and still owed (owner let it go on credit).
  const kind = (b: BillRow): Kind => b.status === "cancelled" ? "cancelled" : (b.pendingCount ?? 0) > 0 ? "utr" : b.balancePaise <= 0 ? "paid" : istDay(b.issuedAt) === today ? "unpaid" : "udhaar";
  const live = bills.filter((b) => b.status !== "cancelled");
  const names: Tab[] = ["all", "unpaid", "utr", "paid", "udhaar"];
  const label: Record<Tab, string> = { all: "All", unpaid: "Unpaid", utr: "UTR to check", paid: "Paid", udhaar: "Udhaar" };
  const inTab = (b: BillRow, t: Tab) => t === "all" || kind(b) === t;
  const rows = bills.filter((b) => inTab(b, tab));
  const sum = (l: BillRow[], f: (b: BillRow) => number) => l.reduce((s, b) => s + f(b), 0);
  const owed = live.filter((b) => ["udhaar", "unpaid"].includes(kind(b)));
  const udhaarOnly = sum(live.filter((b) => kind(b) === "udhaar"), (b) => b.balancePaise);
  const newOnes = live.filter((b) => kind(b) === "unpaid").length;
  const utrRows = live.filter((b) => kind(b) === "utr");
  async function exportCsv() {
    setBusy(true);
    try {
      const r = await api.billsExport();
      downloadCsv(`bills-${today}.csv`, r.map((x) => ({ "Bill no": billNo(Number(x.number), `${x.date}T06:00:00Z`), Date: x.date, Customer: x.customer, Vehicle: x.plate, Status: x.status, Taxable: Number(x.subtotalPaise) / 100, CGST: Number(x.cgstPaise) / 100, SGST: Number(x.sgstPaise) / 100, Total: Number(x.totalPaise) / 100, Paid: Number(x.paidPaise) / 100, Balance: Number(x.balancePaise) / 100, "Paid by": String(x.paidBy) })));
    } finally { setBusy(false); }
  }
  const lockIcon = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg>;
  return (
    <Page>
      <TitleBlock title="Bills" subtitle="Every GST bill you made. Money goes straight to your UPI ID, KEPLIX takes nothing.">
        {can("bills.create") && <Link href="/app/bills/new" className={btnClass("primary")}>New bill</Link>}
        {canExport ? (
          <button type="button" onClick={exportCsv} disabled={busy} className={btnClass("secondary")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></svg>Export for CA
          </button>
        ) : (
          <span title="Owner and accountant only" className="inline-flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-line bg-[#f2efe8] px-[18px] text-[15px] font-semibold text-muted">{lockIcon}Export for CA</span>
        )}
      </TitleBlock>
      <div className={TILE_GRID}>
        <Tile label={`Billed (these ${live.length} bills)`} value={formatPaise(sum(live, (b) => b.totalPaise))} note={`${live.length} bills`} />
        <Tile label="Received" value={formatPaise(sum(live, (b) => b.paidPaise))} note="UPI and cash" color="#15803d" />
        <Tile label="UTR to check" value={formatPaise(sum(utrRows, (b) => b.pendingUtrPaise ?? 0))} note={`${sum(utrRows, (b) => b.pendingCount ?? 0)} payments`} color="#7a4b05" />
        <Tile label="Udhaar and unpaid" value={formatPaise(sum(owed, (b) => b.balancePaise))} note={`Udhaar ${formatPaise(udhaarOnly)} + ${newOnes} new bill${newOnes === 1 ? "" : "s"}`} color="#b42318" />
      </div>
      <div role="group" aria-label="Filter bills" className="flex flex-wrap gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
        {names.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-10 cursor-pointer rounded-full border-0 px-4 text-sm font-[650] ${tab === t ? "bg-ink text-paper" : "bg-transparent text-ink"}`}>{label[t]}<span className="ml-1.5 font-medium tabular-nums opacity-75">{bills.filter((b) => inTab(b, t)).length}</span></button>)}
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      <TableShell label="Bills" minW={980}>
        <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Bill no.</span><span role="columnheader">Date</span><span role="columnheader">Customer</span><span role="columnheader">Vehicle</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Paid by</span><span role="columnheader">Status</span><span role="columnheader"><span className="sr-only">Action</span></span></div>
        {rows.map((b) => { const k = kind(b); return (
          <div role="row" key={b.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
            <span role="cell"><Link href={`/app/bills/${b.id}`} className="font-mono text-sm font-semibold no-underline">{billNo(b.number, b.issuedAt)}</Link></span>
            <span role="cell" className="text-sm text-ink-2">{fmtDate(b.issuedAt).replace(/ \d{4}$/, "")}</span>
            <span role="cell" className="font-semibold">{b.customer?.name ?? "—"}</span>
            <span role="cell">{b.vehicle?.plate ? <Plate plate={b.vehicle.plate} size="sm" /> : "—"}</span>
            <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(b.totalPaise)}</span>
            <span role="cell" className="text-sm text-ink-2">{(b.pendingCount ?? 0) > 0 ? "UPI, UTR typed" : b.paidBy?.length ? b.paidBy.map((m) => MODE[m] ?? m).join(", ") : "—"}</span>
            <span role="cell"><Chip tone={CHIP[k][1]}>{CHIP[k][0]}</Chip></span>
            <span role="cell" className="text-right"><Link href={k === "utr" ? `/app/payments/record?bill=${b.id}` : k === "unpaid" && can("payments.record") ? `/app/payments/record?bill=${b.id}` : `/app/bills/${b.id}`} className={btnClass("small")}>{k === "utr" ? "Check UTR" : k === "unpaid" ? "Record payment" : "Open"}</Link></span>
          </div>); })}
        {rows.length === 0 && !q.isLoading && <div className="px-4 py-8 text-center text-[15px] text-ink-2">Nothing in this tab. Nice.</div>}
      </TableShell>
      <p className={FOOT_NOTE}>UTR to check means the customer typed a UTR number after paying. Match it with your bank app, then confirm.</p>
    </Page>
  );
}
export default function BillsPage() { return <Suspense fallback={<Loading />}><Bills /></Suspense>; }
