"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { Empty, ErrorNote, Input, Loading, LinkButton, Money, PageHeader } from "@/components/ui";

export default function Parts() {
  const can = useCan();
  const [q, setQ] = useState(""); const [low, setLow] = useState(false);
  const list = useQuery({ queryKey: ["parts", q, low], queryFn: () => api.parts({ q: q || undefined, low: low ? "1" : undefined }) });
  const showBuy = can("stock.costs");
  return (
    <>
      <PageHeader title="Parts">
        {can("stock.costs") && <LinkButton href="/app/valuation" variant="ghost">Valuation</LinkButton>}
        {can("purchases.manage") && <LinkButton href="/app/purchases/new" variant="ghost">Enter purchase</LinkButton>}
        {can("stock.edit") && <LinkButton href="/app/parts/new">+ New part</LinkButton>}
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input aria-label="Search parts" type="search" placeholder="Search name, part no or brand" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-md" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> Low stock only</label>
      </div>
      {list.isLoading && <Loading />}<ErrorNote error={list.error} />
      {list.data?.length === 0 && <Empty>{low ? "Nothing is low on stock." : "No parts yet."}</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {list.data?.map((p) => (
          <li key={p.id}>
            <Link href={`/app/parts/${p.id}`} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <span className="min-w-40 flex-1 font-medium">{p.name}{p.partNo ? <span className="ml-2 font-mono text-xs text-muted">{p.partNo}</span> : null}</span>
              <span className={`font-mono ${p.negative ? "text-bad" : p.low ? "text-amber-700" : ""}`}>{fmtQty(p.onHand)} {p.unit}</span>
              {p.negative ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-bad">Negative</span>
                : p.low ? <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Low</span> : null}
              <span className="text-xs text-muted">Sell <Money paise={p.sellPaise} /></span>
              {showBuy && <span className="text-xs text-muted">Buy <Money paise={p.buyPaise} /></span>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
