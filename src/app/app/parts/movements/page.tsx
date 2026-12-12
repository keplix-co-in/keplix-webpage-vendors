"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { Button, Crumb, LinkButton, DataTable, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Select, StatTile, TileGrid } from "@/components/ui";

const TYPES = [["", "All"], ["in", "In"], ["out", "Out"], ["adjust", "Adjust"], ["return", "Return"]] as const;
const LABEL: Record<string, string> = { in: "In", out: "Out", adjust: "Adjust", return: "Return" };
const CHIP: Record<string, string> = { in: "bg-[#d8f3e1] text-[#135c32]", out: "bg-[#dde8fd] text-[#1d3f99]", adjust: "bg-[#fdf0c8] text-[#7a4b05]", return: "bg-[#efece5] text-[#4a443b]" };
const KIND: Record<string, string> = { purchase: "Purchase", job: "Job", bill: "Bill", count: "Stock count", manual: "Manual" };

/** Stock movements board: the append-only ledger of every in, out, adjust and return. Read only; needs stock.view. No rupee values here. */
export default function Movements() {
  const can = useCan(); const me = useMe();
  const [type, setType] = useState(""); const [partId, setPartId] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const ok = can("stock.view");
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: ok });
  const q = useQuery({ queryKey: ["movements", type, partId, from, to], queryFn: () => api.stockMovements({ type: type || undefined, partId: partId || undefined, from: from || undefined, to: to || undefined }), enabled: ok });
  if (!ok) return <NoAccess need="See stock movements" person={me.data?.user.name} role={me.data?.role.name} />;
  const rows = q.data?.movements ?? []; const sum = q.data?.summary;
  const dt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });
  const tm = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
  function download() {
    const csv = [["Date", "Time", "Part", "Type", "Reference", "Qty", "Balance", "By"], ...rows.map((m) => [dt(m.createdAt), tm(m.createdAt), m.part?.name ?? "", LABEL[m.type], m.refLabel ?? KIND[m.refType], String(m.qty), String(m.balanceAfter), m.by ?? ""])]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "stock-ledger.csv"; a.click(); URL.revokeObjectURL(a.href);
  }
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/parts" label="Inventory" here="Stock movements" />
      <PageHeader title="Stock movements" subtitle="Every part that came in, went out or was corrected. Nothing is changed or deleted here, only added.">
        <Button variant="ghost" onClick={download} disabled={rows.length === 0}>Download ledger</Button>
        {can("stock.edit") && <LinkButton href="/app/parts/count">Start a stock count</LinkButton>}
      </PageHeader>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="stock movements" error={q.error} onRetry={() => q.refetch()} />}
      {sum && (
        <TileGrid>
          <StatTile label="Movements shown" value={sum.count} note="Newest first" />
          <StatTile label="Pieces in" value={fmtQty(sum.piecesIn)} note="From purchase bills" tone="in" />
          <StatTile label="Pieces out" value={fmtQty(sum.piecesOut)} note="Jobs and bills" />
          <StatTile label="Corrections" value={sum.corrections} note="Adjustments and counts" />
        </TileGrid>
      )}
      <div className="flex flex-wrap items-end gap-3.5">
        <Field label="Part"><Select value={partId} onChange={(e) => setPartId(e.target.value)}><option value="">All parts</option>{parts.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <div role="group" aria-label="Type" className="inline-flex gap-1 rounded-full bg-sunken p-1">
          {TYPES.map(([v, l]) => <button key={l} type="button" aria-pressed={type === v} onClick={() => setType(v)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${type === v ? "bg-white text-ink" : "text-ink-2"}`}>{l}</button>)}
        </div>
      </div>
      {q.data && (
        <section className="rounded-2xl border border-line bg-card p-[18px]">
          <DataTable label="Stock movements" min={760} rows={rows} rowKey={(m) => m.id} empty="No movements of this type in these dates." cols={[
            { header: "Date", w: "110px", cell: (m) => <span>{dt(m.createdAt)} <span className="text-muted">{tm(m.createdAt)}</span></span> },
            { header: "Part", w: "minmax(0,2fr)", cell: (m) => m.part?.name ?? "—" },
            { header: "Type", w: "90px", cell: (m) => <span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${CHIP[m.type]}`}>{LABEL[m.type]}</span> },
            { header: "Reference", w: "minmax(0,1.3fr)", cell: (m) => <span className="flex flex-col"><span className="font-semibold">{m.refLabel ?? "—"}</span><span className="text-xs text-muted">{KIND[m.refType]}</span></span> },
            { header: "Qty", w: "70px", right: true, cell: (m) => <span className={m.qty > 0 ? "font-bold text-ok" : "font-bold"}>{m.qty > 0 ? "+" : "−"}{fmtQty(Math.abs(m.qty))}</span> },
            { header: "Balance", w: "80px", right: true, cell: (m) => fmtQty(m.balanceAfter) },
            { header: "By", w: "100px", cell: (m) => m.by ?? "—" },
          ]} />
        </section>
      )}
      <p className="text-[13px] text-muted">Out entries are made when a bill is created, not when the mechanic asks for the part. Owner, Manager and Accountant can read this. Rupee values are in Stock valuation, not here.</p>
    </div>
  );
}
