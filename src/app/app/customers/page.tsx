"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhCustomers } from "@/components/phone/PhCustomers";
import { api } from "@/lib/api";
import { apiE, type ImportResult } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_GRID, FIELD_INPUT, FormSection, LField, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const GRID = "grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,.9fr)_minmax(0,.9fr)_minmax(0,.9fr)]";
const mon = (d: string) => new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const UP = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21V9M7 14l5-5 5 5M4 3h16" /></svg>;
const PLUS = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>;

/** Tiny CSV reader (quotes, commas). Header row: Name, Phone, Plate, Car (any order, any case). */
function parseCsv(text: string) {
  const rows: string[][] = []; let cur: string[] = []; let f = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === ",") { cur.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; cur.push(f); f = ""; if (cur.some((x) => x.trim())) rows.push(cur); cur = []; }
    else f += c;
  }
  cur.push(f); if (cur.some((x) => x.trim())) rows.push(cur);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const at = (k: string[]) => head.findIndex((h) => k.some((x) => h.includes(x)));
  const [n, p, pl, car] = [at(["name"]), at(["phone", "mobile"]), at(["plate", "number", "reg"]), at(["car", "vehicle", "model"])];
  return rows.map((r) => ({ name: r[n] ?? "", phone: r[p] ?? "", plate: pl >= 0 ? r[pl] : undefined, car: car >= 0 ? r[car] : undefined }));
}

function Importer({ onDone }: { onDone: () => void }) {
  const [rows, setRows] = useState<ReturnType<typeof parseCsv>>([]); const [res, setRes] = useState<ImportResult | null>(null);
  const run = useMutation({ mutationFn: (a: { rows: ReturnType<typeof parseCsv>; dry: boolean }) => apiE.importCustomers(a.rows, a.dry), onSuccess: (r) => { setRes(r); if (!r.dryRun) onDone(); } });
  return (
    <FormSection title="Import from Excel" hint="Save your sheet as CSV with the columns Name, Phone, Plate and Car. We show a preview and flag duplicate phone numbers before anything is saved.">
      <input type="file" accept=".csv,text/csv" aria-label="Choose the CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const parsed = parseCsv(await f.text()); setRows(parsed); setRes(null); run.mutate({ rows: parsed, dry: true }); } }} className="text-sm" />
      <ErrorNote error={run.error} />
      {res && (
        <div className="flex flex-col gap-2.5">
          <p className="m-0 text-[15px]"><strong>{res.summary.ok}</strong> ready, <strong>{res.summary.duplicate}</strong> duplicate, <strong>{res.summary.invalid}</strong> need fixing, out of {res.summary.total}.{!res.dryRun && ` Added ${res.created} customers.`}</p>
          <ul className="m-0 max-h-56 list-none overflow-auto p-0 text-sm">{res.preview.filter((p) => p.status !== "ok").slice(0, 50).map((p) => <li key={p.row} className="border-t border-[#f0ece4] py-1.5">Row {p.row}: {p.name || "No name"} · {p.reason}</li>)}</ul>
          {res.dryRun && res.summary.ok > 0 && <div><Btn disabled={run.isPending} onClick={() => run.mutate({ rows, dry: false })}>Add {res.summary.ok} customers</Btn></div>}
        </div>
      )}
    </FormSection>
  );
}

function CustomersInner() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const sp = useSearchParams();
  const [q, setQ] = useState(""); const [adding, setAdding] = useState(sp.get("new") === "1"); const [imp, setImp] = useState(false); const [filter, setFilter] = useState<"" | "udhaar" | "recent" | "fleet">("");
  const [nc, setNc] = useState({ name: "", phone: "" });
  const allowed = can("customers.view");
  const list = useQuery({ queryKey: ["customers", "list", q, filter], queryFn: () => apiE.customerList({ q: q || undefined, filter: filter || undefined }), enabled: allowed });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["customers"] }); };
  const add = useMutation({ mutationFn: () => api.addCustomer(nc), onSuccess: () => { setAdding(false); setNc({ name: "", phone: "" }); refresh(); } });
  if (!allowed) return <Page><NoAccess need="View customers" phone="Customer details and phone numbers are for the counter and accounts. Roles are set by the owner in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  const rows = list.data?.customers ?? []; const counts = list.data?.counts; const total = list.data?.total ?? 0;
  const edit = can("customers.edit");
  const chip = (k: typeof filter, label: string, n: number | undefined) => (
    <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${filter === k ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{label} <span className="tabular-nums">{n ?? 0}</span></button>
  );
  const empty = !list.isLoading && total === 0 && !q && !filter;
  return (
    <Page>
      <TitleBlock title="Customers" subtitle={`Everyone who has brought a vehicle to ${me?.garage.name ?? "your garage"}.`}>
        {edit && <><ALink href="/app/customers/import">{UP}Import from Excel</ALink><ALink kind="primary" href="/app/customers/new">{PLUS}Add customer</ALink></>}
        {can("appointments.manage") && <ALink href="/app/complaints">Complaints</ALink>}
        {!edit && <Chip tone="received">View only</Chip>}
      </TitleBlock>
      {imp && edit && <Importer onDone={refresh} />}
      {adding && edit && (
        <FormSection title="New customer">
          <form className="flex flex-col gap-3.5" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <div className={FIELD_GRID}>
              <LField id="nc-n" label="Name"><input id="nc-n" required value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} className={FIELD_INPUT} /></LField>
              <LField id="nc-p" label="Phone"><input id="nc-p" required type="tel" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} className={FIELD_INPUT} /></LField>
            </div>
            <ErrorNote error={add.error} />
            <div><Btn type="submit" disabled={add.isPending}>Save</Btn></div>
          </form>
        </FormSection>
      )}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative max-w-[420px] min-w-[240px] flex-[1_1_280px]">
          <label htmlFor="cq" className="sr-only">Search customers</label>
          <input id="cq" type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or plate" className={`${FIELD_INPUT} !rounded-[10px] !pl-10 !text-[15px]`} />
          <span aria-hidden className="pointer-events-none absolute left-3 top-[13px] flex text-ink-2"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg></span>
        </div>
        {chip("", "All", counts?.all)}
        {counts?.udhaar !== undefined && chip("udhaar", "Has udhaar", counts.udhaar)}
        {chip("recent", "Visited in last 90 days", counts?.recent)}
        {chip("fleet", "Fleet", counts?.fleet)}
      </div>
      {edit && <p className="m-0 text-sm text-ink-2"><Link href="/app/customers/duplicates" className="font-semibold">Duplicate customers</Link> · <Link href="/app/customers/groups" className="font-semibold">Customer groups</Link></p>}
      {list.isLoading && <Loading />}
      <ErrorNote error={list.error} />
      {empty ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-6 py-14 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-[#f2efe8] text-ink-2"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3" /></svg></span>
          <h2 className="m-0 font-heading text-[22px] font-bold">No customers yet</h2>
          <p className="m-0 max-w-[420px] text-[15px] leading-relaxed text-ink-2">Customers are added when you open a job card. You can also bring your old list from Excel in one go.</p>
          {edit && <div className="flex flex-wrap justify-center gap-2.5"><ALink kind="primary" href="/app/customers/new">{PLUS}Add customer</ALink><ALink href="/app/customers/import">{UP}Import from Excel</ALink></div>}
        </section>
      ) : !list.isLoading && (
        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div role="table" aria-label="Customers" className="overflow-x-auto"><div className="min-w-[900px]">
            <div role="row" className={`${TABLE_HEAD} !px-3.5 !py-2 ${GRID}`}><span role="columnheader">Customer</span><span role="columnheader">Phone</span><span role="columnheader">Vehicles</span><span role="columnheader">Last visit</span><span role="columnheader" className="text-right">Total spent</span><span role="columnheader" className="text-right">Udhaar</span></div>
            {rows.map((c) => {
              const ud = c.udhaarPaise ?? 0;
              return (
                <Link key={c.id} role="row" href={`/app/customers/${c.id}`} className={`${TABLE_ROW} ${GRID} !px-3.5 text-[15px] text-ink no-underline hover:bg-paper`}>
                  <span role="cell" className="flex min-w-0 flex-col gap-0.5"><span className="font-semibold">{c.name}</span><span className="text-[13px] text-muted">{c.fleet ? `Fleet of ${c.vehicles?.length} vehicles` : `Since ${mon(c.since)} · ${c.visitCount} ${c.visitCount === 1 ? "visit" : "visits"}`}</span></span>
                  <span role="cell" className="tabular-nums text-ink-2"><Phone value={c.phone} /></span>
                  <span role="cell" className="flex flex-wrap items-center gap-1.5">{c.vehicles?.[0] ? <Plate plate={c.vehicles[0].plate} size="sm" /> : "—"}{(c.vehicles?.length ?? 0) > 1 && <span className="text-[13px] text-muted">+{c.vehicles!.length - 1} more</span>}</span>
                  <span role="cell" className="text-ink-2">{c.lastVisitAt ? fmtDate(c.lastVisitAt) : "—"}</span>
                  <span role="cell" className="text-right tabular-nums">{c.totalSpentPaise !== undefined ? formatPaise(c.totalSpentPaise) : "•••"}</span>
                  <span role="cell" className={`text-right tabular-nums ${ud > 0 ? "font-[650] text-bad" : "text-muted"}`}>{c.udhaarPaise === undefined ? "•••" : ud > 0 ? formatPaise(ud) : "—"}</span>
                </Link>
              );
            })}
            {rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">No customers found.</div>}
          </div></div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-[#f0ece4] px-3.5 py-3 text-[13px] text-muted"><span>Showing {rows.length} of {total}</span><span>Sorted by last visit</span></div>
        </section>
      )}
      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-[min(360px,100%)] flex-[1_1_360px] items-start gap-3.5 rounded-2xl border border-line bg-white p-[18px]"><span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px] bg-[#f2efe8]">{UP}</span><div className="flex flex-col gap-1"><span className="text-[15px] font-semibold">Moving from a notebook or Excel?</span><span className="text-sm leading-normal text-ink-2">Upload a sheet with Name, Phone, Plate and Car. We show a preview and flag duplicate phone numbers before anything is saved.</span></div></section>
        <section className="flex min-w-[min(360px,100%)] flex-[1_1_360px] items-start gap-3.5 rounded-2xl border border-line bg-white p-[18px]"><span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px] bg-[#f2efe8]"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg></span><div className="flex flex-col gap-1"><span className="text-[15px] font-semibold">Who sees phone numbers</span><span className="text-sm leading-normal text-ink-2">Owner, Manager and Accountant. Mechanics never see a customer’s number. This is kept on our server, not only hidden on screen.</span></div></section>
      </div>
    </Page>
  );
}
export default function Customers() { return <PhoneSplit phone={<PhCustomers />}><Suspense fallback={<Loading />}><CustomersInner /></Suspense></PhoneSplit>; }
