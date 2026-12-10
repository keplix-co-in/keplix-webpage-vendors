"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type JobsListRow } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Btn, Chip, FILTER_INPUT, FOOT_NOTE, FilterField, NoAccess, Page, Plate, Segmented, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, carName, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";

/** All jobs (JobsList board): every job card, any date, saved views, filters, bulk assign / export, paging. Data: GET /jobs-list. */
type View = "all" | "open" | "ready" | "unpaid" | "comebacks";
const PAY_LABEL = { paid: "Paid", unpaid: "Unpaid", part: "Part paid", udhaar: "Udhaar" } as const;
const PAY_TONE = { paid: "done", unpaid: "estimate", part: "estimate", udhaar: "bad" } as const;
const dateIn = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const STATUSES: [string, string][] = [["received", "Received"], ["estimate_sent", "Estimate sent"], ["approved", "Approved"], ["in_progress", "In work"], ["ready", "Ready"], ["delivered", "Delivered"]];

function pageList(page: number, last: number): (number | "…")[] {
  const set = new Set([1, 2, 3, last, page - 1, page, page + 1].filter((n) => n >= 1 && n <= last));
  const out: (number | "…")[] = [];
  [...set].sort((a, b) => a - b).forEach((n, i, a) => { if (i && n - a[i - 1]! > 1) out.push("…"); out.push(n); });
  return out;
}

export default function AllJobs() {
  const can = useCan();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const allowed = can(["jobs.view_all", "jobs.view_own"]);
  const isMech = !can("jobs.view_all");
  const canManage = can("jobs.view_all") && can("jobs.assign");
  const canMoney = can("jobs.prices");
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [mechanic, setMechanic] = useState("");
  const [range, setRange] = useState("30");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [payment, setPayment] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [assignTo, setAssignTo] = useState("");
  const params = { view, q: search.trim() || undefined, status: status || undefined, mechanic: mechanic || undefined, range, from: range === "custom" ? from || undefined : undefined, to: range === "custom" ? to || undefined : undefined, payment: payment || undefined, type: type || undefined, page: String(page) };
  const q = useQuery({ queryKey: ["jobs-list", params], queryFn: () => api.jobsList(params), enabled: allowed, placeholderData: (p) => p });
  const assign = useMutation({
    mutationFn: async () => { for (const id of sel) await api.assign(id, assignTo || null); },
    onSuccess: () => { setSel(new Set()); void qc.invalidateQueries({ queryKey: ["jobs-list"] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); },
  });
  const d = q.data;
  const rows = d?.jobs ?? [];

  if (!allowed) return <Page><NoAccess need="See all jobs" role={me?.role.name} person={me?.user.name} /></Page>;

  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); setSel(new Set()); };
  const lastPage = Math.max(1, Math.ceil((d?.total ?? 0) / (d?.pageSize ?? 25)));
  const tabs: { value: View; label: string; n: number | null | undefined }[] = [
    { value: "all", label: "All", n: d?.counts.all }, { value: "open", label: "Open", n: d?.counts.open }, { value: "ready", label: "Ready not delivered", n: d?.counts.ready },
    ...(canMoney ? [{ value: "unpaid" as View, label: "Unpaid", n: d?.counts.unpaid }] : []), { value: "comebacks", label: "Comebacks", n: d?.counts.comebacks },
  ];
  const cols = `${canManage ? "28px " : ""}minmax(0,.7fr) minmax(0,.7fr) minmax(0,1.35fr) minmax(0,1.5fr) minmax(0,1.7fr) minmax(0,.8fr) minmax(0,1fr)${canMoney ? " minmax(0,.8fr) minmax(0,.8fr)" : ""}`;
  const allOn = rows.length > 0 && rows.every((r) => sel.has(r.id));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const picked: JobsListRow[] = rows.filter((r) => sel.has(r.id));

  function exportCsv(list: JobsListRow[]) {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const head = ["Job", "Date in", "Vehicle", "Customer", "Work", "Mechanic", "Status", ...(canMoney ? ["Amount", "Paid"] : [])];
    const lines = list.map((r) => [jobNo(r.number), dateIn(r.createdAt), r.plate ?? "", r.customerName ?? "", r.complaint, r.assignedTo?.name ?? "Not given", r.status, ...(canMoney ? [r.amountPaise !== undefined ? String(r.amountPaise / 100) : "", r.payment ?? ""] : [])].map((x) => esc(String(x))).join(","));
    const url = URL.createObjectURL(new Blob([[head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv" }));
    const a = document.createElement("a"); a.href = url; a.download = "jobs.csv"; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <Page>
      <div className="flex flex-col gap-3.5">
        <Link href="/app/jobs" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Jobs board</Link>
        <TitleBlock title="All jobs" subtitle="Every job card ever opened, any date. Search by number plate, phone or job number.">
          {canManage && <Btn kind="secondary" onClick={() => exportCsv(rows)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v12M7 11l5 5 5-5M5 20h14" /></svg>Export</Btn>}
          {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>New job</ALink>}
        </TitleBlock>
      </div>

      <Segmented tab label="Saved views" value={view} onChange={reset(setView)} options={tabs.map((t) => ({ value: t.value, label: <>{t.label} {t.n !== undefined && t.n !== null && <span className="font-medium tabular-nums opacity-80">{t.n.toLocaleString("en-IN")}</span>}</> }))} />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))] items-end gap-3 rounded-2xl border border-line bg-white p-4">
        <FilterField id="q" label="Search">
          <span className="relative block"><span className="absolute left-3 top-3 text-muted"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg></span>
            <input id="q" type="search" value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Plate, phone or J-number" className={`${FILTER_INPUT} pl-10`} /></span>
        </FilterField>
        <FilterField id="f-status" label="Status"><select id="f-status" value={status} onChange={(e) => reset(setStatus)(e.target.value)} className={FILTER_INPUT}><option value="">Any status</option>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></FilterField>
        {!isMech && <FilterField id="f-mech" label="Mechanic"><select id="f-mech" value={mechanic} onChange={(e) => reset(setMechanic)(e.target.value)} className={FILTER_INPUT}><option value="">All mechanics</option>{(d?.mechanics ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}<option value="none">Not given</option></select></FilterField>}
        <FilterField id="f-date" label="Date in"><select id="f-date" value={range} onChange={(e) => reset(setRange)(e.target.value)} className={FILTER_INPUT}><option value="30">Last 30 days</option><option value="today">Today</option><option value="7">Last 7 days</option><option value="month">This month</option><option value="custom">Custom range</option></select></FilterField>
        {range === "custom" && <FilterField id="f-from" label="From and to"><span className="flex gap-2"><input id="f-from" type="date" value={from} onChange={(e) => reset(setFrom)(e.target.value)} className={FILTER_INPUT} aria-label="From date" /><input type="date" value={to} onChange={(e) => reset(setTo)(e.target.value)} className={FILTER_INPUT} aria-label="To date" /></span></FilterField>}
        {canMoney && <FilterField id="f-paid" label="Payment"><select id="f-paid" value={payment} onChange={(e) => reset(setPayment)(e.target.value)} className={FILTER_INPUT}><option value="">Paid or unpaid</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option><option value="part">Part paid</option><option value="udhaar">Udhaar</option></select></FilterField>}
        <FilterField id="f-type" label="Vehicle type"><select id="f-type" value={type} onChange={(e) => reset(setType)(e.target.value)} className={FILTER_INPUT}><option value="">Car and bike</option><option value="car">Car</option><option value="bike">Bike / scooter</option><option value="fleet">Taxi / fleet</option></select></FilterField>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-h-11 flex-wrap items-center gap-2.5">
          {canManage && sel.size > 0 && (
            <span className="inline-flex min-h-11 flex-wrap items-center gap-3 rounded-xl bg-ink px-3.5 text-sm font-semibold text-paper">
              <span className="tabular-nums">{sel.size} selected</span>
              <label htmlFor="bulk-assign" className="text-[#b3ab9e]">Assign to</label>
              <select id="bulk-assign" value={assignTo} onChange={(e) => setAssignTo(e.target.value)} className="rounded-lg border border-[#342e25] bg-[#221e17] px-2.5 py-1.5 text-paper"><option value="">Not given</option>{(d?.mechanics ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              <button type="button" disabled={assign.isPending} onClick={() => assign.mutate()} className="cursor-pointer rounded-lg bg-accent px-3 py-1.5 text-white disabled:opacity-50">{assign.isPending ? "Saving…" : "Assign"}</button>
              <button type="button" onClick={() => exportCsv(picked)} className="cursor-pointer border-0 border-b border-[#ede8df] bg-transparent p-0 text-paper">Export selected</button>
            </span>
          )}
          {isMech && <span className="text-sm text-ink-2">Showing only the jobs given to you</span>}
          <ErrorNote error={assign.error} />
        </div>
        <span className="text-sm tabular-nums text-ink-2" aria-live="polite">{d ? `${d.total} ${d.total === 1 ? "job" : "jobs"} in this view` : ""}</span>
      </div>

      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <TableShell label="All jobs" minW={canMoney ? 1180 : 900}>
        <div role="row" className={`${TABLE_HEAD} ${""}`} style={{ gridTemplateColumns: cols }}>
          {canManage && <span role="columnheader"><input type="checkbox" aria-label="Select all jobs on this page" checked={allOn} onChange={() => setSel(allOn ? new Set() : new Set(rows.map((r) => r.id)))} className="m-0 size-[18px]" /></span>}
          <span role="columnheader">Job</span><span role="columnheader">Date in</span><span role="columnheader">Vehicle</span><span role="columnheader">Customer</span><span role="columnheader">Work</span><span role="columnheader">Mechanic</span><span role="columnheader">Status</span>
          {canMoney && <><span role="columnheader" className="text-right">Amount</span><span role="columnheader">Paid</span></>}
        </div>
        {rows.map((r) => {
          const on = sel.has(r.id);
          return (
            <div role="row" key={r.id} className={`${TABLE_ROW} text-sm`} style={{ gridTemplateColumns: cols, background: on ? "#fff8ee" : "#ffffff" }}>
              {canManage && <span role="cell"><input type="checkbox" aria-label={`Select ${jobNo(r.number)}`} checked={on} onChange={() => toggle(r.id)} className="m-0 size-[18px]" /></span>}
              <span role="cell"><Link href={`/app/jobs/${r.id}`} className="font-mono text-[13px] font-semibold no-underline">{jobNo(r.number)}</Link></span>
              <span role="cell" className="tabular-nums text-ink-2">{dateIn(r.createdAt)}</span>
              <span role="cell"><Plate plate={r.plate} size="sm" /></span>
              <span role="cell" className="flex min-w-0 flex-col"><span className="font-semibold">{r.customerName ?? "—"}</span><span className="text-[13px] text-muted">{carName(r)}</span></span>
              <span role="cell" className="min-w-0 text-ink-2">{r.complaint}{r.comeback && <> <Chip tone="bad">Comeback</Chip></>}</span>
              <span role="cell">{r.assignedTo?.name ?? "Not given"}</span>
              <span role="cell"><Chip status={r.status} /></span>
              {canMoney && <><span role="cell" className="text-right font-[650] tabular-nums">{r.amountPaise ? formatPaise(r.amountPaise) : "—"}</span><span role="cell">{r.payment && <Chip tone={PAY_TONE[r.payment]}>{PAY_LABEL[r.payment]}</Chip>}</span></>}
            </div>
          );
        })}
        {rows.length === 0 && !q.isLoading && <div className="px-4 py-8 text-center text-[15px] text-ink-2">No jobs in this view.</div>}
      </TableShell>

      {d && d.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm tabular-nums text-ink-2">{(page - 1) * d.pageSize + 1}–{Math.min(page * d.pageSize, d.total)} of {d.total.toLocaleString("en-IN")} jobs</span>
          <nav aria-label="Pages" className="flex items-center gap-1.5">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl border border-line bg-white disabled:bg-[#f2efe8] disabled:text-[#8a8478]"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg></button>
            {pageList(page, lastPage).map((n, i) => n === "…" ? <span key={`e${i}`} className="px-1 text-muted">…</span> : (
              <button key={n} type="button" aria-current={n === page ? "page" : undefined} onClick={() => setPage(n)} className={`grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl font-semibold tabular-nums ${n === page ? "bg-ink text-paper" : "border border-line-strong bg-white"}`}>{n}</button>
            ))}
            <button type="button" aria-label="Next page" disabled={page >= lastPage} onClick={() => setPage(page + 1)} className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl border border-line-strong bg-white disabled:bg-[#f2efe8] disabled:text-[#8a8478]"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
          </nav>
        </div>
      )}
      <p className={FOOT_NOTE}>{isMech ? "You see only your own jobs. Prices, payments and customer numbers stay with the counter." : "Tick jobs to assign a mechanic or export them. Ready cars not yet delivered stay in the Ready view until the job is closed."}</p>
    </Page>
  );
}
