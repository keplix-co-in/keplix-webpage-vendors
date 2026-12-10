"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtQty } from "@/lib/dates";
import { Card, Empty, ErrorNote, Loading, Money, PageHeader } from "@/components/ui";

export default function Valuation() {
  const q = useQuery({ queryKey: ["valuation"], queryFn: api.valuation });
  return (
    <>
      <PageHeader title="Stock valuation" />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data && (
        <>
          <Card className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div><div className="text-xs text-muted">Total at buy price</div><Money paise={q.data.totalValuePaise} className="text-2xl font-bold" /></div>
            {q.data.negativeCount > 0 && <Link href="/app/parts" className="text-sm text-bad underline">{q.data.negativeCount} parts have negative stock (counted as 0)</Link>}
          </Card>
          {q.data.parts.length === 0 && <Empty>No parts yet.</Empty>}
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
            {q.data.parts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
                <Link href={`/app/parts/${p.id}`} className="flex-1 underline">{p.name}</Link>
                <span className="font-mono">{fmtQty(p.onHand)} {p.unit}</span><span className="text-xs text-muted">@ <Money paise={p.buyPaise} /></span><Money paise={p.valuePaise} className="font-bold" />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
