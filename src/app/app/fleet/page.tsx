"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { Card, FLEET_TONE, Pill } from "@/components/work/crm";

const GRID = "grid-cols-[170px_minmax(0,1fr)_minmax(0,1.3fr)_130px]";
const dateOf = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Fleet accounts: companies with many cars. One account, one monthly bill. */
export default function FleetPage() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("money.view") || can("jobs.prices");
  const list = useQuery({ queryKey: ["crm", "fleet"], queryFn: apiC.fleet, enabled: allowed });
  const [pick, setPick] = useState<string | null>(null);
  const id = pick ?? list.data?.accounts[0]?.id;
  const one = useQuery({ queryKey: ["crm", "fleet", id], queryFn: () => apiC.fleetOne(id!), enabled: allowed && !!id });
  if (!allowed) return <Page><NoAccess need="View fleet accounts" role={me?.role.name} person={me?.user.name} /></Page>;
  if (list.isLoading) return <Page><Loading /></Page>;
  const accounts = list.data?.accounts ?? [];
  const a = one.data;
  return (
    <Page>
      <TitleBlock title="Fleet accounts" subtitle="Companies with many cars. One account, one monthly bill, pay within the agreed days." />
      <ErrorNote error={list.error ?? one.error} />
      {accounts.length === 0 && !list.isLoading && <Card><h2 className="m-0 font-heading text-xl font-bold">No fleet accounts yet</h2><p className="m-0 text-sm text-ink-2">A customer with 3 or more vehicles becomes a fleet account on its own.</p></Card>}
      {accounts.length > 1 && <div className="flex flex-wrap gap-2">{accounts.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setPick(x.id)} className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${x.id === id ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>{x.name}</button>)}</div>}
      {a && (
        <>
          <section className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-col gap-1"><Link href={`/app/fleet/${a.id}`} className="font-heading text-2xl font-bold text-ink no-underline">{a.name}</Link><span className="text-sm text-ink-2">{a.phone} · {a.vehicles.length} vehicles</span></div>
            <div className="flex flex-wrap gap-7">
              {[["Credit terms", `${a.termsDays} days`], ...(a.owedPaise !== undefined ? [["Outstanding", formatPaise(a.owedPaise)], ["Oldest bill", `${a.oldestDays} days`], ["Credit limit", a.limitPaise ? formatPaise(a.limitPaise) : "Not set"]] : [])].map(([k, v]) => <div key={k} className="flex flex-col gap-0.5"><span className="text-[13px] text-muted">{k}</span><span className={`text-lg font-bold tabular-nums ${k === "Outstanding" && a.owedPaise > 0 ? "text-bad" : ""}`}>{v}</span></div>)}
            </div>
          </section>
          <div className="flex flex-wrap items-start gap-5">
            <Card title="Vehicles" aside={<span className="text-[13px] text-muted">Service every {a.intervalKm.toLocaleString("en-IN")} km</span>} className="flex-[999_1_600px]">
              <div role="table" aria-label="Fleet vehicles" className="overflow-x-auto"><div className="min-w-[620px]">
                <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Plate</span><span role="columnheader">Driver</span><span role="columnheader">Next service</span><span role="columnheader">Status</span></div>
                {(a.vehicles as any[]).map((v) => (  
                  <div role="row" key={v.id} className={`${TABLE_ROW} ${GRID}`}>
                    <span role="cell"><Link href={`/app/vehicles/${v.id}`} className="no-underline"><Plate plate={v.plate} size="sm" /></Link></span><span role="cell">{v.driver || "-"}</span>
                    <span role="cell" className="flex flex-col"><span className="font-semibold">{v.next}</span><span className="text-[13px] text-muted">{v.last}</span></span>
                    <span role="cell"><Pill tone={FLEET_TONE[v.status] ?? "grey"}>{v.status}</Pill></span>
                  </div>
                ))}
              </div></div>
            </Card>
            {a.bills && (
              <Card title="Monthly consolidated bill" className="flex-[1_1_340px]">
                <span className="text-[13px] text-muted">Open bills, joined into one statement.</span>
                {(a.bills as any[]).map((b) => <div key={b.id} className="flex justify-between gap-3 border-t border-[#f0ece4] pt-2.5 text-sm"><span className="flex flex-col gap-0.5"><Link href={`/app/bills/${b.id}`} className="font-mono text-[13px] font-semibold">Bill {b.number}</Link><span className="text-ink-2">{b.what}</span><span className="text-xs text-muted">{dateOf(b.issuedAt)} · due {dateOf(b.dueAt)}</span></span><span className="font-[650] tabular-nums">{formatPaise(b.pendingPaise)}</span></div>)}
                {a.bills.length === 0 && <span className="text-sm text-ink-2">Nothing outstanding.</span>}
                <div className="flex justify-between border-t-2 border-ink pt-3 text-base font-bold"><span>Outstanding</span><span className="tabular-nums text-bad">{formatPaise(a.owedPaise)}</span></div>
                <Link href={`/app/fleet/${a.id}/statement`} className="text-sm font-semibold">Open statement</Link>
              </Card>
            )}
          </div>
        </>
      )}
      <p className="m-0 text-[13px] text-muted">Owner, Manager and Accountant see fleet accounts. Statements are tax invoices with GST.</p>
    </Page>
  );
}
