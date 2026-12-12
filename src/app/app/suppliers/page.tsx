"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, DataTable, EmptyState, ErrorNote, ErrorState, Field, Input, LinkButton, Loading, Money, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

/** Suppliers board: list on the left, ledger of the chosen supplier on the right. */
export default function Suppliers() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: can("suppliers.view") });
  const [selId, setSelId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", gstin: "", creditDays: "", contactName: "", about: "" });
  const list = q.data ?? [];
  const sel = list.find((s) => s.id === selId) ?? list[0];
  const detail = useQuery({ queryKey: ["supplier", sel?.id], queryFn: () => api.supplier(sel!.id), enabled: !!sel && can("suppliers.view") });
  const summary = useQuery({ queryKey: ["suppliers", "summary"], queryFn: () => api.supplierSummary(), enabled: can("suppliers.view") });
  const payNow = useMutation({
    mutationFn: (amountPaise: number) => api.paySupplier(sel!.id, { amountPaise, mode: "upi" }),
    onSuccess: () => { for (const k of ["supplier", "suppliers", "purchases", "purchase", "cash"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  const add = useMutation({
    mutationFn: () => api.addSupplier({ name: f.name, ...(f.phone ? { phone: f.phone } : {}), ...(f.gstin ? { gstin: f.gstin.toUpperCase() } : {}), ...(f.creditDays ? { creditDays: Number(f.creditDays) } : {}), ...(f.contactName ? { contactName: f.contactName } : {}), ...(f.about ? { about: f.about } : {}) }),
    onSuccess: (s) => { setAdding(false); setF({ name: "", phone: "", gstin: "", creditDays: "", contactName: "", about: "" }); setSelId(s.id); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
  });
  // gate is suppliers.view; amounts come back only with stock.costs (Owner, Accountant), so a Manager would see no money
  if (!can("suppliers.view")) return <NoAccess need="View supplier ledger" person={me.data?.user.name} role={me.data?.role.name} />;
  const total = list.reduce((s, x) => s + (x.payablePaise ?? 0), 0);
  const monthName = new Date(`${summary.data?.month ?? new Date().toISOString().slice(0, 7)}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long" });
  const d = detail.data;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Suppliers" subtitle="Who you buy parts from, what you owe them, and every bill and payment.">
        {!can("purchases.manage") && <ViewOnly />}
        {can("purchases.manage") && <LinkButton href="/app/purchases/new" variant="ghost">Add purchase bill</LinkButton>}
        {can("purchases.manage") && <Button onClick={() => setAdding(!adding)}>Add supplier</Button>}
      </PageHeader>
      {adding && (
        <form className="grid gap-3 rounded-2xl border border-line bg-card p-[22px] md:grid-cols-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Contact person"><Input value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></Field>
          <Field label="What they sell" hint="For example: oils, filters, brake parts."><Input value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
          <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="GSTIN" hint="15 letters and digits."><Input maxLength={15} value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className="font-mono" /></Field>
          <Field label="Credit days"><Input type="number" min="0" max="365" value={f.creditDays} onChange={(e) => setF({ ...f, creditDays: e.target.value })} /></Field>
          <div className="flex items-end"><Button type="submit" disabled={add.isPending}>Save supplier</Button></div>
          <div className="md:col-span-3"><ErrorNote error={add.error} /></div>
        </form>
      )}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="suppliers" error={q.error} onRetry={() => q.refetch()} />}
      {q.data && list.length === 0 && <EmptyState title="No suppliers yet" body="Add the shops you buy parts from. Every purchase bill then goes on their ledger." />}
      {list.length > 0 && (
        <>
          <TileGrid>
            <StatTile label="Total payable" value={formatPaise(total)} note={`Across ${list.length} suppliers`} tone={total ? "owed" : "in"} />
            {summary.data && <StatTile label="Bills this month" value={formatPaise(summary.data.billedMonthPaise)} note={`${summary.data.billsMonth} purchase bills in ${monthName}`} />}
            {summary.data && <StatTile label="Paid this month" value={formatPaise(summary.data.paidMonthPaise)} note={`${summary.data.paymentsMonth} payments in ${monthName}`} tone="in" />}
          </TileGrid>
          <div className="flex flex-wrap items-start gap-5">
            <section aria-labelledby="sl-h" className="flex min-w-0 flex-[1_1_300px] flex-col gap-2.5 rounded-2xl border border-line bg-card p-[18px]">
              <h2 id="sl-h" className="font-sans text-[17px] font-[650]">All suppliers</h2>
              {list.map((s) => {
                const on = s.id === sel?.id; const owed = s.payablePaise ?? 0;
                return (
                  <button key={s.id} type="button" aria-pressed={on} onClick={() => setSelId(s.id)} className={`flex flex-col gap-1 rounded-xl border p-3 text-left ${on ? "border-accent bg-[#fff8f2]" : "border-line bg-white"}`}>
                    <span className="flex items-center justify-between gap-2"><span className="font-semibold">{s.name}{!s.active && <span className="ml-2 text-xs text-muted">(inactive)</span>}</span>
                      {s.payablePaise != null && <span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${owed ? "bg-[#fdf0c8] text-[#7a4b05]" : "bg-[#d8f3e1] text-[#135c32]"}`}>{owed ? "Payable" : "Settled"}</span>}</span>
                    {s.about && <span className="text-[13px] text-ink-2">{s.about}</span>}
                    {s.payablePaise != null && <span className="flex justify-between text-sm"><span className="text-ink-2">You owe</span><span className={`font-bold tabular-nums ${owed ? "text-bad" : "text-ok"}`}>{formatPaise(owed)}</span></span>}
                  </button>
                );
              })}
            </section>
            {sel && (
              <section aria-labelledby="lg-h" className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1"><h2 id="lg-h" className="font-sans text-[17px] font-[650]"><Link href={`/app/suppliers/${sel.id}`} className="hover:underline">{sel.name}</Link> ledger</h2>
                    <span className="text-[13px] text-ink-2">{[sel.contactName && `Contact: ${sel.contactName}`, !sel.contactName && sel.phone && `Phone ${sel.phone}`, sel.creditDays != null && `pays within ${sel.creditDays} days`].filter(Boolean).join(" · ") || "No contact saved"}</span></div>
                  {sel.payablePaise != null && <div className="flex flex-col items-end"><span className="text-[13px] text-ink-2">Balance payable</span><Money paise={sel.payablePaise} className={`text-2xl font-bold ${sel.payablePaise ? "text-bad" : "text-ok"}`} /></div>}
                </div>
                {detail.isLoading && <Loading />}
                {d && (
                  <DataTable label="Ledger" min={480} rows={d.ledger} rowKey={(e) => `${e.type}-${e.id}`} empty="Nothing yet." cols={[
                    { header: "Date", w: "90px", cell: (e) => fmtDate(e.at) },
                    { header: "Entry", cell: (e) => (e.type === "bill"
                      ? <span className="flex flex-col"><Link href={`/app/purchases/${e.id}`} className="font-semibold underline">Purchase bill</Link><span className="text-[13px] text-muted">{e.billNo}</span></span>
                      : <span className="flex flex-col"><span className="font-semibold">Payment {e.mode === "upi" ? "by UPI" : e.mode === "cash" ? "in cash" : e.mode === "bank" ? "by bank" : "by cheque"}</span>{e.ref && <span className="text-[13px] text-muted">{e.mode === "upi" ? "UTR " : ""}{e.ref}</span>}</span>) },
                    { header: "Bill", right: true, w: "100px", cell: (e) => (e.debitPaise ? formatPaise(e.debitPaise) : "") },
                    { header: "Paid", right: true, w: "100px", cell: (e) => (e.creditPaise ? formatPaise(e.creditPaise) : "") },
                    { header: "Balance", right: true, w: "100px", cell: (e) => <span className="font-semibold">{formatPaise(e.balancePaise)}</span> },
                  ]} />
                )}
                {can("suppliers.pay") && (sel.payablePaise ?? 0) > 0 && (
                  <div className="flex flex-col gap-2.5 border-t border-line-soft pt-3.5">
                    <div className="flex flex-wrap gap-2.5">
                      <Button disabled={payNow.isPending} onClick={() => payNow.mutate(sel.payablePaise ?? 0)}>Pay full {formatPaise(sel.payablePaise)}</Button>
                      <Button variant="ghost" disabled={payNow.isPending} onClick={() => payNow.mutate(Math.min(500000, sel.payablePaise ?? 0))}>Pay {formatPaise(Math.min(500000, sel.payablePaise ?? 0))} now</Button>
                      <LinkButton href={`/app/suppliers/${sel.id}/pay`} variant="ghost">Choose bills to pay</LinkButton>
                      <LinkButton href={`/app/suppliers/${sel.id}`} variant="quiet">Other amount or mode</LinkButton>
                    </div>
                    <ErrorNote error={payNow.error} />
                    <span className="text-[13px] text-muted">Paid by UPI from the garage account. KEPLIX does not touch the money.</span>
                  </div>
                )}
                {(sel.payablePaise ?? 1) <= 0 && <span className="text-sm font-semibold text-ok">Nothing due. All bills are paid.</span>}
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
