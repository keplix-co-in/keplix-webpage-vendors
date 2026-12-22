"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMode } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { formatPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { FOOT_NOTE, NoAccess, Page, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { CARD, Pill, ViewOnlyPill, dShort } from "@/components/stock/kit";

const METHODS: [string, PayMode][] = [[tk("UPI"), "upi"], [tk("Cash"), "cash"], [tk("Bank transfer"), "bank"]];
const wa = (phone?: string | null) => { const d = (phone ?? "").replace(/\D/g, "").slice(-10); return d.length === 10 ? `91${d}` : ""; };

/** Suppliers board (canvas page 8): list on the left, one supplier's bills, dues and Pay on the right. Without stock.costs (Manager) every amount is left out by the server. */
export default function Suppliers() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const locked = useLocked("stock");
  const allowed = can("suppliers.view"); const canPay = can("suppliers.pay") && !locked;
  const list = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: allowed });
  const summary = useQuery({ queryKey: ["suppliers", "summary"], queryFn: () => api.supplierSummary(), enabled: allowed });
  const [selId, setSelId] = useState(""); const [payOpen, setPayOpen] = useState(false); const [full, setFull] = useState(true); const [method, setMethod] = useState<PayMode>("upi"); const [paidMsg, setPaidMsg] = useState("");
  const suppliers = (list.data ?? []).filter((s) => s.active);
  const sel = suppliers.find((s) => s.id === selId) ?? suppliers[0];
  const detail = useQuery({ queryKey: ["supplier", sel?.id], queryFn: () => api.supplier(sel!.id), enabled: allowed && !!sel });
  const owed = detail.data?.payablePaise;
  const money = owed !== undefined;
  const part = Math.min(500000, owed ?? 0); const payAmt = full ? owed ?? 0 : part;
  const pay = useMutation({
    mutationFn: () => api.paySupplier(sel!.id, { amountPaise: payAmt, mode: method }),
    onSuccess: async () => { setPayOpen(false); setPaidMsg(tr("Saved. {a} paid to {b}.", { a: formatPaise(payAmt), b: sel!.name })); for (const k of ["supplier", "suppliers", "purchases", "cash"]) await qc.invalidateQueries({ queryKey: [k] }); },
  });
  if (!allowed) return <Page><NoAccess need={tr("View suppliers")} person={me?.user.name} role={me?.role.name} /></Page>;
  const s = summary.data; const showMoney = s?.payablePaise !== undefined;
  const total = suppliers.reduce((t, x) => t + (x.payablePaise ?? 0), 0);
  const rows = detail.data?.ledger ?? [];
  const call = (sel?.phone ?? "").replace(/\D/g, "");
  return (
    <Page>
      <TitleBlock title={tr("Suppliers")} subtitle={tr("Who you buy from, what you owe, every bill and payment.")}>
        {!can("purchases.manage") && !locked && <ViewOnlyPill />}
              </TitleBlock>
      <div className={TILE_GRID}>
        {showMoney ? <>
          <Tile label={tr("You owe in total")} value={formatPaise(total)} note={tr("Across {a} suppliers", { a: suppliers.length })} color={total ? "#b42318" : "#135c32"} />
          <Tile label={tr("Bills this month")} value={formatPaise(s?.billedMonthPaise)} note={tr("{a} purchase bills this month", { a: s?.billsMonth ?? 0 })} />
          <Tile label={tr("Paid this month")} value={formatPaise(s?.paidMonthPaise)} note={tr("UPI and cash this month")} color="#15803d" />
        </> : <Tile label={tr("Suppliers")} value={String(suppliers.length)} note={tr("Who you buy parts from")} />}
      </div>
      {list.isLoading && <Loading />}<ErrorNote error={list.error} />
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="sl-h" className={`${CARD} !gap-2.5 flex-[1_1_340px]`}>
          <h2 id="sl-h" className="m-0 font-sans text-[17px] font-[650]">{tr("All suppliers")}</h2>
          {suppliers.map((x) => { const on = x.id === sel?.id; return (
            <button key={x.id} type="button" aria-pressed={on} onClick={() => { setSelId(x.id); setPayOpen(false); setPaidMsg(""); }} className="flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3.5 text-left text-ink" style={{ borderColor: on ? "var(--color-accent)" : "#e6e1d7", background: on ? "#fff8f2" : "#ffffff" }}>
              <span className="text-[15px] font-[650]">{x.name}</span><span className="text-[13px] tabular-nums text-ink-2">{x.phone ?? ""}</span>
              {x.payablePaise !== undefined && <span className="flex justify-between text-sm"><span className="text-muted">{tr("You owe")}</span><span className="font-bold tabular-nums" style={{ color: x.payablePaise ? "#b42318" : "#135c32" }}>{formatPaise(x.payablePaise)}</span></span>}
            </button>); })}
          {list.isSuccess && suppliers.length === 0 && <span className="text-[15px] text-ink-2">{tr("No supplier yet. Add one with + New supplier in the bill above.")}</span>}
        </section>
        {sel && (
          <section aria-labelledby="led-h" className={`${CARD} flex-[999_1_520px]`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1"><h2 id="led-h" className="m-0 font-heading text-[22px] font-bold tracking-[-0.02em]">{sel.name}</h2><span className="text-sm text-ink-2">{[sel.about, sel.phone].filter(Boolean).join(" · ")}</span></div>
              {money && <div className="flex flex-col items-end"><span className="text-[13px] text-muted">{tr("You owe")}</span><span className="font-heading text-[30px] font-bold tabular-nums" style={{ color: owed ? "#b42318" : "#135c32" }}>{formatPaise(owed)}</span></div>}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {call && <a href={`tel:+91${call.slice(-10)}`} className={btnClass("secondary")}>{tr("Call")}</a>}
              {wa(sel.phone) && <a href={`https://wa.me/${wa(sel.phone)}`} className={btnClass("secondary")}>{tr("WhatsApp")}</a>}
              {can("purchases.manage") && !locked && <Link href={`/app/purchases?supplierId=${sel.id}`} className={btnClass("secondary")}>{tr("New bill")}</Link>}
              {canPay && money && (owed ?? 0) > 0 && <button type="button" onClick={() => { setPayOpen(true); setPaidMsg(""); }} className={btnClass("primary")}>{tr("Pay")}</button>}
            </div>
            {payOpen && (owed ?? 0) > 0 && (
              <div role="group" aria-label={tr("Pay supplier")} className="flex flex-col gap-3 rounded-xl border border-line bg-paper p-4">
                <span className="text-[15px] font-[650]">{tr("Pay {a}", { a: sel.name })}</span>
                <div className="flex flex-wrap gap-2"><Pill on={full} onClick={() => setFull(true)}>{tr("Pay all {a}", { a: formatPaise(owed) })}</Pill><Pill on={!full} onClick={() => setFull(false)}>{tr("Pay part {a}", { a: formatPaise(part) })}</Pill></div>
                <div className="flex flex-wrap gap-2">{METHODS.map(([l, m]) => <Pill key={m} on={method === m} onClick={() => setMethod(m)}>{tr(l)}</Pill>)}</div>
                <div className="flex flex-wrap items-center gap-2.5"><button type="button" disabled={pay.isPending || payAmt <= 0} onClick={() => pay.mutate()} className={btnClass("primary")}>{tr("Save payment of {a}", { a: formatPaise(payAmt) })}</button><button type="button" onClick={() => setPayOpen(false)} className={btnClass("secondary")}>{tr("Cancel")}</button></div>
                <ErrorNote error={pay.error} />
              </div>)}
            {paidMsg && <span role="status" className="text-sm font-semibold text-[#135c32]">{paidMsg}</span>}
            {detail.isLoading && <Loading />}
            <div className="overflow-x-auto"><div role="table" aria-label={tr("Bills and payments")} className="flex min-w-[520px] flex-col">
              {(() => { const cols = money ? "70px minmax(0,2fr) 100px 100px 110px" : "70px minmax(0,2fr)"; const head = "px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2"; return (<>
                <div role="row" className="grid gap-2.5" style={{ gridTemplateColumns: cols }}><span role="columnheader" className={head}>{tr("Date")}</span><span role="columnheader" className={head}>{tr("Bill or payment")}</span>
                  {money && <><span role="columnheader" className={`${head} text-right`}>{tr("Bill")}</span><span role="columnheader" className={`${head} text-right`}>{tr("Paid")}</span><span role="columnheader" className={`${head} text-right`}>{tr("Balance")}</span></>}</div>
                {rows.map((e) => (
                  <div role="row" key={`${e.type}-${e.id}`} className="grid items-center gap-2.5 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]" style={{ gridTemplateColumns: cols }}>
                    <span role="cell" className="text-sm text-ink-2">{dShort(e.at)}</span>
                    <span role="cell" className="flex flex-col"><span className="font-semibold">{e.type === "bill" ? tr("Purchase bill") : tr("Payment by {a}", { a: (e.mode ?? "").toUpperCase() })}</span><span className="font-mono text-[13px] text-muted">{e.type === "bill" ? e.billNo : e.ref ?? ""}</span></span>
                    {money && <><span role="cell" className="text-right tabular-nums">{e.debitPaise ? formatPaise(e.debitPaise) : ""}</span><span role="cell" className="text-right tabular-nums text-[#15803d]">{e.creditPaise ? formatPaise(e.creditPaise) : ""}</span><span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(e.balancePaise)}</span></>}
                  </div>))}</>); })()}
            </div></div>
            {money && (owed ?? 0) <= 0 && detail.isSuccess && <span className="text-sm font-semibold text-[#135c32]">{tr("Nothing due. All bills are paid.")}</span>}
          </section>)}
      </div>
      <p className={FOOT_NOTE}>{tr("Only Owner and Accountant see supplier money. The Manager sees the suppliers and their bills without any amount.")}</p>
    </Page>
  );
}
