"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { showPhone } from "@/lib/phone";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhSearchScreen } from "@/components/phone/PhSearchScreen";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { useSeesCustomers } from "@/hooks/useSeesCustomers";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, Page, Plate, TitleBlock, carName } from "@/components/work";
import { formatPaise } from "@/lib/money";

/** Search page (Search board): the header box searches; results grouped into Vehicles, Customers, Jobs and Bills. Data: GET /search, already scoped to the role. */
const ROW = "flex min-h-14 items-center gap-3 border-t border-[#f0ece4] px-3.5 py-2 text-ink no-underline hover:bg-paper";
const chev = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="flex-none text-muted"><path d="M9 6l6 6-6 6" /></svg>;
const STATUS_CHIP: Record<string, string> = { issued: tk("Owed"), paid: tk("Paid"), cancelled: tk("Cancelled") };

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  const tr = useT();
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white pb-1 pt-3.5" aria-label={title}>
      <div className="flex items-center justify-between px-3.5 pb-2.5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2><span className="text-[13px] text-muted">{tr("{a} found", { a: count })}</span></div>
      {children}
    </section>
  );
}

function SearchInner() {
  const tr = useT();
  const params = useSearchParams();
  const can = useCan(); const sees = useSeesCustomers();
  const term = (params.get("q") ?? "").trim();
  const root = useRef<HTMLDivElement>(null);
  const r = useQuery({ queryKey: ["search", term], queryFn: () => api.search(term), enabled: term.length >= 2 });
  const d = r.data;
  const mech = !can("jobs.view_all") && can("jobs.view_own");
  const total = d ? d.vehicles.length + d.jobs.length + d.customers.length + d.bills.length : 0;
  const money = can("money.view");

  function keys(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const els = [...(root.current?.querySelectorAll<HTMLAnchorElement>("a[data-result]") ?? [])];
    const i = els.findIndex((x) => x === document.activeElement);
    const next = e.key === "ArrowDown" ? els[i + 1] ?? els[0] : els[i - 1] ?? els[els.length - 1];
    if (next) { e.preventDefault(); next.focus(); }
  }

  return (
    <Page>
      <TitleBlock title={tr("Search")} subtitle={term ? <>{d ? `${total} ${total === 1 ? "result" : "results"}` : tr("Results")} {tr("for “")}{term}{tr("” across cars, customers, jobs and bills.")}</> : tr("Type in the search box at the top.")} />
      {term.length > 0 && term.length < 2 && <p className="m-0 text-ink-2">{tr("Type at least 2 letters.")}</p>}
      {r.isLoading && term.length >= 2 && <Loading />}
      <ErrorNote error={r.error} />

      <div className="flex flex-col gap-5">
        <div ref={root} onKeyDown={keys} className="flex w-full min-w-0 max-w-[880px] flex-col gap-4">
          {d && total === 0 && (
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
              <span className="text-base font-[650]">{tr("Nothing found")}</span>
              <span className="text-sm text-ink-2">{tr("No match for “{a}”. Check the spelling or plate, or add this car as new.", { a: term })}</span>
              {can("customers.edit") && <div><ALink href="/app/customers/new">{tr("Add as a new customer")}</ALink></div>}
            </section>
          )}
          {d && d.vehicles.length > 0 && (
            <Group title={tr("Vehicles")} count={d.vehicles.length}>
              {d.vehicles.map((v) => (
                <Result key={v.id} to={sees ? `/app/customers/${v.customerId}` : null} data-result className={ROW}>
                  <Plate plate={v.plate} size="sm" />
                  <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[15px] font-[650]">{carName(v)}{v.fuel ? ` · ${v.fuel}` : ""}</span><span className="truncate text-[13px] text-muted">{[v.customerName, v.lastJob ? (v.lastJob.status === "delivered" ? "delivered" : v.lastJob.status === "ready" ? "ready for pickup" : "in the garage") : "no visit yet"].filter(Boolean).join(" · ")}</span></span>
                  {sees && chev}
                </Result>
              ))}
            </Group>
          )}
          {d && d.customers.length > 0 && (
            <Group title={tr("Customers")} count={d.customers.length}>
              {d.customers.map((c) => (
                <Result key={c.id} to={sees ? `/app/customers/${c.id}` : null} data-result className={ROW}>
                  <span aria-hidden className="inline-grid size-9 flex-none place-items-center rounded-full bg-[#efece5] text-xs font-bold">{c.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</span>
                  <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[15px] font-[650]">{c.name}</span><span className="truncate text-[13px] text-muted">{c.vehicles.length} {c.vehicles.length === 1 ? "car" : "cars"}{c.vehicles[0] ? ` · ${c.vehicles.map((v) => v.model ?? v.plate).join(", ")}` : ""}</span></span>
                  <span className="text-sm tabular-nums text-ink-2">{showPhone(c.phone)}</span>
                  {sees && chev}
                </Result>
              ))}
            </Group>
          )}
          {d && d.jobs.length > 0 && (
            <Group title={tr("Jobs")} count={d.jobs.length}>
              {d.jobs.map((j) => (
                <Link key={j.id} href={`/app/jobs/${j.id}`} data-result className={ROW}>
                  <span className="w-16 flex-none font-mono text-[13px] font-semibold">J-{j.number}</span>
                  <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[15px] font-[650]">{j.complaint}</span><span className="truncate text-[13px] text-muted">{[j.vehicle.model ?? carName(j.vehicle), j.assignee ?? "Not given"].join(" · ")}</span></span>
                  {j.estimatePaise !== undefined && <span className="text-sm font-[650] tabular-nums">{j.estimatePaise > 0 ? formatPaise(j.estimatePaise) : ""}</span>}
                  <Chip status={j.status} />
                </Link>
              ))}
            </Group>
          )}
          {d && d.bills.length > 0 && (
            <Group title={tr("Bills")} count={d.bills.length}>
              {d.bills.map((b) => {
                const owed = b.totalPaise !== undefined && b.paidPaise !== undefined && b.status === "issued" ? b.totalPaise - b.paidPaise > 0 : null;
                const label = b.status === "cancelled" ? tr("Cancelled") : owed === null ? tr(STATUS_CHIP[b.status] ?? b.status) : owed ? tr("Owed") : tr("Paid");
                return (
                  <Link key={b.id} href={`/app/bills/${b.id}`} data-result className={ROW}>
                    <span className="w-28 flex-none font-mono text-[13px] font-semibold">{tr("Bill #{a}", { a: b.number })}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px]">{b.customer.name}</span>
                    {money && b.totalPaise !== undefined && <span className="text-sm font-[650] tabular-nums">{formatPaise(b.totalPaise)}</span>}
                    <Chip tone={label === "Owed" ? "bad" : label === "Cancelled" ? "received" : "done"}>{label}</Chip>
                  </Link>
                );
              })}
            </Group>
          )}
          {mech && <p className="m-0 text-[13px] text-muted">{tr("You see only the cars and jobs given to you. Customer names, numbers and bills are kept with the counter.")}</p>}
        </div>
      </div>
    </Page>
  );
}
function Keyed() { const p = useSearchParams(); return <SearchInner key={p.get("q") ?? ""} />; }
function Result({ to, className, children }: { to: string | null; className: string; children: React.ReactNode; "data-result"?: boolean }) {
  return to ? <Link href={to} data-result className={className}>{children}</Link> : <div className={className}>{children}</div>;
}

export default function SearchPage() { return <PhoneSplit phone={<PhSearchScreen />}><Suspense fallback={<Loading />}><Keyed /></Suspense></PhoneSplit>; }
