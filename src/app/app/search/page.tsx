"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Avatar, Card, EmptyState, ErrorNote, Loading, PageHeader, PlateChip, StatusPill } from "@/components/ui";

/** Search page (Search board): one box, results grouped into cars/jobs, customers, bills. */
function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const can = useCan();
  const initial = params.get("q") ?? "";
  const [q, setQ] = useState(initial);
  const term = initial.trim();
  const r = useQuery({ queryKey: ["search", term], queryFn: () => api.search(term), enabled: term.length >= 2 });
  const d = r.data;
  const total = d ? d.jobs.length + d.customers.length + d.bills.length : 0;

  return (
    <>
      <PageHeader title="Search" subtitle={term ? <>Results for “{term}” across cars, customers, jobs and bills.</> : "Find a car, customer, job or bill."}>
        {can("jobs.create") && <Link href="/app/jobs/new" className="inline-flex min-h-11 items-center rounded-xl bg-accent px-4 text-[15px] font-semibold text-white hover:bg-accent-dark">New job</Link>}
      </PageHeader>
      <form role="search" onSubmit={(e) => { e.preventDefault(); router.replace(`/app/search?q=${encodeURIComponent(q.trim())}`); }}
        className="mb-6 flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-white px-4">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5f594f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg>
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Plate, phone, name, job no. or bill no." className="h-12 min-w-0 flex-1 border-0 bg-transparent text-base focus:outline-none" />
        {d && <span className="text-sm text-muted">{total} results</span>}
      </form>
      {term.length > 0 && term.length < 2 && <p className="text-muted">Type at least 2 letters.</p>}
      {r.isLoading && term.length >= 2 && <Loading />}
      <ErrorNote error={r.error} />
      {d && total === 0 && <EmptyState title="Nothing found" body="Check the plate or number, or try part of the name." />}
      {d && total > 0 && (
        <div className="grid gap-5 lg:grid-cols-2">
          {d.jobs.length > 0 && (
            <Card>
              <div className="mb-2 flex items-center justify-between"><h2 className="text-[17px] font-[650]">Cars and jobs</h2><span className="text-sm text-muted">{d.jobs.length}</span></div>
              <ul className="flex flex-col">
                {d.jobs.map((j) => (
                  <li key={j.id}><Link href={`/app/jobs/${j.id}`} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-paper">
                    <PlateChip plate={j.vehicle.plate} />
                    <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-semibold">J-{j.number} · {[j.vehicle.make, j.vehicle.model].filter(Boolean).join(" ") || "Car"}</span><span className="truncate text-sm text-muted">{j.complaint}{j.customer ? ` · ${j.customer.name}` : ""}</span></span>
                    <StatusPill status={j.status} />
                  </Link></li>
                ))}
              </ul>
            </Card>
          )}
          {d.customers.length > 0 && (
            <Card>
              <div className="mb-2 flex items-center justify-between"><h2 className="text-[17px] font-[650]">Customers</h2><span className="text-sm text-muted">{d.customers.length}</span></div>
              <ul className="flex flex-col">
                {d.customers.map((c) => (
                  <li key={c.id}><Link href={`/app/customers/${c.id}`} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-paper">
                    <Avatar name={c.name} size={36} />
                    <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-semibold">{c.name}</span><span className="truncate text-sm text-muted">{c.vehicles.map((v) => v.plate).join(", ") || "No car yet"}</span></span>
                    <span className="font-mono text-sm">{c.phone}</span>
                  </Link></li>
                ))}
              </ul>
            </Card>
          )}
          {d.bills.length > 0 && (
            <Card>
              <div className="mb-2 flex items-center justify-between"><h2 className="text-[17px] font-[650]">Bills</h2><span className="text-sm text-muted">{d.bills.length}</span></div>
              <ul className="flex flex-col">
                {d.bills.map((b) => (
                  <li key={b.id}><Link href={`/app/bills/${b.id}`} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-paper">
                    <span className="font-mono text-sm font-semibold">#{b.number}</span>
                    <span className="flex-1 truncate">{b.customer.name}</span>
                    <span className="text-sm text-muted">{new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                    <StatusPill status={b.status} />
                  </Link></li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
function Keyed() { const p = useSearchParams(); return <SearchInner key={p.get("q") ?? ""} />; }
export default function SearchPage() { return <Suspense fallback={<Loading />}><Keyed /></Suspense>; }
