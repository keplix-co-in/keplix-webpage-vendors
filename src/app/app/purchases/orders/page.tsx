"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type PoStatus } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { DataTable, EmptyState, ErrorState, LinkButton, Loading, NoAccess, PageHeader, ViewOnly } from "@/components/ui";

const CHIP: Record<PoStatus, { l: string; cls: string }> = {
  sent: { l: "Sent", cls: "bg-[#fdf0c8] text-[#7a4b05]" }, partial: { l: "Partly received", cls: "bg-[#dde8fd] text-[#1d3f99]" },
  received: { l: "Received", cls: "bg-[#d8f3e1] text-[#135c32]" }, cancelled: { l: "Cancelled", cls: "bg-[#fde0dc] text-[#9b1c1c]" },
};
const no = (n: number) => `PO-${String(n).padStart(4, "0")}`;

/** Parts orders: every purchase order, plus a short form to place a new one. Place: purchases.manage. View: purchases.manage or suppliers.view. */
export default function Orders() {
  const can = useCan(); const me = useMe();
  const allowed = can(["purchases.manage", "suppliers.view"]); const manage = can("purchases.manage"); const costs = can("stock.costs");
  const list = useQuery({ queryKey: ["purchase-orders"], queryFn: () => api.purchaseOrders(), enabled: allowed });
  if (!allowed) return <NoAccess need="View purchase orders" person={me.data?.user.name} role={me.data?.role.name} />;
  const rows = list.data ?? [];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Parts orders" subtitle="Orders you have sent to suppliers, and what is still to arrive.">
        {!manage && <ViewOnly />}
        {manage && <LinkButton href="/app/purchases/orders/new">New purchase order</LinkButton>}
      </PageHeader>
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
