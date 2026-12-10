"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api, type PoStatus } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, DataTable, EmptyState, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Select, ViewOnly } from "@/components/ui";

const CHIP: Record<PoStatus, { l: string; cls: string }> = {
  sent: { l: "Sent", cls: "bg-[#fdf0c8] text-[#7a4b05]" }, partial: { l: "Partly received", cls: "bg-[#dde8fd] text-[#1d3f99]" },
  received: { l: "Received", cls: "bg-[#d8f3e1] text-[#135c32]" }, cancelled: { l: "Cancelled", cls: "bg-[#fde0dc] text-[#9b1c1c]" },
};
const no = (n: number) => `PO-${String(n).padStart(4, "0")}`;

/** Parts orders: every purchase order, plus a short form to place a new one. Place: purchases.manage. View: purchases.manage or suppliers.view. */
export default function Orders() {
  const can = useCan(); const me = useMe(); const router = useRouter(); const qc = useQueryClient();
  const allowed = can(["purchases.manage", "suppliers.view"]); const manage = can("purchases.manage"); const costs = can("stock.costs");
  const list = useQuery({ queryKey: ["purchase-orders"], queryFn: () => api.purchaseOrders(), enabled: allowed });
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: manage });
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: manage });
  const [adding, setAdding] = useState(false);
  const [sup, setSup] = useState(""); const [due, setDue] = useState("");
  const [lines, setLines] = useState<{ partId: string; qty: string }[]>([{ partId: "", qty: "1" }]);
  const place = useMutation({
    mutationFn: () => api.createPurchaseOrder({ supplierId: sup, ...(due ? { expectedOn: due } : {}), lines: lines.filter((l) => l.partId && Number(l.qty) > 0).map((l) => ({ partId: l.partId, qty: Number(l.qty) })) }),
    onSuccess: (o) => { void qc.invalidateQueries({ queryKey: ["purchase-orders"] }); router.push(`/app/purchases/orders/${o.id}`); },
  });
  if (!allowed) return <NoAccess need="View purchase orders" person={me.data?.user.name} role={me.data?.role.name} />;
  const rows = list.data ?? [];
  const ok = !!sup && lines.some((l) => l.partId && Number(l.qty) > 0);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Parts orders" subtitle="Orders you have sent to suppliers, and what is still to arrive.">
        {!manage && <ViewOnly />}
        {manage && <Button onClick={() => setAdding(!adding)}>New purchase order</Button>}
      </PageHeader>
      {adding && (
        <form className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]" onSubmit={(e) => { e.preventDefault(); place.mutate(); }}>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Supplier"><Select required value={sup} onChange={(e) => setSup(e.target.value)}><option value="">Choose a supplier</option>{suppliers.data?.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
            <Field label="Expected by" hint="Optional."><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
          </div>
          {lines.map((l, i) => (
            <div key={i} className="grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_110px_auto]">
              <Field label={i === 0 ? "Part" : "Another part"}><Select value={l.partId} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, partId: e.target.value } : x)))}><option value="">Choose a part</option>{parts.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
              <Field label="Qty"><Input type="number" min="0" step="any" value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} /></Field>
              <Button variant="ghost" onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : lines)}>Remove</Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2.5"><Button variant="ghost" onClick={() => setLines([...lines, { partId: "", qty: "1" }])}>Add another part</Button><Button type="submit" disabled={!ok || place.isPending}>Place order</Button></div>
          <ErrorNote error={place.error} />
          <span className="text-[13px] text-muted">Rates are filled from each part&apos;s last buy price.</span>
        </form>
      )}
      {list.isLoading && <Loading />}
      {list.error && <ErrorState what="orders" error={list.error} onRetry={() => list.refetch()} />}
      {list.data && rows.length === 0 && <EmptyState title="No purchase orders yet" body="Place an order with a supplier here, then tick off what arrives." />}
      {rows.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-[18px]">
          <DataTable label="Purchase orders" min={costs ? 700 : 560} rows={rows} rowKey={(o) => o.id} cols={[
            { header: "Order", w: "90px", cell: (o) => <Link href={`/app/purchases/orders/${o.id}`} className="font-semibold underline">{no(o.poNo)}</Link> },
            { header: "Date", w: "100px", cell: (o) => fmtDate(o.createdAt) },
            { header: "Supplier", w: "minmax(0,1.6fr)", cell: (o) => o.supplier?.name ?? "—" },
            { header: "Parts", right: true, w: "70px", cell: (o) => fmtQty(o.orderedQty) },
            { header: "Pending", right: true, w: "80px", cell: (o) => fmtQty(o.pendingQty) },
            ...(costs ? [{ header: "Value", right: true, w: "100px", cell: (o: (typeof rows)[number]) => formatPaise(o.valuePaise) }] : []),
            { header: "Status", w: "130px", cell: (o) => <span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${CHIP[o.status].cls}`}>{CHIP[o.status].l}</span> },
          ]} />
        </section>
      )}
    </div>
  );
}
