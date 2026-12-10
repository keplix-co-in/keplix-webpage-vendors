"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { Btn, Chip, FIELD_GRID, FIELD_INPUT, FOOT_NOTE, FormSection, LField, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const GRID = "grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,.9fr)]";

export default function Customers() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const [q, setQ] = useState(""); const [adding, setAdding] = useState(false); const [only, setOnly] = useState(false);
  const [nc, setNc] = useState({ name: "", phone: "" });
  const allowed = can("customers.view");
  const list = useQuery({ queryKey: ["customers", q], queryFn: () => api.customers(q || undefined), enabled: allowed });
  const add = useMutation({ mutationFn: () => api.addCustomer(nc), onSuccess: () => { setAdding(false); setNc({ name: "", phone: "" }); void qc.invalidateQueries({ queryKey: ["customers"] }); } });
  if (!allowed) return <Page><NoAccess need="View customers" role={me?.role.name} person={me?.user.name} /></Page>;
  const all = list.data ?? [];
  const hasUd = all.some((c) => c.udhaarPaise !== undefined);
  const rows = only ? all.filter((c) => (c.udhaarPaise ?? 0) > 0) : all;
  const showUd = hasUd && can("money.view");
  const grid = showUd ? GRID.replace(")_minmax(0,.9fr)", ")_minmax(0,.9fr)_minmax(0,.8fr)") : GRID;
  return (
    <Page>
      <TitleBlock title="Customers" subtitle={`Everyone who has brought a vehicle to ${me?.garage.name ?? "your garage"}.`}>
        {can("customers.edit") ? <Btn onClick={() => setAdding(!adding)} aria-expanded={adding}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>Add customer</Btn> : <Chip tone="received">View only</Chip>}
      </TitleBlock>
      {adding && (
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
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-[240px] max-w-md flex-1 flex-col gap-1.5">
          <label htmlFor="cq" className="sr-only">Search customers</label>
          <input id="cq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or plate" className={FIELD_INPUT} />
        </div>
        <button type="button" aria-pressed={!only} onClick={() => setOnly(false)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${!only ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>All <span className="tabular-nums opacity-80">{all.length}</span></button>
        {hasUd && <button type="button" aria-pressed={only} onClick={() => setOnly(true)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${only ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>Has udhaar <span className="tabular-nums opacity-80">{all.filter((c) => (c.udhaarPaise ?? 0) > 0).length}</span></button>}
      </div>
      {list.isLoading && <Loading />}
      <ErrorNote error={list.error} />
      {!list.isLoading && rows.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-12 text-center"><h2 className="m-0 font-heading text-xl font-bold">{all.length === 0 && !q ? "No customers yet" : "No customers found"}</h2><p className="m-0 max-w-md text-[15px] text-ink-2">Customers are added when you open a job card.</p></section>
      ) : (
        <section className="flex flex-col gap-2">
          <TableShell label="Customers" minW={showUd ? 860 : 720}>
            <div role="row" className={`${TABLE_HEAD} ${grid}`}><span role="columnheader">Customer</span><span role="columnheader">Phone</span><span role="columnheader">Vehicles</span><span role="columnheader">Last visit</span>{showUd && <span role="columnheader" className="text-right">Udhaar</span>}</div>
            {rows.map((c) => {
              const last = c.jobs?.[0]?.createdAt;
              return (
                <Link key={c.id} role="row" href={`/app/customers/${c.id}`} className={`${TABLE_ROW} ${grid} text-[15px] text-ink no-underline hover:bg-paper`}>
                  <span role="cell" className="min-w-0 font-semibold">{c.name}</span>
                  <span role="cell" className="text-sm"><Phone value={c.phone} /></span>
                  <span role="cell" className="flex flex-wrap items-center gap-2">{c.vehicles?.[0] ? <Plate plate={c.vehicles[0].plate} size="sm" /> : "—"}{(c.vehicles?.length ?? 0) > 1 && <span className="text-[13px] text-muted">+{c.vehicles!.length - 1} more</span>}</span>
                  <span role="cell" className="text-sm text-ink-2">{last ? fmtDate(last) : "—"}</span>
                  {showUd && <span role="cell" className={`text-right tabular-nums ${(c.udhaarPaise ?? 0) > 0 ? "font-[650] text-bad" : "text-muted"}`}>{(c.udhaarPaise ?? 0) > 0 ? formatPaise(c.udhaarPaise) : "—"}</span>}
                </Link>
              );
            })}
          </TableShell>
          <span className="text-[13px] text-muted">Showing {rows.length} of {all.length}</span>
        </section>
      )}
      <section className="flex items-start gap-3.5 rounded-2xl border border-line bg-white p-[18px]"><div className="flex flex-col gap-1"><span className="text-[15px] font-semibold">Who sees phone numbers</span><span className="text-sm text-ink-2">Owner, Manager and Accountant. Mechanics never see a customer’s number. This is kept on our server, not only hidden on screen.</span></div></section>
      <p className={FOOT_NOTE}>Open a customer to see their vehicles, visits and bills.</p>
    </Page>
  );
}
