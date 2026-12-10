"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { SupplierPay } from "@/components/SupplierPay";
import { Button, Chip, Crumb, DataTable, ErrorNote, ErrorState, Field, Input, LinkButton, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const ST = { unpaid: { l: "Unpaid", t: "bad" }, partial: { l: "Part paid", t: "estimate" }, paid: { l: "Paid", t: "done" } } as const;
const dueDate = (billDate: string, days?: number | null) => (days == null ? null : new Date(new Date(billDate).getTime() + days * 86_400_000).toISOString());
const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";

export default function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["supplier", id], queryFn: () => api.supplier(id), enabled: can("suppliers.view") });
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", gstin: "", creditDays: "" });
  const save = useMutation({
    mutationFn: () => api.updateSupplier(id, { name: f.name, phone: f.phone || null, gstin: f.gstin ? f.gstin.toUpperCase() : null, creditDays: f.creditDays ? Number(f.creditDays) : null }),
    onSuccess: () => { setEdit(false); void qc.invalidateQueries({ queryKey: ["supplier", id] }); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
  });
  if (!can("suppliers.view")) return <NoAccess need="View supplier ledger" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  const d = q.data;
  if (!d) return <ErrorState what="this supplier" error={q.error} onRetry={() => q.refetch()} />;
  const s = d.supplier;
  const canEdit = can("purchases.manage");
  const open = d.bills.filter((b) => b.status !== "paid");
  const dues = open.map((b) => dueDate(b.billDate, s.creditDays)).filter((x): x is string => !!x).sort();
  const billNo = (bid?: string | null) => d.bills.find((b) => b.id === bid)?.billNo ?? "";
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/suppliers" label="Suppliers" />
      <PageHeader title={s.name} subtitle="Everything you bought and paid, in one place.">
        {!canEdit && <ViewOnly />}
        {canEdit && <LinkButton href="/app/purchases/new" variant="ghost">Add purchase bill</LinkButton>}
      </PageHeader>
      <TileGrid>
        <StatTile label="You owe" value={formatPaise(d.payablePaise)} note={`${open.length} bills open`} tone={d.payablePaise ? "owed" : "in"} />
        <StatTile label="Bought so far" value={formatPaise(d.billedPaise)} note={`${d.bills.length} bills`} />
        <StatTile label="Paid so far" value={formatPaise(d.paidPaise)} note={`${d.payments.length} payments`} tone="in" />
        {dues[0] && <StatTile label="Oldest bill due" value={fmtDate(dues[0])} note={`${open.length} unpaid`} />}
      </TileGrid>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section className={SEC} aria-labelledby="pb-h"><h2 id="pb-h" className="font-sans text-[17px] font-[650]">Purchase bills</h2>
            <DataTable label="Purchase bills" min={560} rows={d.bills} rowKey={(b) => b.id} empty="No bills yet." cols={[
              { header: "Bill", w: "110px", cell: (b) => <Link href={`/app/purchases/${b.id}`} className="font-semibold underline">{b.billNo}</Link> },
              { header: "Date", w: "100px", cell: (b) => fmtDate(b.billDate) },
              { header: "Due", w: "100px", cell: (b) => fmtDate(dueDate(b.billDate, s.creditDays)) },
              { header: "Amount", right: true, cell: (b) => formatPaise(b.totalPaise) },
              { header: "Outstanding", right: true, cell: (b) => formatPaise(b.totalPaise != null && b.paidPaise != null ? b.totalPaise - b.paidPaise : undefined) },
              { header: "Status", w: "100px", cell: (b) => <Chip tone={ST[b.status].t}>{ST[b.status].l}</Chip> },
            ]} /></section>
          <section className={SEC} aria-labelledby="py-h"><h2 id="py-h" className="font-sans text-[17px] font-[650]">Payments made</h2>
            <DataTable label="Payments made" min={480} rows={d.payments} rowKey={(p) => p.id} empty="No payments yet." cols={[
              { header: "Date", w: "100px", cell: (p) => fmtDate(p.createdAt) },
              { header: "Mode", w: "80px", cell: (p) => p.mode.toUpperCase() },
              { header: "Reference", cell: (p) => p.ref ?? "" },
              { header: "Against", w: "110px", cell: (p) => billNo(p.purchaseBillId) },
              { header: "Amount", right: true, w: "110px", cell: (p) => formatPaise(p.amountPaise) },
            ]} /></section>
          <section className={SEC} aria-labelledby="lg-h"><h2 id="lg-h" className="font-sans text-[17px] font-[650]">Ledger</h2>
            <DataTable label="Ledger" min={480} rows={d.ledger} rowKey={(e) => `${e.type}-${e.id}`} empty="Nothing yet." cols={[
              { header: "Date", w: "100px", cell: (e) => fmtDate(e.at) },
              { header: "Entry", cell: (e) => e.label },
              { header: "Bill", right: true, w: "100px", cell: (e) => (e.debitPaise ? formatPaise(e.debitPaise) : "") },
              { header: "Paid", right: true, w: "100px", cell: (e) => (e.creditPaise ? formatPaise(e.creditPaise) : "") },
              { header: "Balance", right: true, w: "100px", cell: (e) => <b>{formatPaise(e.balancePaise)}</b> },
            ]} />
            <span className="text-[13px] text-muted">Every bill adds to what you owe. Every payment takes it down. The last balance is what you owe today.</span></section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section className={SEC} aria-labelledby="sd-h"><h2 id="sd-h" className="font-sans text-[17px] font-[650]">Supplier details</h2>
            {([["Phone", s.phone ?? "—"], ["GSTIN", s.gstin ?? "—"], ["Credit period", s.creditDays != null ? `${s.creditDays} days from bill date` : "—"]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-line-soft pt-2 text-sm first:border-0 first:pt-0"><span className="text-ink-2">{k}</span><span className="font-semibold">{v}</span></div>)}
            {canEdit && !edit && <Button variant="ghost" onClick={() => { setF({ name: s.name, phone: s.phone ?? "", gstin: s.gstin ?? "", creditDays: s.creditDays != null ? String(s.creditDays) : "" }); setEdit(true); }}>Edit supplier</Button>}
            {edit && (
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
                <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
                <Field label="GSTIN"><Input maxLength={15} value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className="font-mono" /></Field>
                <Field label="Credit days"><Input type="number" min="0" max="365" value={f.creditDays} onChange={(e) => setF({ ...f, creditDays: e.target.value })} /></Field>
                <div className="flex gap-2"><Button type="submit" disabled={save.isPending}>Save</Button><Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button></div>
                <ErrorNote error={save.error} />
              </form>
            )}
          </section>
          {can("suppliers.pay") && (
            <section className={SEC} aria-labelledby="ps-h"><h2 id="ps-h" className="font-sans text-[17px] font-[650]">Pay supplier</h2><SupplierPay supplierId={id} owedPaise={d.payablePaise} /></section>
          )}
        </aside>
      </div>
    </div>
  );
}
