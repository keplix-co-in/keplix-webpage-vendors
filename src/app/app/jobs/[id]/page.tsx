"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type JobStatus } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, NoAccess, Page, Plate, Section, TABLE_HEAD, TABLE_ROW, TableShell, carName, jobNo } from "@/components/work";
import { NEXT } from "@/lib/jobs";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { StockPicker } from "@/components/StockPicker";

const STEPS = [["Received", ["received", "inspecting"]], ["Estimate sent", ["estimate_sent"]], ["Approved", ["approved"]], ["In work", ["in_progress", "qc"]], ["Ready", ["ready"]], ["Delivered", ["delivered"]]] as const;
const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
const SEC_GAP = "gap-3.5";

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
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need="See all jobs" /></Page>;

  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  const showMoney = j.lines?.some((l) => l.totalPaise !== undefined) || j.estimatePaise !== undefined;
  const lines = j.lines ?? [];
  const canBill = can("bills.create") && ["qc", "ready", "delivered"].includes(j.status);
  const assignee = j.assignedTo?.name ?? (j.assignedToId ? "Assigned" : null);
  const cur = Math.max(0, STEPS.findIndex(([, s]) => (s as readonly string[]).includes(j.status)));
  const approved = lines.filter((l) => l.approved);
  const sum = (k: "labour" | "part") => approved.filter((l) => l.kind === k).reduce((s, l) => s + (l.totalPaise ?? 0), 0);
  const grid = "grid-cols-[minmax(0,2.4fr)_minmax(0,.9fr)_50px_minmax(0,1.1fr)_minmax(0,1.1fr)]";
  const nexts = can("jobs.edit") ? NEXT[j.status] ?? [] : [];
  const wa = /x/i.test(j.customer?.phone ?? "") ? "" : (j.customer?.phone ?? "").replace(/\D/g, "");

  return (
    <Page>
      <div className="flex flex-col gap-4">
        <Link href="/app/jobs" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Jobs board</Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-3.5">
              <Plate plate={j.vehicle?.plate} />
              <h1 className="m-0 font-heading text-[28px] font-bold tracking-[-0.025em]">{carName(j.vehicle)}</h1>
              <Chip status={j.status} />
            </div>
            <p className="m-0 text-[15px] text-ink-2">
              {[j.vehicle?.fuel, j.odometerKm ? `${j.odometerKm.toLocaleString("en-IN")} km` : null].filter(Boolean).join(" · ")}{j.vehicle?.fuel || j.odometerKm ? " · " : ""}Job <span className="font-mono font-semibold">{jobNo(j.number)}</span>
              {j.createdAt ? ` · came in ${hhmm(j.createdAt)}` : ""}{j.promisedAt ? ` · promised by ${new Date(j.promisedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}` : ""}
            </p>
            <p className="m-0 text-[15px]">{j.complaint}</p>
          </div>
          {!can("jobs.edit") && <Chip tone="received">View only</Chip>}
        </div>
        <ol aria-label="Job progress" className="m-0 grid list-none grid-cols-6 gap-1.5 p-0">
          {STEPS.map(([label], i) => (
            <li key={label} className="flex flex-col gap-1.5" aria-current={i === cur ? "step" : undefined}>
              <span className="h-1.5 rounded-full" style={{ background: i < cur ? "#17140f" : i === cur ? "#c2410c" : "#e6e1d7" }} />
              <span className={`text-[13px] ${i <= cur ? "text-ink" : "text-muted"} ${i === cur ? "font-bold" : "font-medium"}`}>{label}</span>
            </li>
          ))}
        </ol>
      </div>
      <ErrorNote error={status.error ?? assign.error ?? bill.error ?? del.error ?? add.error ?? approve.error} />

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          {showMoney && !isMech && (
            <section className={`flex flex-col ${SEC_GAP} rounded-2xl border border-line bg-white p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Estimate</h2></div>
              <TableShell label="Estimate lines" minW={560}>
                <div role="row" className={`${TABLE_HEAD} ${grid}`}><span role="columnheader">Item</span><span role="columnheader">Type</span><span role="columnheader">Qty</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Customer</span></div>
                {lines.map((l) => (
                  <div role="row" key={l.id} className={`${TABLE_ROW} ${grid} text-[15px]`}>
                    <span role="cell" className="min-w-0 font-semibold">{l.name}{l.partId && can("stock.view") && <Link href={`/app/parts/${l.partId}`} className="ml-2 text-xs font-medium underline">Stock</Link>}</span>
                    <span role="cell" className="text-sm capitalize">{l.kind}</span>
                    <span role="cell" className="tabular-nums">{l.qty}</span>
                    <span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(l.totalPaise)}</span>
                    <span role="cell" className="flex items-center gap-2">
                      <Chip tone={l.approved ? "work" : "estimate"}>{l.approved ? "Approved" : "Waiting"}</Chip>
                      {can("jobs.prices") && <input type="checkbox" className="size-5" aria-label={`Approved: ${l.name}`} checked={l.approved} onChange={(e) => approve.mutate({ l: l.id, a: e.target.checked })} />}
                      {can("jobs.prices") && <button type="button" aria-label={`Remove ${l.name}`} className="min-h-8 min-w-8 text-bad" onClick={() => { if (window.confirm(`Remove "${l.name}" from this job?`)) del.mutate(l.id); }}>×</button>}
                    </span>
                  </div>
                ))}
                {lines.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No lines yet.</div>}
              </TableShell>
              <span className="text-[13px] text-muted">Only approved lines are billed.</span>
              {can("jobs.prices") && (
                <form className="grid grid-cols-2 gap-2 md:grid-cols-6" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
                  {can("stock.view") && <StockPicker onPick={(p) => setLine({ kind: "part", name: p.name, qty: line.qty || "1", price: String(p.sellPaise / 100), gst: String(p.gstRate), partId: p.id })} />}
                  <select aria-label="Kind" className={FIELD_INPUT} value={line.kind} onChange={(e) => setLine({ ...line, kind: e.target.value as "labour" | "part", partId: e.target.value === "part" ? line.partId : "" })}><option value="labour">Labour</option><option value="part">Part</option></select>
                  <input aria-label="Name" required placeholder="Item" value={line.name} onChange={(e) => setLine({ ...line, name: e.target.value })} className={`${FIELD_INPUT} md:col-span-2`} />
                  <input aria-label="Quantity" type="number" step="any" min="0" value={line.qty} onChange={(e) => setLine({ ...line, qty: e.target.value })} className={FIELD_INPUT} />
                  <input aria-label="Price in rupees" required inputMode="decimal" placeholder="₹" value={line.price} onChange={(e) => setLine({ ...line, price: e.target.value })} className={FIELD_INPUT} />
                  <input aria-label="GST percent" type="number" min="0" max="100" step="any" placeholder="GST %" value={line.gst} onChange={(e) => setLine({ ...line, gst: e.target.value })} className={FIELD_INPUT} />
                  <Btn type="submit" disabled={add.isPending} className="col-span-2 md:col-span-6">Add line</Btn>
                </form>
              )}
            </section>
          )}
          {isMech && (
            <Section id="work-h" title="Work to do" aside={<span className="font-normal text-ink-2">Approved lines are safe to start</span>}>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {lines.map((l) => (
                  <li key={l.id} className={`flex min-h-[52px] items-center gap-3 rounded-xl px-3.5 ${l.approved ? "border border-line" : "bg-[#fdf0c8]"}`}>
                    <span className={`text-base font-semibold ${l.approved ? "" : "text-[#7a4b05]"}`}>{l.name}{l.qty !== 1 ? ` × ${l.qty}` : ""}{l.approved ? "" : ": waiting for the customer to say yes. Do not start it."}</span>
                  </li>
                ))}
                {lines.length === 0 && <li className="text-sm text-ink-2">No work lines yet.</li>}
              </ul>
            </Section>
          )}
          <Section id="log-h" title="Work log">
            <ol className="m-0 flex list-none flex-col p-0">
              {(j.events ?? []).map((e) => (
                <li key={e.id} className="flex gap-4 border-t border-[#f0ece4] py-2.5 text-[15px]"><span className="w-[72px] flex-none pt-0.5 font-mono text-[13px] text-ink-2">{hhmm(e.createdAt)}</span><span>{logText(e)}</span></li>
              ))}
              {(j.events ?? []).length === 0 && <li className="text-sm text-ink-2">Nothing logged yet.</li>}
            </ol>
          </Section>
        </div>

        <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <Section id="cust-h" title="Customer" className="gap-2.5">
            <span className="text-lg font-[650]">{j.customer ? (can("customers.view") ? <Link href={`/app/customers/${j.customer.id}`} className="no-underline">{j.customer.name}</Link> : j.customer.name) : "—"}</span>
            {!isMech && <span className="flex items-center gap-2 text-[15px] tabular-nums"><Phone value={j.customer?.phone} /></span>}
            {isMech && <span className="text-[13px] text-muted">Customer number is kept with the counter.</span>}
            {can("jobs.assign") ? (
              <label className="flex flex-col gap-1.5 text-sm text-ink-2">Mechanic
                <select value="" onChange={(e) => e.target.value && assign.mutate(e.target.value)} className={FIELD_INPUT}>
                  <option value="">{assignee ?? "Unassigned"}</option>
                  {(staff.data ?? []).filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </label>
            ) : <span className="text-sm text-ink-2">Mechanic: {assignee ?? "Not given"}</span>}
          </Section>
          {showMoney && !isMech && (
            <section aria-labelledby="bill-h" className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-[18px] shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]">
              <h2 id="bill-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Bill so far</h2>
              <div className="flex justify-between gap-3 text-[15px]"><span>Labour</span><span className="tabular-nums">{formatPaise(sum("labour"))}</span></div>
              <div className="flex justify-between gap-3 text-[15px]"><span>Parts</span><span className="tabular-nums">{formatPaise(sum("part"))}</span></div>
              <div className="flex justify-between gap-3 border-t border-line pt-2.5 text-[15px] font-bold"><span>Approved total</span><span className="tabular-nums">{formatPaise(j.estimatePaise ?? sum("labour") + sum("part"))}</span></div>
              <span className="text-[13px] leading-[1.45] text-muted">Only approved lines are billed. Tax is added when the bill is made.</span>
            </section>
          )}
          <Section id="act-h" title="Actions" className="gap-2.5">
            {nexts.map((n) => <Btn key={n.to} kind="primary" disabled={status.isPending} onClick={() => status.mutate(n.to)}>{n.label}</Btn>)}
            {j.bill ? <ALink href={`/app/bills/${j.bill.id}`}>Open bill</ALink> : canBill && <Btn kind="secondary" disabled={bill.isPending} onClick={() => bill.mutate()}>Make bill</Btn>}
            {wa && !isMech && <a href={`https://wa.me/${wa.length === 10 ? "91" + wa : wa}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline">Message on WhatsApp</a>}
            {!can("bills.create") && <span className="text-[13px] text-muted">Create bill: not in your role.</span>}
          </Section>
        </aside>
      </div>
    </Page>
  );
}

/** Plain words for a job event, using its payload when there is one. */
const STATUS_WORDS: Record<string, string> = { received: "Received", inspecting: "Inspecting", estimate_sent: "Estimate sent", approved: "Approved", in_progress: "In work", qc: "Quality check", ready: "Ready", delivered: "Delivered", cancelled: "Cancelled" };
function logText(e: { type: string; payload?: unknown }): string {
  const p = (e.payload ?? {}) as Record<string, unknown>;
  switch (e.type) {
    case "created": return "Job created";
    case "status_changed": return `Status: ${STATUS_WORDS[String(p.from)] ?? p.from ?? "?"} → ${STATUS_WORDS[String(p.to)] ?? p.to ?? "?"}`;
    case "line_added": return p.name ? `Added “${String(p.name)}”` : "Line added";
    case "line_updated": return "Line changed";
    case "line_removed": return "Line removed";
    case "assigned": return "Mechanic changed";
    case "billed": return p.number ? `Bill #${String(p.number)} made` : "Bill made";
    default: return e.type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  }
}
