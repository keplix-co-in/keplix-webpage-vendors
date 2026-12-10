"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { api, type Payment } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { ALink, Chip, FILTER_INPUT, FOOT_NOTE, FilterField, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, type Tone } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate, todayIST } from "@/lib/dates";

const GRID = "grid-cols-[minmax(0,.8fr)_minmax(0,.8fr)_minmax(0,1.3fr)_minmax(0,.7fr)_minmax(0,1.2fr)_minmax(0,.9fr)_minmax(0,1fr)_minmax(0,1.2fr)]";
const STAT: Record<string, [string, Tone]> = { pending: ["UTR to check", "estimate"], confirmed: ["Confirmed", "done"], rejected: ["Rejected", "bad"] };

export default function Payments() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("payments.view");
  const [mode, setMode] = useState(""); const [status, setStatus] = useState("");
  const res = useQueries({ queries: ["pending", "confirmed", "rejected"].map((s) => ({ queryKey: ["payments", s], queryFn: () => api.payments(s), enabled: allowed })) });
  const done = () => { void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["bills"] }); void qc.invalidateQueries({ queryKey: ["today"] }); };
  const ok = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: done });
  const no = useMutation({ mutationFn: (id: string) => api.rejectPayment(id), onSuccess: done });
  if (!allowed) return <Page><NoAccess need="View payments" role={me?.role.name} person={me?.user.name} /></Page>;
  const loading = res.some((r) => r.isLoading);
  const all: Payment[] = res.flatMap((r) => r.data ?? []).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  const pending = all.filter((p) => p.status === "pending");
  const today = todayIST();
  const isToday = (p: Payment) => p.status === "confirmed" && !!p.createdAt && new Date(new Date(p.createdAt).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) === today;
  const td = all.filter(isToday);
  const by = (m: string) => td.filter((p) => p.method === m);
  const total = (l: Payment[]) => l.reduce((s, p) => s + p.amountPaise, 0);
  const rows = all.filter((p) => (!mode || p.method === mode) && (!status || p.status === status));
  const first = pending[0];
  return (
    <Page>
      <TitleBlock title="Payments" subtitle="Every rupee received, with the UTR to prove it. Money from UPI goes straight to your bank; Garage OS takes ₹0.">
        {can("payments.record") && <ALink kind="primary" href="/app/bills?unpaid=1">Record payment</ALink>}
      </TitleBlock>
      <div className={TILE_GRID}>
        <Tile label="Collected today" value={formatPaise(total(td))} note={`${td.length} payment${td.length === 1 ? "" : "s"} counted`} color="#15803d" />
        <Tile label="UPI" value={formatPaise(total(by("upi")))} note={`${by("upi").length} payments · straight to bank`} />
        <Tile label="Cash" value={formatPaise(total(by("cash")))} note={`${by("cash").length} payments`} />
        <Tile label="Needs your check" value={String(pending.length)} note={first ? `${first.bill?.customer?.name ?? "Customer"} ${formatPaise(first.amountPaise)} · UTR not confirmed yet` : "Nothing waiting"} color="#7a4b05" />
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))] items-end gap-3 rounded-2xl border border-line bg-white p-4">
        <FilterField id="pay-mode" label="Mode"><select id="pay-mode" value={mode} onChange={(e) => setMode(e.target.value)} className={FILTER_INPUT}><option value="">All modes</option><option value="upi">UPI</option><option value="cash">Cash</option><option value="card">Card</option><option value="bank">Bank</option></select></FilterField>
        <FilterField id="pay-st" label="Status"><select id="pay-st" value={status} onChange={(e) => setStatus(e.target.value)} className={FILTER_INPUT}><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="pending">UTR to check</option><option value="rejected">Rejected</option></select></FilterField>
      </div>
      {loading && <Loading />}<ErrorNote error={res.find((r) => r.error)?.error ?? ok.error ?? no.error} />
      {!loading && rows.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-12 text-center"><span className="text-base font-semibold">No payments for this filter.</span><span className="text-sm text-ink-2">Try another filter, or record a payment from a bill.</span>{(mode || status) && <button type="button" className="min-h-10 rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold" onClick={() => { setMode(""); setStatus(""); }}>Clear filters</button>}</section>
      ) : (
        <TableShell label="Payments received" minW={980}>
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Date</span><span role="columnheader">Bill</span><span role="columnheader">Customer</span><span role="columnheader">Mode</span><span role="columnheader">UTR</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Status</span><span role="columnheader"><span className="sr-only">Action</span></span></div>
          {rows.map((p) => (
            <div role="row" key={p.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
              <span role="cell" className="text-ink-2">{fmtDate(p.createdAt)}</span>
              <span role="cell"><Link href={`/app/bills/${p.billId}`} className="font-mono text-[13px] font-semibold no-underline">#{p.bill?.number ?? "—"}</Link></span>
              <span role="cell" className="font-semibold">{p.bill?.customer?.name ?? "—"}</span>
              <span role="cell" className="uppercase">{p.method}</span>
              <span role="cell" className="font-mono text-[13px]">{p.utr ?? "—"}</span>
              <span role="cell" className="text-right font-[650] tabular-nums"><Money paise={p.amountPaise} /></span>
              <span role="cell"><Chip tone={STAT[p.status][1]}>{STAT[p.status][0]}</Chip></span>
              <span role="cell" className="flex justify-end gap-2">{p.status === "pending" && can("payments.confirm") && <><button type="button" className="min-h-10 rounded-[10px] bg-accent px-3 text-sm font-semibold text-white" disabled={ok.isPending} onClick={() => ok.mutate(p.id)}>Confirm</button><button type="button" className="min-h-10 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold" disabled={no.isPending} onClick={() => no.mutate(p.id)}>Reject</button></>}</span>
            </div>
          ))}
        </TableShell>
      )}
      <p className={FOOT_NOTE}>Who can do what: Owner, Manager and Accountant can confirm a UTR and record payments. Mechanics cannot open this page. Match each UTR with your bank app before you confirm.</p>
    </Page>
  );
}
