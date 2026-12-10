"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type JobStatus } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Card, ErrorNote, Field, Input, Loading, Money, PageHeader, PlateChip, Phone, Select, StatusPill } from "@/components/ui";
import { NEXT } from "@/lib/jobs";
import { rupeesToPaise } from "@/lib/money";
import { StockPicker } from "@/components/StockPicker";

export default function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter(); const qc = useQueryClient(); const can = useCan();
  const q = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id) });
  const staff = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: can("jobs.assign") && can("staff.view") });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["job", id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  const status = useMutation({ mutationFn: (s: JobStatus) => api.updateJob(id, { status: s }), onSuccess: refresh });
  const assign = useMutation({ mutationFn: (m: string) => api.assign(id, m), onSuccess: refresh });
  const bill = useMutation({ mutationFn: () => api.makeBill(id), onSuccess: (r) => router.push(`/app/bills/${r.bill.id}`) });
  const del = useMutation({ mutationFn: (l: string) => api.deleteLine(id, l), onSuccess: refresh });
  const approve = useMutation({ mutationFn: (v: { l: string; a: boolean }) => api.updateLine(id, v.l, { approved: v.a }), onSuccess: refresh });
  const [line, setLine] = useState({ kind: "labour" as "labour" | "part", name: "", qty: "1", price: "", gst: "", partId: "" });
  const add = useMutation({
    mutationFn: () => api.addLine(id, { kind: line.kind, name: line.name, qty: Number(line.qty), unitPaise: rupeesToPaise(line.price) ?? 0, gstRate: Number(line.gst) || 0, ...(line.partId ? { partId: line.partId } : {}) }),
    onSuccess: () => { setLine({ ...line, name: "", price: "", gst: "", partId: "" }); refresh(); void qc.invalidateQueries({ queryKey: ["parts"] }); },
  });

  if (q.isLoading) return <Loading />;
  const j = q.data;
  if (!j) return <ErrorNote error={q.error ?? new Error("Job not found")} />;
  const lines = j.lines ?? [];
  const canBill = can("bills.create") && ["qc", "ready", "delivered"].includes(j.status);
  const total = j.estimatePaise ?? null;
  const assignee = j.assignedTo?.name ?? (j.assignedToId ? "Assigned" : null);

  return (
    <>
      <PageHeader title={`Job #${j.number}`}>
        <StatusPill status={j.status} />
        {can("jobs.edit") && (NEXT[j.status] ?? []).map((n) => <Button key={n.to} disabled={status.isPending} onClick={() => status.mutate(n.to)}>{n.label}</Button>)}
        {j.bill ? <Link href={`/app/bills/${j.bill.id}`} className="inline-flex min-h-10 items-center rounded-lg border border-line bg-card px-4 text-sm font-semibold">Open bill</Link>
          : canBill && <Button variant="dark" disabled={bill.isPending} onClick={() => bill.mutate()}>Make bill</Button>}
      </PageHeader>
      <ErrorNote error={status.error ?? assign.error ?? bill.error ?? del.error ?? add.error ?? approve.error} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-2 lg:col-span-1">
          <PlateChip plate={j.vehicle?.plate} />
          <div className="text-sm">{[j.vehicle?.make, j.vehicle?.model].filter(Boolean).join(" ") || "—"}</div>
          <div className="text-sm">
            {j.customer ? <Link className="underline" href={`/app/customers/${j.customer.id}`}>{j.customer.name}</Link> : "—"} · <Phone value={j.customer?.phone} />
          </div>
          <p className="text-sm text-muted">{j.complaint}</p>
          <div className="text-xs text-muted">Odometer: <span className="font-mono">{j.odometerKm ?? "—"}</span> km</div>
          {can("jobs.assign") && (
            <Field label="Assigned to">
              <Select value="" onChange={(e) => e.target.value && assign.mutate(e.target.value)}>
                <option value="">{assignee ?? "Unassigned"}</option>
                {(staff.data ?? []).filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
          )}
          {!can("jobs.assign") && <div className="text-sm">Assigned: {assignee ?? "—"}</div>}
        </Card>
        <Card className="lg:col-span-2">
          <h2 className="mb-2 font-bold">Estimate</h2>
          {lines.length === 0 && <p className="text-sm text-muted">No lines yet.</p>}
          <ul className="divide-y divide-line text-sm">
            {lines.map((l) => (
              <li key={l.id} className="flex items-center gap-2 py-2">
                <input type="checkbox" aria-label={`Approved: ${l.name}`} checked={l.approved} disabled={!can("jobs.prices")} onChange={(e) => approve.mutate({ l: l.id, a: e.target.checked })} />
                <span className="flex-1">{l.name} <span className="text-xs text-muted">({l.kind}) × {l.qty}{(l.gstRate ?? 0) > 0 ? ` · GST ${l.gstRate}%` : ""}</span>{l.partId && can("stock.view") && <Link href={`/app/parts/${l.partId}`} className="ml-2 text-xs underline">Stock</Link>}</span>
                <Money paise={l.totalPaise} />
                {can("jobs.prices") && <button aria-label={`Remove ${l.name}`} onClick={() => { if (window.confirm(`Remove "${l.name}" from this job?`)) del.mutate(l.id); }} className="text-bad">×</button>}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between border-t border-line pt-2 font-bold"><span>Approved total</span><Money paise={total} /></div>
          {can("jobs.prices") && (
            <form className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-6" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
              {can("stock.view") && <StockPicker onPick={(p) => setLine({ kind: "part", name: p.name, qty: line.qty || "1", price: String(p.sellPaise / 100), gst: String(p.gstRate), partId: p.id })} />}
              <Select aria-label="Kind" value={line.kind} onChange={(e) => setLine({ ...line, kind: e.target.value as "labour" | "part", partId: e.target.value === "part" ? line.partId : "" })}><option value="labour">Labour</option><option value="part">Part</option></Select>
              <Input aria-label="Name" required placeholder="Item" value={line.name} onChange={(e) => setLine({ ...line, name: e.target.value })} className="md:col-span-2" />
              <Input aria-label="Quantity" type="number" step="any" min="0" value={line.qty} onChange={(e) => setLine({ ...line, qty: e.target.value })} />
              <Input aria-label="Price in rupees" required inputMode="decimal" placeholder="₹" value={line.price} onChange={(e) => setLine({ ...line, price: e.target.value })} />
              <Input aria-label="GST percent" type="number" min="0" max="100" step="any" placeholder="GST %" value={line.gst} onChange={(e) => setLine({ ...line, gst: e.target.value })} />
              <Button type="submit" disabled={add.isPending} className="col-span-2 md:col-span-6">Add line</Button>
            </form>
          )}
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="mb-2 font-bold">History</h2>
        <ul className="space-y-1 text-sm text-muted">{(j.events ?? []).map((e) => <li key={e.id}>{new Date(e.createdAt).toLocaleString("en-IN")} · {e.type.replace(/_/g, " ")}</li>)}</ul>
      </Card>
    </>
  );
}
