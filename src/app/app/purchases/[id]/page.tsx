"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { SupplierPay } from "@/components/SupplierPay";
import { Chip, Crumb, DataTable, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const ST = { unpaid: { l: "Credit", t: "estimate", n: "Nothing paid yet. The bill is on the supplier ledger." }, partial: { l: "Part paid", t: "work", n: "Part of the bill is paid. The rest is on the supplier ledger." }, paid: { l: "Paid", t: "done", n: "Fully paid. Nothing is owed on this bill." } } as const;
const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";

/** Purchase bill detail (PODetail layout). The API has no purchase orders, so the receive-goods flow is not shown. */
export default function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe();
  const allowed = can(["purchases.manage", "suppliers.view"]);
  const q = useQuery({ queryKey: ["purchase", id], queryFn: () => api.purchase(id), enabled: allowed });
  if (!allowed) return <NoAccess need="View purchases" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  const b = q.data;
  if (!b) return <ErrorState what="this purchase" error={q.error} onRetry={() => q.refetch()} />;
  const owed = b.totalPaise != null && b.paidPaise != null ? b.totalPaise - b.paidPaise : undefined;
  const st = ST[b.status];
  const qtySum = (b.lines ?? []).reduce((s, l) => s + l.qty, 0);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3.5">
        <Crumb href="/app/purchases" label="Purchases" />
        <PageHeader title={b.entryNo ? `PB-${String(b.entryNo).padStart(4, "0")}` : b.billNo} subtitle={<>Purchase bill {b.billNo} from {b.supplier?.name ?? "the supplier"}. Stock went up when it was saved.{b.purchaseOrder && <> Received against <Link href={`/app/purchases/orders/${b.purchaseOrder.id}`} className="underline">PO-{String(b.purchaseOrder.poNo).padStart(4, "0")}</Link>.</>}</>}>
          {!can("purchases.manage") && <ViewOnly />}
        </PageHeader>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-card px-4 py-3"><span className="text-[13px] text-ink-2">Status</span><Chip tone={st.t}>{st.l}</Chip><span className="text-sm text-ink-2">{st.n}</span></div>
      <TileGrid>
        <StatTile label="Bill value" value={formatPaise(b.totalPaise)} note="With GST" />
        <StatTile label="Parts bought" value={fmtQty(qtySum)} note={`${b.lines?.length ?? 0} lines`} />
        <StatTile label="Still to pay" value={formatPaise(owed)} note={`Paid ${formatPaise(b.paidPaise)}`} tone={owed ? "owed" : "in"} />
      </TileGrid>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section className={SEC} aria-labelledby="ln-h"><h2 id="ln-h" className="font-sans text-[17px] font-[650]">Parts on this bill</h2>
            <DataTable label="Parts on this bill" min={560} rows={b.lines ?? []} rowKey={(l) => l.id} cols={[
              { header: "Part", w: "minmax(0,2fr)", cell: (l) => (l.part ? <Link href={`/app/parts/${l.part.id}`} className="font-semibold underline">{l.part.name}</Link> : "Part") },
              { header: "Qty", right: true, w: "80px", cell: (l) => `${fmtQty(l.qty)} ${l.part?.unit ?? ""}` },
              { header: "Rate", right: true, w: "90px", cell: (l) => formatPaise(l.ratePaise) },
              { header: "GST", right: true, w: "60px", cell: (l) => `${l.gstRate}%` },
              { header: "Amount", right: true, w: "100px", cell: (l) => <b>{formatPaise(l.totalPaise)}</b> },
            ]} /></section>
          <section className={SEC} aria-labelledby="pay-h"><h2 id="pay-h" className="font-sans text-[17px] font-[650]">Payments</h2>
            <DataTable label="Payments" min={420} rows={b.payments ?? []} rowKey={(p) => p.id} empty="No payment made on this bill yet." cols={[
              { header: "Date", w: "100px", cell: (p) => fmtDate(p.createdAt) },
              { header: "Mode", w: "80px", cell: (p) => p.mode.toUpperCase() },
              { header: "Reference", cell: (p) => p.ref ?? "" },
              { header: "Amount", right: true, w: "110px", cell: (p) => formatPaise(p.amountPaise) },
            ]} /></section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-5">
          <section className={SEC} aria-labelledby="od-h"><h2 id="od-h" className="font-sans text-[17px] font-[650]">Bill details</h2>
            <div className="flex justify-between gap-3 text-sm"><span className="text-ink-2">Supplier</span>{b.supplier ? <Link href={`/app/suppliers/${b.supplier.id}`} className="font-semibold underline">{b.supplier.name}</Link> : "—"}</div>
            <div className="flex justify-between gap-3 border-t border-line-soft pt-2 text-sm"><span className="text-ink-2">Bill date</span><span className="font-semibold">{fmtDate(b.billDate)}</span></div>
            <div className="flex justify-between gap-3 border-t border-line-soft pt-2 text-sm"><span className="text-ink-2">Bill value (with GST)</span><span className="font-semibold">{formatPaise(b.totalPaise)}</span></div>
          </section>
          {can("suppliers.pay") && (owed ?? 0) > 0 && b.supplier && <section className={SEC}><h2 className="font-sans text-[17px] font-[650]">Pay supplier</h2><SupplierPay supplierId={b.supplier.id} owedPaise={owed} /></section>}
        </aside>
      </div>
    </div>
  );
}
