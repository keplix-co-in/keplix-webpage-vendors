"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { Button, ErrorState, Loading, NoAccess, PageHeader } from "@/components/ui";

/** Label print: a shelf label with the part name, part number, rack, sell price and barcode number. Needs stock.edit. */
export default function PartLabel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe();
  const q = useQuery({ queryKey: ["part", id], queryFn: () => api.part(id), enabled: can("stock.edit") });
  if (!can("stock.edit")) return <NoAccess need="Add or edit parts" person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorState what="this part" error={q.error} onRetry={() => q.refetch()} />;
  const p = q.data.part;
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-ink-2"><Link href="/app/parts" className="font-semibold">Inventory</Link><span aria-hidden>/</span><Link href={`/app/parts/${id}`} className="font-semibold">{p.name}</Link><span aria-hidden>/</span><span>Label print</span></nav>
      <PageHeader title="Label print" subtitle="Print a label for the shelf or the box.">
        <Button onClick={() => window.print()}>Print label</Button>
      </PageHeader>
      <div className="w-72 rounded-xl border-2 border-ink bg-white p-4">
        <div className="text-base font-bold leading-tight">{p.name}</div>
        <div className="mt-1 font-mono text-xs">{[p.partNo, p.brand].filter(Boolean).join(" · ")}</div>
        <div className="mt-2 flex items-end justify-between"><span className="text-xs">{p.rack ? `Rack ${p.rack}` : ""}</span><span className="text-xl font-bold">{formatPaise(p.sellPaise)}</span></div>
        <div className="mt-2 border-t border-ink pt-2 text-center font-mono text-sm tracking-[0.2em]">{p.barcode ?? "Barcode not made yet"}</div>
      </div>
      {!p.barcode && <p className="text-sm text-ink-2">Make the barcode first: open Edit part and press Generate barcode.</p>}
    </div>
  );
}
