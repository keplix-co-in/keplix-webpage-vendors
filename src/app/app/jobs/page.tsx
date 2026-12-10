"use client";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type JobSummary } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FILTER_INPUT, FOOT_NOTE, FilterField, NoAccess, Page, Plate, Segmented, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, carName, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";

const COLS: { title: string; statuses: string[] }[] = [
  { title: "Received", statuses: ["received", "inspecting"] },
  { title: "Estimate sent", statuses: ["estimate_sent"] },
  { title: "Approved", statuses: ["approved"] },
  { title: "In work", statuses: ["in_progress", "qc"] },
  { title: "Ready", statuses: ["ready"] },
  { title: "Delivered", statuses: ["delivered"] },
];
const hhmm = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }) : "");
const hoursSince = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000) : 0);
const ageLabel = (iso?: string) => { const h = hoursSince(iso); return h < 1 ? "just now" : h < 24 ? `${h} h` : `${Math.floor(h / 24)} day${h >= 48 ? "s" : ""}`; };
const dateIn = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "—");
const initials = (n: string) => n.trim()[0]?.toUpperCase() ?? "?";
const waitingLong = (j: JobSummary) => j.status === "estimate_sent" && hoursSince(j.createdAt) >= 2;

function BoardCard({ j }: { j: JobSummary }) {
  const who = j.assignedTo?.name;
  return (
    <Link href={`/app/jobs/${j.id}`} className="flex flex-col gap-[9px] rounded-xl border border-line bg-white p-3 text-ink no-underline">
      <div className="flex items-center justify-between gap-1.5"><Plate plate={j.vehicle?.plate} size="sm" /><span className="font-mono text-[11px] text-muted">{jobNo(j.number)}</span></div>
      <span className="text-[15px] font-[650] leading-tight">{carName(j.vehicle)}</span>
      <span className="text-[13px] leading-[1.4] text-ink-2">{j.complaint}</span>
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="inline-flex items-center gap-1.5 text-ink-2"><span aria-hidden className="inline-grid size-[26px] flex-none place-items-center rounded-full bg-[#efece5] text-[11px] font-bold">{who ? initials(who) : "?"}</span>{who ?? "Not given"}</span>
        {j.estimatePaise !== undefined && <span className="font-[650] tabular-nums">{formatPaise(j.estimatePaise)}</span>}
      </div>
      <div className="flex items-center gap-1 text-xs text-muted"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>Came in {hhmm(j.createdAt)} · {ageLabel(j.createdAt)}</div>
      {waitingLong(j) && <span className="rounded-lg bg-[#fdf0c8] px-2 py-1 text-xs font-[650] text-[#7a4b05]">Waiting for approval</span>}
    </Link>
  );
}

function Jobs() {
  const sp = useSearchParams();
  const router = useRouter();
  const statusParam = sp.get("status") ?? "";
  const can = useCan();
  const { data: me } = useMe();
  const allowed = can(["jobs.view_all", "jobs.view_own"]);
  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  const [view, setView] = useState<"board" | "list">("board");
  const [range, setRange] = useState<"today" | "week">("today");
  const [mech, setMech] = useState("All");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "open" | "ready">("all");
  const q = useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs(), enabled: allowed });
  const all = useMemo(() => q.data ?? [], [q.data]);
  const names = useMemo(() => Array.from(new Set(all.map((j) => j.assignedTo?.name).filter((x): x is string => !!x))), [all]);
  const showAmt = all.some((j) => j.estimatePaise !== undefined);

  if (!allowed) return <Page><NoAccess need="See all jobs" role={me?.role.name} person={me?.user.name} /></Page>;

  const todayStr = todayIST();
  const weekAgo = new Date(new Date(`${todayStr}T00:00:00Z`).getTime() - 7 * 86_400_000).toISOString().slice(0, 10);
  const inRange = (j: JobSummary) => j.status !== "delivered" || (range === "today" ? !!j.createdAt && j.createdAt.slice(0, 10) >= todayStr : !j.createdAt || j.createdAt.slice(0, 10) >= weekAgo);
  let jobs = all.filter((j) => (mech === "All" ? true : mech === "Not given" ? !j.assignedTo : j.assignedTo?.name === mech));
  if (statusParam) jobs = jobs.filter((j) => j.status === statusParam);

  const boardJobs = jobs.filter(inRange);
  const listBase = jobs.filter((j) => {
    const s = search.trim().toLowerCase().replace(/\s+/g, "");
    return !s || [j.vehicle?.plate, j.customer?.name, j.customer?.phone, jobNo(j.number), String(j.number)].some((x) => x?.toLowerCase().replace(/\s+/g, "").includes(s));
  });
  const open = (j: JobSummary) => !["delivered", "cancelled"].includes(j.status);
  const tabFn = { all: () => true, open, ready: (j: JobSummary) => j.status === "ready" } as const;
  const listJobs = listBase.filter(tabFn[tab]);
  const shown = view === "board" ? boardJobs : listJobs;
  const grid = showAmt ? "grid-cols-[minmax(0,.7fr)_minmax(0,.7fr)_minmax(0,1.35fr)_minmax(0,1.5fr)_minmax(0,1.7fr)_minmax(0,.8fr)_minmax(0,1fr)_minmax(0,.8fr)]" : "grid-cols-[minmax(0,.7fr)_minmax(0,.7fr)_minmax(0,1.35fr)_minmax(0,1.5fr)_minmax(0,1.7fr)_minmax(0,.8fr)_minmax(0,1fr)]";

  return (
    <Page>
      <TitleBlock title={view === "board" ? "Jobs board" : "All jobs"} subtitle={view === "board" ? "Every car in the garage, from received to delivered. Tap a card to open the job card." : "Every job card ever opened. Search by number plate, phone or job number."}>
        {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>New job</ALink>}
      </TitleBlock>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {view === "board" && <Segmented label="Range" value={range} onChange={setRange} options={[{ value: "today", label: "Today" }, { value: "week", label: "This week" }]} />}
          {view === "list" && <Segmented tab label="Saved views" value={tab} onChange={setTab} options={[{ value: "all", label: <>All <span className="font-medium tabular-nums opacity-80">{listBase.length}</span></> }, { value: "open", label: <>Open <span className="font-medium tabular-nums opacity-80">{listBase.filter(open).length}</span></> }, { value: "ready", label: <>Ready not delivered <span className="font-medium tabular-nums opacity-80">{listBase.filter((j) => j.status === "ready").length}</span></> }]} />}
          {!isMech && names.length > 0 && (
            <Segmented label="Mechanic" value={mech} onChange={setMech} options={["All", ...names, ...(all.some((j) => !j.assignedTo) ? ["Not given"] : [])].map((n) => ({ value: n, label: n === "All" ? "All mechanics" : n }))} />
          )}
          {isMech && <span className="text-sm text-ink-2">Showing only the jobs given to you</span>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums text-ink-2" aria-live="polite">{shown.length} {shown.length === 1 ? "job" : "jobs"}{view === "list" ? " in this view" : ""}</span>
          <Segmented label="View" value={view} onChange={setView} options={[{ value: "board", label: "Board" }, { value: "list", label: "List" }]} />
        </div>
      </div>

      {statusParam && <p className="m-0 text-sm text-ink-2">Showing only {statusParam.replace(/_/g, " ")} jobs. <button type="button" className="font-semibold underline" onClick={() => router.push("/app/jobs")}>Show all</button></p>}
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />

      {view === "board" ? (
        <div className="overflow-x-auto pb-1.5">
          <div className="grid min-w-[1340px] grid-cols-6 gap-3">
            {COLS.map((c) => {
              const cards = boardJobs.filter((j) => c.statuses.includes(j.status));
              return (
                <section key={c.title} aria-label={c.title} className="flex content-start flex-col gap-2.5 rounded-2xl bg-[#f2efe8] p-3">
                  <div className="flex items-center justify-between px-1 py-0.5"><span className="text-sm font-[650]">{c.title === "Delivered" ? (range === "today" ? "Delivered today" : "Delivered this week") : c.title}</span><span className="rounded-full bg-white px-[9px] py-px text-xs font-[650] tabular-nums">{cards.length}</span></div>
                  {cards.map((j) => <BoardCard key={j.id} j={j} />)}
                  {cards.length === 0 && !q.isLoading && <span className="px-1 py-2 text-[13px] text-muted">Nothing here.</span>}
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))] items-end gap-3 rounded-2xl border border-line bg-white p-4">
            <FilterField id="q" label="Search"><input id="q" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Plate, phone or J-number" className={FILTER_INPUT} /></FilterField>
            <FilterField id="f-status" label="Status">
              <select id="f-status" value={statusParam} onChange={(e) => router.push(e.target.value ? `/app/jobs?status=${e.target.value}` : "/app/jobs")} className={FILTER_INPUT}>
                <option value="">Any status</option>
                {["received", "inspecting", "estimate_sent", "approved", "in_progress", "qc", "ready", "delivered", "cancelled"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ").replace(/^./, (m) => m.toUpperCase())}</option>)}
              </select>
            </FilterField>
          </div>
          <TableShell label="All jobs" minW={showAmt ? 1000 : 820}>
            <div role="row" className={`${TABLE_HEAD} ${grid}`}><span role="columnheader">Job</span><span role="columnheader">Date in</span><span role="columnheader">Vehicle</span><span role="columnheader">Customer</span><span role="columnheader">Work</span><span role="columnheader">Mechanic</span><span role="columnheader">Status</span>{showAmt && <span role="columnheader" className="text-right">Amount</span>}</div>
            {listJobs.map((j) => (
              <div role="row" key={j.id} className={`${TABLE_ROW} ${grid}`}>
                <span role="cell"><Link href={`/app/jobs/${j.id}`} className="font-mono text-[13px] font-semibold no-underline">{jobNo(j.number)}</Link></span>
                <span role="cell" className="tabular-nums text-ink-2">{dateIn(j.createdAt)}</span>
                <span role="cell"><Plate plate={j.vehicle?.plate} size="sm" /></span>
                <span role="cell" className="flex min-w-0 flex-col"><span className="font-semibold">{j.customer?.name ?? "—"}</span><span className="text-[13px] text-muted">{carName(j.vehicle)}</span></span>
                <span role="cell" className="min-w-0 text-ink-2">{j.complaint}</span>
                <span role="cell">{j.assignedTo?.name ?? "Not given"}</span>
                <span role="cell"><Chip status={j.status} /></span>
                {showAmt && <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(j.estimatePaise)}</span>}
              </div>
            ))}
            {listJobs.length === 0 && !q.isLoading && <div className="px-4 py-8 text-center text-[15px] text-ink-2">No jobs in this view.</div>}
          </TableShell>
        </>
      )}
      <p className={FOOT_NOTE}>{isMech ? "You see only your own jobs. Prices and customer numbers stay with the counter." : "Move a job forward from its job card. Waiting more than 2 hours turns the card amber."}</p>
    </Page>
  );
}
export default function JobsPage() { return <Suspense fallback={<Loading />}><Jobs /></Suspense>; }
