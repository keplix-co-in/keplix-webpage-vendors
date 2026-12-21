"use client";
import { useT } from "@/lib/i18n";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type JobSummary } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FOOT_NOTE, NoAccess, Page, Plate, Segmented, TABLE_HEAD, TableShell, TitleBlock, carName, jobNo } from "@/components/work";
import { PhoneSplit } from "@/components/phone";
import { PhMyJobs } from "@/components/phone/PhMyJobs";
import { formatPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";
import { STAGES, jobHref, stageOf } from "@/lib/stages";

/** Jobs board (JobsBoard board): board and list views of every car, with range and mechanic filters. Accountants have no jobs access. */
const hhmm = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }) : "");
const hoursSince = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000) : 0);
const ageLabel = (iso: string | undefined, tr: (s: string, v?: Record<string, string | number>) => string) => { const h = hoursSince(iso); return h < 1 ? tr("just now") : h < 24 ? tr("{n} h", { n: h }) : h >= 48 ? tr("{n} days", { n: Math.floor(h / 24) }) : tr("1 day"); };
const initials = (n: string) => n.trim()[0]?.toUpperCase() ?? "?";
const waitingLong = (j: JobSummary) => j.status === "estimate_sent" && hoursSince(j.createdAt) >= 2;
// money follows jobs.prices: the server strips estimatePaise without it, and the screen does not show one it was handed anyway
const amount = (j: JobSummary, prices: boolean) => (!prices || j.estimatePaise === undefined ? "" : j.estimatePaise > 0 ? formatPaise(j.estimatePaise) : "₹—");
const LIST_GRID = "grid-cols-[minmax(0,1.3fr)_minmax(0,1.7fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.1fr)_90px_minmax(0,.9fr)]";

function BoardCard({ j }: { j: JobSummary }) {
  const tr = useT();
  const who = j.assignedTo?.name;
  const can = useCan(); const canBill = can("bills.create"); const prices = can("jobs.prices");
  return (
    <Link href={jobHref(j, canBill)} className="flex flex-col gap-[9px] rounded-xl border border-line bg-white p-3 text-ink no-underline">
      <div className="flex flex-wrap items-center justify-between gap-1.5"><Plate plate={j.vehicle?.plate} size="sm" /><span className="whitespace-nowrap font-mono text-[11px] text-muted">{jobNo(j.number)}</span></div>
      <span className="text-[15px] font-[650] leading-tight">{carName(j.vehicle)}</span>
      <span><Chip status={j.status} /></span>
      <span className="text-[13px] leading-[1.4] text-ink-2">{j.complaint}</span>
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="inline-flex items-center gap-1.5 text-ink-2"><span aria-hidden className="inline-grid size-[26px] flex-none place-items-center rounded-full bg-[#efece5] text-[11px] font-bold">{who ? initials(who) : "?"}</span>{who ?? tr("Not given")}</span>
        <span className="font-[650] tabular-nums">{amount(j, prices)}</span>
      </div>
      <div className="flex items-center gap-1 text-xs text-muted"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>{j.status === "estimate_sent" ? tr("Came in {a} · {b} waiting", { a: hhmm(j.createdAt), b: ageLabel(j.createdAt, tr) }) : tr("Came in {a} · {b}", { a: hhmm(j.createdAt), b: ageLabel(j.createdAt, tr) })}</div>
      {waitingLong(j) && <span className="rounded-lg bg-[#fdf0c8] px-2 py-1 text-xs font-[650] text-[#7a4b05]">{tr("Waiting for approval {a}", { a: ageLabel(j.createdAt, tr) })}</span>}
    </Link>
  );
}

function Jobs() {
  const tr = useT();
  const sp = useSearchParams();
  const router = useRouter();
  const statusParam = sp.get("status") ?? "";
  const can = useCan();
  const canBill = can("bills.create");
  const { data: me } = useMe();
  const allowed = can(["jobs.view_all", "jobs.view_own"]);
  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  const [view, setView] = useState<"board" | "list">("board");
  const [range, setRange] = useState<"today" | "week">("today");
  const [mech, setMech] = useState("All");
  const q = useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs(), enabled: allowed });
  const all = useMemo(() => q.data ?? [], [q.data]);
  const names = useMemo(() => Array.from(new Set(all.map((j) => j.assignedTo?.name).filter((x): x is string => !!x))), [all]);

  if (!allowed) return <Page><NoAccess need={tr("See all jobs")} phone={tr("Jobs are for the garage counter and mechanics. Ask the owner if you need it. Roles are set in Staff and roles.")} role={me?.role.name} person={me?.user.name} /></Page>;

  const todayStr = todayIST();
  const weekAgo = new Date(new Date(`${todayStr}T00:00:00Z`).getTime() - 7 * 86_400_000).toISOString().slice(0, 10);
  // Delivered cars count by the IST day they left. Without a delivery time, keep recent arrivals rather than lose one delivered today.
  const inRange = (j: JobSummary) => {
    if (j.status !== "delivered") return true;
    if (j.deliveredAt) return todayIST(Date.parse(j.deliveredAt)) >= (range === "today" ? todayStr : weekAgo);
    return !!j.createdAt && todayIST(Date.parse(j.createdAt)) >= weekAgo;
  };
  let jobs = all.filter((j) => (mech === "All" ? true : mech === "Not given" ? !j.assignedTo : j.assignedTo?.name === mech));
  jobs = jobs.filter((j) => (statusParam ? j.status === statusParam : j.status !== "cancelled"));
  const shown = jobs.filter(inRange);

  return (
    <Page>
      <TitleBlock title={tr("Jobs board")} subtitle={tr("Every car in the garage, from received to delivered. Tap a card to open the job card.")}>
        {can("jobs.view_all") && <ALink href="/app/jobs/all">{tr("All jobs")}</ALink>}
        {can("jobs.create") && <ALink kind="primary" href="/app/jobs/new"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>{tr("New job")}</ALink>}
      </TitleBlock>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label={tr("Range")} value={range} onChange={setRange} options={[{ value: "today", label: tr("Today") }, { value: "week", label: tr("This week") }]} />
          {!isMech && names.length > 0 && (
            <Segmented label={tr("Mechanic")} value={mech} onChange={setMech} options={["All", ...names, ...(all.some((j) => !j.assignedTo) ? ["Not given"] : [])].map((n) => ({ value: n, label: n === "All" ? tr("All mechanics") : tr(n) }))} />
          )}
          {isMech && <span className="text-sm text-ink-2">{tr("Showing only the jobs given to you")}</span>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums text-ink-2" aria-live="polite">{shown.length} {shown.length === 1 ? "job" : "jobs"}</span>
          <Segmented label={tr("View")} value={view} onChange={setView} options={[{ value: "board", label: tr("Board") }, { value: "list", label: tr("List") }]} />
        </div>
      </div>

      {statusParam && <p className="m-0 text-sm text-ink-2">{tr("Showing only")} {statusParam.replace(/_/g, " ")} {tr("jobs.")} <button type="button" className="font-semibold underline" onClick={() => router.push("/app/jobs")}>{tr("Show all")}</button></p>}
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />

      {view === "board" ? (
        <div className="overflow-x-auto pb-1.5">
          <div className="grid min-w-[980px] grid-cols-4 gap-3">
            {STAGES.map((stage) => {
              const cards = shown.filter((j) => stageOf(j) === stage);
              return (
                <section key={stage} aria-label={tr(stage)} className="flex content-start flex-col gap-2.5 rounded-2xl bg-[#f2efe8] p-3">
                  <div className="flex items-center justify-between px-1 py-0.5"><span className="text-sm font-[650]">{tr(stage)}</span><span className="rounded-full bg-white px-[9px] py-px text-xs font-[650] tabular-nums">{cards.length}</span></div>
                  {cards.map((j) => <BoardCard key={j.id} j={j} />)}
                  {cards.length === 0 && !q.isLoading && <span className="px-1 py-2 text-[13px] text-muted">{tr("Nothing here.")}</span>}
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <TableShell label={tr("Jobs")} minW={900}>
          <div role="row" className={`${TABLE_HEAD} ${LIST_GRID}`}><span role="columnheader">{tr("Vehicle")}</span><span role="columnheader">{tr("Car")}</span><span role="columnheader">{tr("Work")}</span><span role="columnheader">{tr("Status")}</span><span role="columnheader">{tr("Mechanic")}</span><span role="columnheader">{tr("Age")}</span><span role="columnheader" className="text-right">{tr("Amount")}</span></div>
          {shown.map((j) => (
            <div role="row" key={j.id} className={`grid items-center gap-3 border-t border-[#f0ece4] px-4 py-3 text-[15px] ${LIST_GRID}`}>
              <span role="cell"><Link href={jobHref(j, canBill)} className="no-underline"><Plate plate={j.vehicle?.plate} size="sm" /></Link></span>
              <span role="cell" className="flex min-w-0 flex-col"><span className="font-semibold">{carName(j.vehicle)}</span><span className="font-mono text-xs text-muted">{jobNo(j.number)}</span></span>
              <span role="cell" className="min-w-0 text-sm text-ink-2">{j.complaint}{waitingLong(j) && <span className="text-[13px] font-[650] text-[#7a4b05]"> {tr("· Waiting for approval {a}", { a: ageLabel(j.createdAt, tr) })}</span>}</span>
              <span role="cell"><Chip status={j.status} /></span>
              <span role="cell" className="text-sm">{j.assignedTo?.name ?? tr("Not given")}</span>
              <span role="cell" className="text-sm text-ink-2">{ageLabel(j.createdAt, tr)}</span>
              <span role="cell" className="text-right font-[650] tabular-nums">{amount(j, can("jobs.prices"))}</span>
            </div>
          ))}
          {shown.length === 0 && !q.isLoading && <div className="px-4 py-8 text-center text-[15px] text-ink-2">{tr("No jobs in this view.")}</div>}
        </TableShell>
      )}
      <p className={FOOT_NOTE}>{isMech ? tr("You see only your own jobs. Prices and customer numbers stay with the counter.") : (!can("jobs.edit") ? tr("View only. Money details are on the job cards; bills are under Bills.") : tr("Move a job forward from its job card. Waiting more than 2 hours turns the card amber."))}</p>
    </Page>
  );
}
export default function JobsPage() { return <PhoneSplit phone={<PhMyJobs />}><Suspense fallback={<Loading />}><Jobs /></Suspense></PhoneSplit>; }
