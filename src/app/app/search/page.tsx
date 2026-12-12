"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { PhoneSplit } from "@/components/phone";
import { PhSearchScreen } from "@/components/phone/PhSearchScreen";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, Page, Plate, TitleBlock, carName } from "@/components/work";
import { formatPaise } from "@/lib/money";

/** Search page (Search board): one box, results grouped into Vehicles, Customers, Jobs and Bills. Data: GET /search, already scoped to the role. */
const RECENT_KEY = "gos-recent-searches";
type Recent = { q: string; at: number };
const when = (t: number) => {
  const d = Math.floor((new Date(new Date().toDateString()).getTime() - new Date(new Date(t).toDateString()).getTime()) / 86_400_000);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : new Date(t).toLocaleDateString("en-IN", { weekday: "short" });
};
const subscribe = (cb: () => void) => { window.addEventListener("gos-recent", cb); window.addEventListener("storage", cb); return () => { window.removeEventListener("gos-recent", cb); window.removeEventListener("storage", cb); }; };
const readRaw = () => { try { return localStorage.getItem(RECENT_KEY) ?? "[]"; } catch { return "[]"; } };
const writeRecent = (list: Recent[]) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* ignore */ } window.dispatchEvent(new Event("gos-recent")); };
const ROW = "flex min-h-14 items-center gap-3 border-t border-[#f0ece4] px-3.5 py-2 text-ink no-underline hover:bg-paper";
const chev = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="flex-none text-muted"><path d="M9 6l6 6-6 6" /></svg>;
const STATUS_CHIP: Record<string, string> = { issued: "Owed", paid: "Paid", cancelled: "Cancelled" };

function Group({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white pb-1 pt-3.5" aria-label={title}>
      <div className="flex items-center justify-between px-3.5 pb-2.5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2><span className="text-[13px] text-muted">{count} found</span></div>
      {children}
    </section>
  );
}

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const can = useCan();
  const term = (params.get("q") ?? "").trim();
  const [q, setQ] = useState(term);
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  const recent = useMemo<Recent[]>(() => { try { return JSON.parse(raw); } catch { return []; } }, [raw]);
  const root = useRef<HTMLDivElement>(null);
  const r = useQuery({ queryKey: ["search", term], queryFn: () => api.search(term), enabled: term.length >= 2 });
  const d = r.data;
  useEffect(() => {
    if (!d || term.length < 2) return;
    const next = [{ q: term, at: Date.now() }, ...recent.filter((x) => x.q.toLowerCase() !== term.toLowerCase())].slice(0, 6);
    writeRecent(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);
  useEffect(() => {
    const t = setTimeout(() => { if (q.trim() !== term) router.replace(`/app/search?q=${encodeURIComponent(q.trim())}`); }, 350);
    return () => clearTimeout(t);
  }, [q, term, router]);

  const mech = !can("jobs.view_all") && can("jobs.view_own");
  const total = d ? d.vehicles.length + d.jobs.length + d.customers.length + d.bills.length : 0;
  const money = can("money.view");

  function keys(e: React.KeyboardEvent) {
    if (e.key === "Escape") { setQ(""); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const els = [...(root.current?.querySelectorAll<HTMLAnchorElement>("a[data-result]") ?? [])];
    const i = els.findIndex((x) => x === document.activeElement);
    const next = e.key === "ArrowDown" ? els[i + 1] ?? els[0] : els[i - 1] ?? els[els.length - 1];
    if (next) { e.preventDefault(); next.focus(); }
  }

  return (
    <Page>
      <TitleBlock title="Search" subtitle={term ? <>Results for “{term}” across cars, customers, jobs and bills.</> : "Find a car, customer, job or bill."}>
        {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>New job</ALink>}
      </TitleBlock>
      <form role="search" onSubmit={(e) => { e.preventDefault(); router.replace(`/app/search?q=${encodeURIComponent(q.trim())}`); }} onKeyDown={keys} className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-white px-4">
        <span aria-hidden className="text-muted"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg></span>
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Plate, phone, name, job no. or bill no." className="h-12 min-w-0 flex-1 border-0 bg-transparent text-base text-ink focus:outline-none" />
        {d && <span className="text-sm tabular-nums text-ink-2">{total} {total === 1 ? "result" : "results"}</span>}
        <span aria-hidden className="rounded-md border border-line-strong bg-paper px-1.5 py-0.5 font-mono text-xs text-ink-2">Esc</span>
      </form>
      {term.length > 0 && term.length < 2 && <p className="m-0 text-ink-2">Type at least 2 letters.</p>}
      {r.isLoading && term.length >= 2 && <Loading />}
      <ErrorNote error={r.error} />

      <div className="flex flex-wrap items-start gap-5">
        <div ref={root} onKeyDown={keys} className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
          {d && total === 0 && (
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
              <span className="text-base font-[650]">Nothing found</span>
              <span className="text-sm text-ink-2">No match for “{term}”. Check the plate, or add this car as a new vehicle.</span>
              {can("jobs.create") && <div><ALink href="/app/jobs/new">Add as a new car</ALink></div>}
            </section>
          )}
          {d && d.vehicles.length > 0 && (
            <Group title="Vehicles" count={d.vehicles.length}>
              {d.vehicles.map((v) => (
                <Link key={v.id} href={`/app/customers/${v.customerId}`} data-result className={ROW}>
                  <Plate plate={v.plate} size="sm" />
                  <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[15px] font-[650]">{carName(v)}{v.fuel ? ` · ${v.fuel}` : ""}</span><span className="truncate text-[13px] text-muted">{[v.customerName, v.lastJob ? (v.lastJob.status === "delivered" ? "delivered" : v.lastJob.status === "ready" ? "ready for pickup" : "in the garage") : "no visit yet"].filter(Boolean).join(" · ")}</span></span>
                  {chev}
                </Link>
              ))}
            </Group>
          )}
          {d && d.customers.length > 0 && (
            <Group title="Customers" count={d.customers.length}>
              {d.customers.map((c) => (
                <Link key={c.id} href={`/app/customers/${c.id}`} data-result className={ROW}>
                  <span aria-hidden className="inline-grid size-9 flex-none place-items-center rounded-full bg-[#efece5] text-xs font-bold">{c.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase()}</span>
                  <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[15px] font-[650]">{c.name}</span><span className="truncate text-[13px] text-muted">{c.vehicles.length} {c.vehicles.length === 1 ? "car" : "cars"}{c.vehicles[0] ? ` · ${c.vehicles.map((v) => v.model ?? v.plate).join(", ")}` : ""}</span></span>
                  <span className="text-sm tabular-nums text-ink-2">{c.phone}</span>
                  {chev}
                </Link>
              ))}
            </Group>
          )}
          {d && d.jobs.length > 0 && (
            <Group title="Jobs" count={d.jobs.length}>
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
            <Group title="Bills" count={d.bills.length}>
              {d.bills.map((b) => {
                const owed = b.totalPaise !== undefined && b.paidPaise !== undefined && b.status === "issued" ? b.totalPaise - b.paidPaise > 0 : null;
                const label = b.status === "cancelled" ? "Cancelled" : owed === null ? STATUS_CHIP[b.status] ?? b.status : owed ? "Owed" : "Paid";
                return (
                  <Link key={b.id} href={`/app/bills/${b.id}`} data-result className={ROW}>
                    <span className="w-28 flex-none font-mono text-[13px] font-semibold">Bill #{b.number}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px]">{b.customer.name}</span>
                    {money && b.totalPaise !== undefined && <span className="text-sm font-[650] tabular-nums">{formatPaise(b.totalPaise)}</span>}
                    <Chip tone={label === "Owed" ? "bad" : label === "Cancelled" ? "received" : "done"}>{label}</Chip>
                  </Link>
                );
              })}
            </Group>
          )}
          {mech && <p className="m-0 text-[13px] text-muted">You see only the cars and jobs given to you. Customer names, numbers and bills are kept with the counter.</p>}
        </div>
        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-3.5">
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
            <div className="flex items-center justify-between"><h2 className="m-0 font-sans text-[15px] font-[650] tracking-normal">Recent searches</h2><button type="button" onClick={() => writeRecent([])} className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-ink underline">Clear</button></div>
            {recent.map((s) => (
              <Link key={s.q} href={`/app/search?q=${encodeURIComponent(s.q)}`} className="flex min-h-9 items-center gap-2 text-sm text-ink no-underline">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-muted"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>
                <span className="flex-1 truncate">{s.q}</span><span className="text-xs text-muted">{when(s.at)}</span>
              </Link>
            ))}
            {recent.length === 0 && <span className="text-[13px] text-muted">Nothing searched yet.</span>}
          </section>
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
            <h2 className="m-0 font-sans text-[15px] font-[650] tracking-normal">Quick keys</h2>
            {[["Open search from anywhere", "/"], ["Move up or down", "Up  Down"], ["Open the result", "Enter"]].map(([a, k]) => <div key={a} className="flex items-center justify-between text-sm"><span>{a}</span><span className="rounded-md border border-line-strong bg-paper px-1.5 py-0.5 font-mono text-xs">{k}</span></div>)}
            <span className="text-[13px] text-muted">Try a plate, a name, a phone number, a job number (J-1184) or a bill number.</span>
          </section>
          <section className="flex flex-col gap-1.5 rounded-2xl border border-dashed border-line-strong bg-paper p-[18px]">
            <h2 className="m-0 font-sans text-[15px] font-[650] tracking-normal">Nothing found? This is what it looks like</h2>
            <span className="text-[13px] text-ink-2">No match for “HR 99”. Check the plate, or add this car as a new vehicle.</span>
          </section>
        </aside>
      </div>
    </Page>
  );
}
function Keyed() { const p = useSearchParams(); return <SearchInner key={p.get("q") ?? ""} />; }
export default function SearchPage() { return <PhoneSplit phone={<PhSearchScreen />}><Suspense fallback={<Loading />}><Keyed /></Suspense></PhoneSplit>; }
