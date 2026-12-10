"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, monthIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Chip, DataTable, EmptyState, ErrorState, Input, LinkButton, Loading, NoAccess, PageHeader, StatTile, TileGrid, ViewOnly } from "@/components/ui";

const TABS = [["all", "All"], ["unpaid", "Credit"], ["partial", "Part paid"], ["paid", "Paid"]] as const;
const ST = { unpaid: { l: "Credit", t: "estimate" }, partial: { l: "Part paid", t: "work" }, paid: { l: "Paid", t: "done" } } as const;

export default function Purchases() {
  const can = useCan(); const me = useMe();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("all");
  const [term, setTerm] = useState("");
  const allowed = can(["purchases.manage", "suppliers.view"]);
  const q = useQuery({ queryKey: ["purchases"], queryFn: () => api.purchases(), enabled: allowed });
  if (!allowed) return <NoAccess need="View purchases" person={me.data?.user.name} role={me.data?.role.name} />;
  const all = q.data ?? [];
  const canBuy = can("stock.costs");
  const month = monthIST();
  const thisMonth = all.filter((b) => b.billDate.startsWith(month));
  const owe = all.reduce((s, b) => s + ((b.totalPaise ?? 0) - (b.paidPaise ?? 0)), 0);
  const t = term.trim().toLowerCase();
  const shown = all.filter((b) => (tab === "all" || b.status === tab) && (!t || b.billNo.toLowerCase().includes(t) || (b.supplier?.name ?? "").toLowerCase().includes(t)));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Purchases" subtitle="Every bill from your suppliers. See what came in and what you still owe.">
        {!can("purchases.manage") && <ViewOnly />}
        {can("purchases.manage") && <LinkButton href="/app/purchases/new">Add purchase bill</LinkButton>}
      </PageHeader>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="purchases" error={q.error} onRetry={() => q.refetch()} />}
      {q.data && all.length === 0 && <EmptyState title="No purchase bills yet" body="Copy a supplier bill here and every line goes on your shelf.">{can("purchases.manage") && <LinkButton href="/app/purchases/new" variant="ghost">Add purchase bill</LinkButton>}</EmptyState>}
      {all.length > 0 && (
        <>
          <TileGrid>
            <StatTile label="Bills this month" value={thisMonth.length} note="Supplier bills entered" />
            {canBuy && <StatTile label="Bought this month" value={formatPaise(thisMonth.reduce((s, b) => s + (b.totalPaise ?? 0), 0))} note="Before returns" />}
            {canBuy && <StatTile label="Still to pay" value={formatPaise(owe)} note="Across all suppliers" tone={owe ? "owed" : "in"} />}
          </TileGrid>
          <div className="flex flex-wrap items-center gap-3">
            <div role="group" aria-label="Payment filter" className="inline-flex gap-0.5 rounded-xl bg-sunken p-1">
              {TABS.map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-9 rounded-xl px-4 text-[15px] font-semibold ${tab === k ? "bg-white text-ink shadow-[0_1px_2px_rgba(23,20,15,.1)]" : "text-ink-2"}`}>{l}</button>)}
            </div>
            <Input type="search" aria-label="Search purchases" placeholder="Search bill no. or supplier" value={term} onChange={(e) => setTerm(e.target.value)} className="max-w-xs" />
            <span className="text-sm text-ink-2">{shown.length} of {all.length} bills</span>
          </div>
          <section className="rounded-2xl border border-line bg-card p-[18px]">
            <DataTable label="Purchases" min={canBuy ? 720 : 600} rows={shown} rowKey={(b) => b.id} empty="No bills in this view. Nothing owed here." cols={[
              { header: "Their bill", w: "130px", cell: (b) => <Link href={`/app/purchases/${b.id}`} className="font-semibold underline">{b.billNo}</Link> },
              { header: "Date", w: "100px", cell: (b) => fmtDate(b.billDate) },
              { header: "Supplier", w: "minmax(0,1.6fr)", cell: (b) => b.supplier?.name ?? "—" },
              { header: "Items", right: true, w: "70px", cell: (b) => b.lines?.length ?? "—" },
              ...(canBuy ? [{ header: "Amount", right: true, w: "110px", cell: (b: (typeof all)[number]) => formatPaise(b.totalPaise) }] : []),
              { header: "Payment", w: "110px", cell: (b) => <Chip tone={ST[b.status].t}>{ST[b.status].l}</Chip> },
            ]} />
          </section>
          <p className="text-[13px] text-ink-2">{canBuy ? "Credit means the bill is still on the supplier ledger." : "You see which bills came in, not the rates or totals. Ask the owner for amounts."}</p>
        </>
      )}
    </div>
  );
}
