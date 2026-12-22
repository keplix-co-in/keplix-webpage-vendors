"use client";
import { useT } from "@/lib/i18n";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhCustomers } from "@/components/phone/PhCustomers";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { ALink, Chip, FIELD_INPUT, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const GRID = "grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,.9fr)_minmax(0,.9fr)_minmax(0,.9fr)]";
const mon = (d: string) => new Date(d).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const UP = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21V9M7 14l5-5 5 5M4 3h16" /></svg>;
const PLUS = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>;

function CustomersInner() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe();
  const [q, setQ] = useState(""); const [filter, setFilter] = useState<"" | "udhaar" | "recent" | "company">("");
  const allowed = useSeesCustomers(); const money = can("money.view"); // spend and udhaar are money: shown only with money.view
  const list = useQuery({ queryKey: ["customers", "list", q, filter], queryFn: () => apiE.customerList({ q: q || undefined, filter: filter || undefined }), enabled: allowed });
  if (!allowed) return <Page><NoAccess need={tr("View customers")} phone={tr("Customer details and phone numbers are for the counter and accounts. Roles are set by the owner in Staff and roles.")} role={me?.role.name} person={me?.user.name} /></Page>;
  const rows = list.data?.customers ?? []; const counts = list.data?.counts; const total = list.data?.total ?? 0;
  const edit = can("customers.edit");
  const chip = (k: typeof filter, label: string, n: number | undefined) => (
    <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${filter === k ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{label} <span className="tabular-nums">{n ?? 0}</span></button>
  );
  const empty = !list.isLoading && total === 0 && !q && !filter;
  return (
    <Page>
      <TitleBlock title={tr("Customers")} subtitle={tr("Everyone who has brought a vehicle to {a}.", { a: me?.garage.name ?? tr("your garage") })}>
        {edit && <>{can("appointments.manage") && <ALink href="/app/customers/groups">{tr("Customer groups")}</ALink>}{can("roles.manage") && <ALink href="/app/customers/import">{UP}{tr("Import customers")}</ALink>}<ALink kind="primary" href="/app/customers/new">{PLUS}{tr("Add customer")}</ALink></>}
        {!edit && <Chip tone="received">{tr("View only")}</Chip>}
      </TitleBlock>
      {edit && <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#fdf0c8] px-4 py-3 text-sm text-[#5c3a04]"><span className="font-[650]">{tr("Tip")}</span><span>{tr("New customers usually get added from New job. Use Add customer only when there is no job yet.")}</span><Link href="/app/jobs/new" className="font-[650] text-[#5c3a04]">{tr("Go to New job")}</Link></div>}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative max-w-[420px] min-w-[240px] flex-[1_1_280px]">
          <label htmlFor="cq" className="sr-only">{tr("Search customers")}</label>
          <input id="cq" type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Search name, phone or plate")} className={`${FIELD_INPUT} !rounded-[10px] !pl-10 !text-[15px]`} />
          <span aria-hidden className="pointer-events-none absolute left-3 top-[13px] flex text-ink-2"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg></span>
        </div>
        {chip("", tr("All"), counts?.all)}
        {money && counts?.udhaar !== undefined && chip("udhaar", tr("Has udhaar"), counts.udhaar)}
        {chip("recent", tr("Visited in last 90 days"), counts?.recent)}
        {chip("company", tr("Companies"), counts?.company)}
      </div>
      {(can("roles.manage") || can("appointments.manage")) && <p className="m-0 flex flex-wrap gap-x-3 text-sm text-ink-2">{can("roles.manage") && <Link href="/app/customers/duplicates" className="font-semibold">{tr("Duplicate customers")}</Link>}{can("appointments.manage") && <><Link href="/app/customers/groups" className="font-semibold">{tr("Customer groups")}</Link><Link href="/app/complaints" className="font-semibold">{tr("Complaints")}</Link><Link href="/app/reminders" className="font-semibold">{tr("Service reminders")}</Link><Link href="/app/reviews" className="font-semibold">{tr("Reviews")}</Link></>}</p>}
      {list.isLoading && <Loading />}
      <ErrorNote error={list.error} />
      {empty ? (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white px-6 py-14 text-center">
          <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-[#f2efe8] text-ink-2"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3" /></svg></span>
          <h2 className="m-0 font-heading text-[22px] font-bold">{tr("No customers yet")}</h2>
          <p className="m-0 max-w-[420px] text-[15px] leading-relaxed text-ink-2">{tr("Customers are added when you open a job card. You can also bring your old list in one go from a CSV file.")}</p>
          {edit && <div className="flex flex-wrap justify-center gap-2.5"><ALink kind="primary" href="/app/customers/new">{PLUS}{tr("Add customer")}</ALink>{can("roles.manage") && <ALink href="/app/customers/import">{UP}{tr("Import customers")}</ALink>}</div>}
        </section>
      ) : !list.isLoading && (
        <section className="overflow-hidden rounded-2xl border border-line bg-white">
          <div role="table" aria-label={tr("Customers")} className="overflow-x-auto"><div className="min-w-[900px]">
            <div role="row" className={`${TABLE_HEAD} !px-3.5 !py-2 ${GRID}`}><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("Phone")}</span><span role="columnheader">{tr("Vehicles")}</span><span role="columnheader">{tr("Last visit")}</span><span role="columnheader" className="text-right">{tr("Total spent")}</span><span role="columnheader" className="text-right">{tr("Udhaar")}</span></div>
            {rows.map((c) => {
              const ud = money ? c.udhaarPaise ?? 0 : 0;
              return (
                <Link key={c.id} role="row" href={`/app/customers/${c.id}`} className={`${TABLE_ROW} ${GRID} !px-3.5 text-[15px] text-ink no-underline hover:bg-paper`}>
                  <span role="cell" className="flex min-w-0 flex-col gap-0.5"><span className="font-semibold">{c.name}</span>{c.type === "company" && <span className="w-fit rounded-full bg-[#e6e4fb] px-2 py-0.5 text-xs font-[650] text-[#3b3491]">{tr("Company")}</span>}<span className="text-[13px] text-muted">{c.type === "company" ? `${c.companyName ?? tr("Company")} · ${c.vehicles?.length === 1 ? tr("1 vehicle") : tr("{n} vehicles", { n: c.vehicles?.length ?? 0 })}` : `${tr("Since {a}", { a: mon(c.since) })} · ${c.visitCount === 1 ? tr("1 visit") : tr("{n} visits", { n: c.visitCount })}`}</span></span>
                  <span role="cell" className="tabular-nums text-ink-2"><Phone value={c.phone} /></span>
                  <span role="cell" className="flex flex-wrap items-center gap-1.5">{c.vehicles?.[0] ? <Plate plate={c.vehicles[0].plate} size="sm" /> : "—"}{(c.vehicles?.length ?? 0) > 1 && <span className="text-[13px] text-muted">{tr("+{a} more", { a: c.vehicles!.length - 1 })}</span>}</span>
                  <span role="cell" className="text-ink-2">{c.lastVisitAt ? fmtDate(c.lastVisitAt) : "—"}</span>
                  <span role="cell" className="text-right tabular-nums">{money && c.totalSpentPaise !== undefined ? formatPaise(c.totalSpentPaise) : "•••"}</span>
                  <span role="cell" className={`text-right tabular-nums ${ud > 0 ? "font-[650] text-bad" : "text-muted"}`}>{!money || c.udhaarPaise === undefined ? "•••" : ud > 0 ? formatPaise(ud) : "—"}</span>
                </Link>
              );
            })}
            {rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">{tr("No customers found.")}</div>}
          </div></div>
          <div className="flex flex-wrap justify-between gap-2 border-t border-[#f0ece4] px-3.5 py-3 text-[13px] text-muted"><span>{tr("Showing {a} of {b}", { a: rows.length, b: total })}</span><span>{tr("Sorted by last visit")}{can("roles.manage") && <> · <Link href="/app/customers/duplicates" className="font-[650] text-ink">{tr("Find duplicate customers")}</Link></>}</span></div>
        </section>
      )}
      <div className="flex flex-wrap gap-4">
        <section className="flex min-w-[min(360px,100%)] flex-[1_1_360px] items-start gap-3.5 rounded-2xl border border-line bg-white p-[18px]"><span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px] bg-[#f2efe8]">{UP}</span><div className="flex flex-col gap-1"><span className="text-[15px] font-semibold">{tr("Moving from a notebook or Excel?")}</span><span className="text-sm leading-normal text-ink-2">{tr("Upload a sheet with Name, Phone, Plate and Car. We show a preview and flag duplicate phone numbers before anything is saved.")}</span></div></section>
        <section className="flex min-w-[min(360px,100%)] flex-[1_1_360px] items-start gap-3.5 rounded-2xl border border-line bg-white p-[18px]"><span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px] bg-[#f2efe8]"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg></span><div className="flex flex-col gap-1"><span className="text-[15px] font-semibold">{tr("Who sees phone numbers")}</span><span className="text-sm leading-normal text-ink-2">{tr("Owner, Manager and Accountant. Mechanics never see a customer’s number. This is kept on our server, not only hidden on screen.")}</span></div></section>
      </div>
    </Page>
  );
}
export default function Customers() { return <PhoneSplit phone={<PhCustomers />}><Suspense fallback={<Loading />}><CustomersInner /></Suspense></PhoneSplit>; }
