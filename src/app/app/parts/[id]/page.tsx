"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type StockMovement } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { Button, Card, ErrorNote, Field, Input, Loading, LinkButton, Money, PageHeader } from "@/components/ui";

/** Where a movement came from: one click to the purchase / bill / job that caused it. */
export function movementLink(m: StockMovement): string | null {
  if (!m.refId) return null;
  if (m.refType === "purchase") return `/app/purchases/${m.refId}`;
  if (m.refType === "bill") return `/app/bills/${m.refId}`;
  if (m.refType === "job") return `/app/jobs/${m.refId}`;
  return null;
}

export default function PartPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["part", id], queryFn: () => api.part(id) });
  const [qty, setQty] = useState(""); const [note, setNote] = useState("");
  const adjust = useMutation({
    mutationFn: () => api.adjustPart(id, { qty: Number(qty), note }),
    onSuccess: () => { setQty(""); setNote(""); void qc.invalidateQueries({ queryKey: ["part", id] }); void qc.invalidateQueries({ queryKey: ["parts"] }); },
  });
  if (q.isLoading) return <Loading />;
  if (!q.data) return <ErrorNote error={q.error ?? new Error("Part not found")} />;
  const { part: p, movements } = q.data;
  return (
    <>
      <PageHeader title={p.name}>
        {can("stock.edit") && <LinkButton href={`/app/parts/${id}/edit`} variant="ghost">Edit</LinkButton>}
        {can("purchases.manage") && <LinkButton href={`/app/purchases/new?partId=${id}`}>Buy this part</LinkButton>}
        {can(["purchases.manage", "suppliers.view"]) && <LinkButton href="/app/purchases" variant="ghost">Purchases</LinkButton>}
      </PageHeader>
      <Card className="mb-4 grid gap-2 text-sm md:grid-cols-4">
        <div><div className="text-xs text-muted">On hand</div><div className={`font-mono text-xl font-bold ${p.negative ? "text-bad" : ""}`}>{fmtQty(p.onHand)} {p.unit}</div>{p.negative && <div className="text-xs text-bad">Negative: enter the purchase</div>}</div>
        <div><div className="text-xs text-muted">Reorder level</div><div className="font-mono">{fmtQty(p.reorderLevel)}{p.low ? " · low" : ""}</div></div>
        <div><div className="text-xs text-muted">Sell</div><Money paise={p.sellPaise} /></div>
        {can("stock.costs") && <div><div className="text-xs text-muted">Buy</div><Money paise={p.buyPaise} /></div>}
        <div className="text-xs text-muted">{[p.partNo, p.brand, p.hsn && `HSN ${p.hsn}`, `GST ${p.gstRate}%`, p.rack && `Rack ${p.rack}`].filter(Boolean).join(" · ")}</div>
      </Card>
      {can("stock.edit") && (
        <Card className="mb-4">
          <form className="grid gap-2 md:grid-cols-4" onSubmit={(e) => { e.preventDefault(); adjust.mutate(); }}>
            <Field label="Adjust by (+/-)"><Input required type="number" step="any" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="-2 or 5" /></Field>
            <div className="md:col-span-2"><Field label="Reason (3+ letters)"><Input required minLength={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Stock count, damaged..." /></Field></div>
            <div className="flex items-end"><Button type="submit" disabled={adjust.isPending || Number(qty) === 0}>Adjust stock</Button></div>
            <div className="md:col-span-4"><ErrorNote error={adjust.error} /></div>
          </form>
        </Card>
      )}
      <Card>
        <h2 className="mb-2 font-bold">Movements</h2>
        {movements.length === 0 && <p className="text-sm text-muted">No movements yet.</p>}
        <ul className="divide-y divide-line text-sm">
          {movements.map((m) => {
            const href = movementLink(m);
            return (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-2">
                <span className="w-24 text-xs text-muted">{new Date(m.createdAt).toLocaleDateString("en-IN")}</span>
                <span className="w-16 uppercase">{m.type}</span>
                <span className={`w-16 font-mono ${m.qty < 0 ? "text-bad" : "text-ok"}`}>{m.qty > 0 ? "+" : ""}{fmtQty(m.qty)}</span>
                <span className="font-mono text-xs">bal {fmtQty(m.balanceAfter)}{m.negative ? " (negative)" : ""}</span>
                <span className="flex-1 text-muted">{m.note ?? m.refType}</span>
                {href && <Link href={href} className="text-xs underline">Open {m.refType}</Link>}
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
