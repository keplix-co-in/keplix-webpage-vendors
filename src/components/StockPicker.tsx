"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Part } from "@/lib/api";
import { fmtQty } from "@/lib/dates";
import { Input, Money } from "@/components/ui";

/** "Add from stock": search parts, each result shows what is on hand. Selecting fills the line (name, sell price, GST %, partId). Needs stock.view. */
export function StockPicker({ onPick }: { onPick: (p: Part) => void }) {
  const [q, setQ] = useState("");
  const list = useQuery({ queryKey: ["parts", q, false], queryFn: () => api.parts({ q: q || undefined }) });
  return (
    <div className="col-span-2 md:col-span-6">
      <Input aria-label="Search stock" type="search" placeholder="Add from stock: search part" value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim().length > 0 && (
        <ul className="mt-1 max-h-48 divide-y divide-line overflow-y-auto rounded-lg border border-line bg-white text-sm" aria-label="Stock results">
          {(list.data ?? []).slice(0, 20).map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { onPick(p); setQ(""); }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-paper">
                <span className="flex-1">{p.name}</span>
                <span className={`font-mono text-xs ${p.negative || p.onHand <= 0 ? "text-bad" : ""}`}>{fmtQty(p.onHand)} {p.unit} on hand</span>
                <Money paise={p.sellPaise} />
              </button>
            </li>
          ))}
          {list.data?.length === 0 && <li className="px-3 py-2 text-muted">No part matches “{q}”. Add it under Inventory first.</li>}
        </ul>
      )}
    </div>
  );
}
