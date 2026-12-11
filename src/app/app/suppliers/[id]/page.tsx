"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, todayIST } from "@/lib/dates";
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
  const [f, setF] = useState({ name: "", phone: "", gstin: "", creditDays: "", contactName: "", address: "", about: "" });
  const save = useMutation({
    mutationFn: () => api.updateSupplier(id, { name: f.name, phone: f.phone || null, gstin: f.gstin ? f.gstin.toUpperCase() : null, creditDays: f.creditDays ? Number(f.creditDays) : null, contactName: f.contactName || null, address: f.address || null, about: f.about || null }),
    onSuccess: () => { setEdit(false); void qc.invalidateQueries({ queryKey: ["supplier", id] }); void qc.invalidateQueries({ queryKey: ["suppliers"] }); },
  });
  // gate is suppliers.view; amounts come back only with stock.costs
  if (!can("suppliers.view")) return <NoAccess need="View supplier ledger" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  const d = q.data;
  if (!d) return <ErrorState what="this supplier" error={q.error} onRetry={() => q.refetch()} />;
  const s = d.supplier;
  const canEdit = can("purchases.manage");
  const open = d.bills.filter((b) => b.status !== "paid");
  const dueBills = open.map((b) => ({ b, due: dueDate(b.billDate, s.creditDays) })).filter((x): x is { b: typeof open[number]; due: string } => !!x.due).sort((a, c) => a.due.localeCompare(c.due));
  const today = todayIST();
  const fyStart = (() => { const y = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) >= 4 ? 0 : 1); return { y, from: `${y}-04-01` }; })();
  const fyBills = d.bills.filter((b) => b.billDate.slice(0, 10) >= fyStart.from);
  const daysLeft = dueBills[0] ? Math.ceil((new Date(dueBills[0].due).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86_400_000) : 0;
  const entryLabel = (b: { entryNo?: number | null; billNo: string }) => b.billNo;
  const billNo = (bid?: string | null) => d.bills.find((b) => b.id === bid)?.billNo ?? "";
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/suppliers" label="Suppliers" />
      <PageHeader title={s.name} subtitle={s.about ? `${s.about}. Everything you bought and paid, in one place.` : "Everything you bought and paid, in one place."}>
        {!canEdit && <ViewOnly />}
        {canEdit && <LinkButton href="/app/purchases/new" variant="ghost">Add purchase bill</LinkButton>}
        {canEdit && <LinkButton href="/app/purchases/orders" variant="ghost">New purchase order</LinkButton>}
        {can("suppliers.pay") && <LinkButton href="#pay-supplier" variant="ghost">Pay supplier</LinkButton>}
      </PageHeader>
      <TileGrid>
        <StatTile label="You owe" value={formatPaise(d.payablePaise)} note={`${open.length} bills open`} tone={d.payablePaise ? "owed" : "in"} />
        <StatTile label={`Bought in ${fyStart.y}-${String(fyStart.y + 1).slice(2)}`} value={formatPaise(fyBills.reduce((t, b) => t + (b.totalPaise ?? 0), 0))} note={`${fyBills.length} bills`} />
        <StatTile label="Paid so far" value={formatPaise(d.paidPaise)} note={`${d.payments.length} payments`} tone="in" />
        {dueBills[0] && <StatTile label="Oldest bill due" value={new Date(dueBills[0].due).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} note={`${entryLabel(dueBills[0].b)} · ${daysLeft >= 0 ? `${daysLeft} days left` : `${-daysLeft} days late`}`} />}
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
              { header: "Entry", cell: (e) => (e.type === "bill"
                ? <span className="flex flex-col"><span>Purchase bill</span><span className="text-[13px] text-muted">{e.billNo}</span></span>
                : <span className="flex flex-col"><span>Payment {e.mode === "upi" ? "by UPI" : e.mode === "cash" ? "in cash" : e.mode === "bank" ? "by bank" : "by cheque"}</span>{e.ref && <span className="text-[13px] text-muted">{e.mode === "upi" ? "UTR " : ""}{e.ref}</span>}</span>) },
              { header: "Bill", right: true, w: "100px", cell: (e) => (e.debitPaise ? formatPaise(e.debitPaise) : "") },
              { header: "Paid", right: true, w: "100px", cell: (e) => (e.creditPaise ? formatPaise(e.creditPaise) : "") },
              { header: "Balance", right: true, w: "100px", cell: (e) => <b>{formatPaise(e.balancePaise)}</b> },
            ]} />
            <span className="text-[13px] text-muted">Every bill adds to what you owe. Every payment takes it down. The last balance is what you owe today.</span></section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section className={SEC} aria-labelledby="sd-h"><h2 id="sd-h" className="font-sans text-[17px] font-[650]">Supplier details</h2>
            {([["Contact", s.contactName ?? "—"], ["Phone", s.phone ?? "—"], ["Address", s.address ?? "—"], ["GSTIN", s.gstin ?? "—"], ["Credit period", s.creditDays != null ? `${s.creditDays} days from bill date` : "—"]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-line-soft pt-2 text-sm first:border-0 first:pt-0"><span className="text-ink-2">{k}</span><span className="font-semibold">{v}</span></div>)}
            {s.phone ? <a href={`https://wa.me/${s.phone.replace(/\D/g, "").length === 10 ? "91" : ""}${s.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold hover:bg-paper">Message on WhatsApp</a> : <Button variant="ghost" disabled>Message on WhatsApp</Button>}
            {canEdit && !edit && <Button variant="ghost" onClick={() => { setF({ name: s.name, phone: s.phone ?? "", gstin: s.gstin ?? "", creditDays: s.creditDays != null ? String(s.creditDays) : "", contactName: s.contactName ?? "", address: s.address ?? "", about: s.about ?? "" }); setEdit(true); }}>Edit supplier</Button>}
            {edit && (
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
                <Field label="Name"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Contact person"><Input value={f.contactName} onChange={(e) => setF({ ...f, contactName: e.target.value })} /></Field>
                <Field label="What they sell"><Input value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
                <Field label="Address"><Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
                <Field label="Phone"><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
                <Field label="GSTIN"><Input maxLength={15} value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value })} className="font-mono" /></Field>
                <Field label="Credit days"><Input type="number" min="0" max="365" value={f.creditDays} onChange={(e) => setF({ ...f, creditDays: e.target.value })} /></Field>
                <div className="flex gap-2"><Button type="submit" disabled={save.isPending}>Save</Button><Button variant="ghost" onClick={() => setEdit(false)}>Cancel</Button></div>
                <ErrorNote error={save.error} />
              </form>
            )}
          </section>
          <section className={SEC} aria-labelledby="pt-h"><h2 id="pt-h" className="font-sans text-[17px] font-[650]">Parts supplied, with last rates</h2>
            <DataTable label="Parts supplied" min={420} rows={d.partsSupplied} rowKey={(r) => r.partId} empty="Nothing bought yet." cols={[
              { header: "Part", w: "minmax(0,1.6fr)", cell: (r) => r.name },
              { header: "Last bought", w: "90px", cell: (r) => new Date(r.lastAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) },
              { header: "Last rate", right: true, w: "80px", cell: (r) => <b>{formatPaise(r.ratePaise)}</b> },
              { header: "Before that", right: true, w: "80px", cell: (r) => (r.prevRatePaise != null ? formatPaise(r.prevRatePaise) : "—") },
            ]} /></section>
          <p className="text-[13px] leading-normal text-ink-2">Owner pays suppliers. Accountant sees everything here and can record payments. Manager sees purchases on the Parts orders page only.</p>
          {can("suppliers.pay") && (
            <section id="pay-supplier" className={SEC} aria-labelledby="ps-h"><h2 id="ps-h" className="font-sans text-[17px] font-[650]">Pay supplier</h2><SupplierPay supplierId={id} owedPaise={d.payablePaise} /></section>
          )}
        </aside>
      </div>
    </div>
  );
}
