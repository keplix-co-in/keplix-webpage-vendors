"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Part, type CatRow } from "@/lib/api";
import { fmtQty } from "@/lib/dates";
import { Input, Money } from "@/components/ui";
import { useLocked } from "@/hooks/useLocked";

/** "Add from stock": search parts, each result shows what is on hand. Selecting fills the line (name, sell price, GST %, partId). Needs stock.view. */
export function StockPicker({ onPick, onService }: { onPick: (p: Part) => void; onService?: (s: CatRow) => void }) {
  const tr = useT();
  const [q, setQ] = useState("");
  // a plan without stock: no part suggestions, the name is just typed. Saved services are still searchable.
  const noStock = useLocked("stock");
  const list = useQuery({ queryKey: ["parts", q, false], queryFn: () => api.parts({ q: q || undefined }), enabled: !noStock });
  // the garage's own labour jobs from Services & prices, matched the same way: every word starts a word
  const cat = useQuery({ queryKey: ["catalogue"], queryFn: api.catalogue, enabled: !!onService });
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const services = !onService || !words.length ? [] : (cat.data?.services ?? []).filter((s) => words.every((w) => s.name.toLowerCase().split(/[^a-z0-9]+/).some((t) => t.startsWith(w)))).slice(0, 8);
  if (noStock && !onService) return null;
  return (
    <div className="col-span-2 md:col-span-6">
      <Input aria-label={noStock ? tr("Search a service") : tr("Search stock")} type="search" placeholder={noStock ? tr("Search a service") : onService ? tr("Search a part or a service") : tr("Add from stock: search part")} value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim().length > 0 && (
        <ul className="mt-1 max-h-48 divide-y divide-line overflow-y-auto rounded-lg border border-line bg-white text-sm" aria-label={tr("Stock results")}>
          {(noStock ? [] : list.data ?? []).slice(0, 20).map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { onPick(p); setQ(""); }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-paper">
                <span className="flex-1">{p.name}</span>
                <span className={`font-mono text-xs ${p.negative || p.onHand <= 0 ? "text-bad" : ""}`}>{tr("{a} {b} on hand", { a: fmtQty(p.onHand), b: p.unit })}</span>
                <Money paise={p.sellPaise} />
              </button>
            </li>
          ))}
          {services.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => { onService!(s); setQ(""); }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-paper">
                <span className="flex-1">{s.name}</span><span className="text-xs text-muted">{tr("Service")}</span><Money paise={s.pricePaise} />
              </button>
            </li>
          ))}
          {!noStock && list.data?.length === 0 && services.length === 0 && <li className="px-3 py-2 text-muted">{tr("No part matches “{a}”. Type the name in the box below.", { a: q })}</li>}
        </ul>
      )}
    </div>
  );
}
