"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Chip, FILTER_INPUT, FOOT_NOTE, FilterField, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass, type Tone } from "@/components/work";
import { PhoneSplit } from "@/components/phone";
import { PhMoney } from "@/components/phone/PhMoney";
import { formatPaise } from "@/lib/money";
import { fmtDate, todayIST } from "@/lib/dates";
import { billNo } from "@/lib/moneyUi";

const GRID = "grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,.6fr)_minmax(0,1.2fr)_minmax(0,.8fr)_minmax(0,1fr)_minmax(0,1.3fr)]";
const STAT: Record<string, [string, Tone]> = { pending: ["Needs check", "estimate"], confirmed: ["Confirmed", "done"], rejected: ["Rejected", "bad"] };
const MODE: Record<string, string> = { upi: "UPI", cash: "Cash", card: "Card", bank: "Bank" };
const ico = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function PaymentsDesk() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("payments.view");
  const today = todayIST();
  const [from, setFrom] = useState(today); const [to, setTo] = useState(today);
  const [mode, setMode] = useState(""); const [status, setStatus] = useState(""); const [search, setSearch] = useState("");
  const list = useQuery({ queryKey: ["payments", "list", from, to, mode, status, search], queryFn: () => api.payments({ from, to, method: mode, status, q: search }), enabled: allowed });
  const tiles = useQuery({ queryKey: ["payments", "today", today], queryFn: () => api.payments({ from: today, to: today }), enabled: allowed });
  const waiting = useQuery({ queryKey: ["payments", "pending"], queryFn: () => api.payments("pending"), enabled: allowed });
  const done = () => { void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["bills"] }); void qc.invalidateQueries({ queryKey: ["today"] }); };
  const ok = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: done });
  if (!allowed) return <Page><NoAccess need="View payments" phone="Money is for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  const rows = list.data ?? [];
  const td = (tiles.data ?? []).filter((p) => p.status === "confirmed");
  const by = (m: string) => td.filter((p) => p.method === m);
  const total = (l: { amountPaise: number }[]) => l.reduce((s, p) => s + p.amountPaise, 0);
  const pending = waiting.data ?? []; const first = pending[0];
  const filtered = !!(mode || status || search) || from !== today || to !== today;
  const clear = () => { setMode(""); setStatus(""); setSearch(""); setFrom(""); setTo(""); };
  const empty = !list.isLoading && rows.length === 0;
  return (
    <Page>
      <TitleBlock title="Payments" subtitle="Every rupee received, with the UTR to prove it. Money from UPI goes straight to your bank; KEPLIX takes ₹0.">
        <Link href="/app/payments/match" className={btnClass("secondary")}>{ico("M4 6h16M4 12h10M4 18h6")}Match bank statement</Link>
        {can("payments.record") && <Link href="/app/payments/record" className={btnClass("primary")}>{ico("M12 5v14M5 12h14")}Record payment</Link>}
      </TitleBlock>
      {empty ? (
        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-12 text-center"><span className="text-base font-semibold">No payments for this filter.</span><span className="text-sm text-ink-2">Try another date, or record a payment from a bill.</span>{filtered && <button type="button" className={btnClass("small")} onClick={clear}>Clear filters</button>}</section>
      ) : null}
      <div className={TILE_GRID}>
        <Tile label="Collected today" value={formatPaise(total(td))} note={`${td.length} payment${td.length === 1 ? "" : "s"} counted`} color="#15803d" />
        <Tile label="UPI" value={formatPaise(total(by("upi")))} note={`${by("upi").length} payments · straight to bank`} />
        <Tile label="Cash" value={formatPaise(total(by("cash")))} note={`${by("cash").length} payments`} />
        <Tile label="Needs your check" value={String(pending.length)} note={first ? `${first.bill?.customer?.name ?? "Customer"} ${formatPaise(first.amountPaise)} · UTR not on statement yet` : "Nothing waiting"} color="#7a4b05" />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(170px,100%),1fr))] items-end gap-3 rounded-2xl border border-line bg-white p-4">
        <FilterField id="pay-from" label="From"><input id="pay-from" type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} className={FILTER_INPUT} /></FilterField>
        <FilterField id="pay-to" label="To"><input id="pay-to" type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} className={FILTER_INPUT} /></FilterField>
        <FilterField id="pay-mode" label="Mode"><select id="pay-mode" value={mode} onChange={(e) => setMode(e.target.value)} className={FILTER_INPUT}><option value="">All modes</option><option value="upi">UPI</option><option value="cash">Cash</option><option value="card">Card</option></select></FilterField>
        <FilterField id="pay-st" label="Status"><select id="pay-st" value={status} onChange={(e) => setStatus(e.target.value)} className={FILTER_INPUT}><option value="">All</option><option value="confirmed">Confirmed</option><option value="pending">Needs check</option><option value="rejected">Rejected</option></select></FilterField>
        <FilterField id="pay-q" label="Search customer or UTR"><input id="pay-q" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="412345670281" className={FILTER_INPUT} /></FilterField>
      </div>
      {list.isLoading && <Loading />}<ErrorNote error={list.error ?? ok.error} />
      {!empty && (
        <TableShell label="Payments received" minW={980}>
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Date</span><span role="columnheader">Bill</span><span role="columnheader">Customer</span><span role="columnheader">Mode</span><span role="columnheader">UTR</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Status</span><span role="columnheader"><span className="sr-only">Action</span></span></div>
          {rows.map((p) => (
            <div role="row" key={p.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
              <span role="cell" className="text-sm text-ink-2">{fmtDate(p.createdAt).replace(/ \d{4}$/, "")}</span>
              <span role="cell"><Link href={`/app/bills/${p.billId}`} className="font-mono text-[13px] font-semibold no-underline">{p.bill ? billNo(p.bill.number, (p.bill as { issuedAt?: string }).issuedAt ?? p.createdAt) : "—"}</Link></span>
              <span role="cell" className="font-semibold">{p.bill?.customer?.name ?? "—"}</span>
              <span role="cell" className="text-sm">{MODE[p.method] ?? p.method}</span>
              <span role="cell" className="font-mono text-[13px]">{p.utr ?? "—"}</span>
              <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(p.amountPaise)}</span>
              <span role="cell"><Chip tone={STAT[p.status]![1]}>{STAT[p.status]![0]}</Chip></span>
              <span role="cell" className="flex justify-end">{p.status === "pending" && can("payments.confirm") && <button type="button" className={btnClass("small")} disabled={ok.isPending} onClick={() => ok.mutate(p.id)}>Confirm UTR</button>}</span>
            </div>
          ))}
        </TableShell>
      )}
      <div className="flex flex-col gap-1"><p className={FOOT_NOTE}>KEPLIX stops the same UTR from being used twice, so a repeated number is blocked and never counted in the totals.</p><p className={FOOT_NOTE}>Who can do what: Owner, Manager and Accountant can confirm a UTR and record payments. Mechanics cannot open this page.</p></div>
    </Page>
  );
}

export default function Payments() { return <PhoneSplit phone={<PhMoney />}><PaymentsDesk /></PhoneSplit>; }
