"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, monthStartIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { SupplierPay } from "@/components/SupplierPay";
import { Button, DataTable, EmptyState, ErrorNote, ErrorState, Field, Input, LinkButton, Loading, Money, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

/** Suppliers board: list on the left, ledger of the chosen supplier on the right. */
export default function Suppliers() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: can("suppliers.view") });
  const [selId, setSelId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", gstin: "", creditDays: "" });
  const list = q.data ?? [];
  const sel = list.find((s) => s.id === selId) ?? list[0];
  const detail = useQuery({ queryKey: ["supplier", sel?.id], queryFn: () => api.supplier(sel!.id), enabled: !!sel && can("suppliers.view") });
  const monthStart = monthStartIST();
  const month = useQuery({ queryKey: ["purchases", "month", monthStart], queryFn: () => api.purchases({ from: monthStart }), enabled: can("suppliers.view") });
  const add = useMutation({
    mutationFn: () => api.addSupplier({ name: f.name, ...(f.phone ? { phone: f.phone } : {}), ...(f.gstin ? { gstin: f.gstin.toUpperCase() } : {}), ...(f.creditDays ? { creditDays: Number(f.creditDays) } : {}) }),
    onSuccess: (s) => { setAdding(false); setF({ name: "", phone: "", gstin: "", creditDays: "" }); setSelId(s.id); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
  });
  if (!can("suppliers.view")) return <NoAccess need="View supplier ledger" person={me.data?.user.name} role={me.data?.role.name} />;
  const total = list.reduce((s, x) => s + (x.payablePaise ?? 0), 0);
  const billed = (month.data ?? []).reduce((s, b) => s + (b.totalPaise ?? 0), 0);
  const d = detail.data;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Suppliers" subtitle="Who you buy parts from, what you owe them, and every bill and payment.">
        {!can("purchases.manage") && <ViewOnly />}
        {can("purchases.manage") && <LinkButton href="/app/purchases/new" variant="ghost">Add purchase bill</LinkButton>}
        {can("purchases.manage") && <Button onClick={() => setAdding(!adding)}>Add supplier</Button>}
      </PageHeader>
      {adding && (
        <form className="grid gap-3 rounded-2xl border border-line bg-card p-[22px] md:grid-cols-5" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          <Field label="GSTIN" hint="15 letters and digits."><Input maxLength={15} value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className="font-mono" /></Field>
          <Field label="Credit days"><Input type="number" min="0" max="365" value={f.creditDays} onChange={(e) => setF({ ...f, creditDays: e.target.value })} /></Field>
          <div className="flex items-end"><Button type="submit" disabled={add.isPending}>Save supplier</Button></div>
          <div className="md:col-span-5"><ErrorNote error={add.error} /></div>
        </form>
      )}
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="suppliers" error={q.error} onRetry={() => q.refetch()} />}
      {q.data && list.length === 0 && <EmptyState title="No suppliers yet" body="Add the shops you buy parts from. Every purchase bill then goes on their ledger." />}
      {list.length > 0 && (
        <>
          <TileGrid>
            <StatTile label="Total payable" value={formatPaise(total)} note={`Across ${list.length} suppliers`} tone={total ? "owed" : "in"} />
            {month.data && <StatTile label="Bills this month" value={formatPaise(billed)} note={`${month.data.length} purchase bills`} />}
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
                    {s.payablePaise != null && <span className="flex justify-between text-sm"><span className="text-ink-2">You owe</span><span className={`font-bold tabular-nums ${owed ? "text-bad" : "text-ok"}`}>{formatPaise(owed)}</span></span>}
                  </button>
                );
              })}
            </section>
            {sel && (
              <section aria-labelledby="lg-h" className="flex min-w-0 flex-[999_1_520px] flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1"><h2 id="lg-h" className="font-sans text-[17px] font-[650]"><Link href={`/app/suppliers/${sel.id}`} className="hover:underline">{sel.name}</Link> ledger</h2>
                    <span className="text-[13px] text-ink-2">{[sel.phone && `Phone ${sel.phone}`, sel.creditDays != null && `pays within ${sel.creditDays} days`].filter(Boolean).join(" · ") || "No contact saved"}</span></div>
                  {sel.payablePaise != null && <div className="flex flex-col items-end"><span className="text-[13px] text-ink-2">Balance payable</span><Money paise={sel.payablePaise} className={`text-2xl font-bold ${sel.payablePaise ? "text-bad" : "text-ok"}`} /></div>}
                </div>
                {detail.isLoading && <Loading />}
                {d && (
                  <DataTable label="Ledger" min={480} rows={d.ledger} rowKey={(e) => `${e.type}-${e.id}`} empty="Nothing yet." cols={[
                    { header: "Date", w: "90px", cell: (e) => fmtDate(e.at) },
                    { header: "Entry", cell: (e) => (e.type === "bill" ? <Link href={`/app/purchases/${e.id}`} className="underline">{e.label}</Link> : e.label) },
                    { header: "Bill", right: true, w: "100px", cell: (e) => (e.debitPaise ? formatPaise(e.debitPaise) : "") },
                    { header: "Paid", right: true, w: "100px", cell: (e) => (e.creditPaise ? formatPaise(e.creditPaise) : "") },
                    { header: "Balance", right: true, w: "100px", cell: (e) => <span className="font-semibold">{formatPaise(e.balancePaise)}</span> },
                  ]} />
                )}
                {can("suppliers.pay") && (sel.payablePaise ?? 0) > 0 && <div className="border-t border-line-soft pt-3.5"><SupplierPay supplierId={sel.id} owedPaise={sel.payablePaise} /></div>}
                {sel.payablePaise === 0 && <span className="text-sm font-semibold text-ok">Nothing due. All bills are paid.</span>}
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
