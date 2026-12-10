"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { fmtQty } from "@/lib/dates";
import { Card, Empty, ErrorNote, Loading, Money, PageHeader } from "@/components/ui";

export default function PartsReport() {
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "parts", from, to], queryFn: () => api.partsReport({ from, to }) });
  const r = q.data;
  const costs = r?.costPaise !== undefined; // cost and margin only come with stock.costs
  return (
    <>
      <PageHeader title="Parts report" />{picker}
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {r && (
        <>
          <Card className="mb-4 flex flex-wrap gap-6 text-sm">
            <div><div className="text-xs text-muted">Revenue</div><Money paise={r.revenuePaise} className="font-bold" /></div>
            {costs && <div><div className="text-xs text-muted">Cost</div><Money paise={r.costPaise} /></div>}
            {costs && <div><div className="text-xs text-muted">Margin</div><Money paise={r.marginPaise} className="font-bold text-ok" /></div>}
          </Card>
          {r.parts.length === 0 && <Empty>No parts sold in this range.</Empty>}
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
            {r.parts.map((p) => (
              <li key={p.partId} className="flex flex-wrap items-center gap-3 p-3">
                <Link href={`/app/parts/${p.partId}`} className="flex-1 underline">{p.name}</Link><span className="font-mono">{fmtQty(p.qty)} {p.unit}</span>
                <Money paise={p.revenuePaise} />{costs && <Money paise={p.marginPaise} className="text-ok" />}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
