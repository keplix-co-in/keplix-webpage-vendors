"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type JobSummary } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { ALink, Chip, Page, Plate, Section, TILE_GRID, Tile, TitleBlock, agoText, carName, dayAge, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
const COLS: { title: string; statuses: string[] }[] = [
  { title: "Received", statuses: ["received", "inspecting"] },
  { title: "Estimate sent", statuses: ["estimate_sent"] },
  { title: "Approved · in work", statuses: ["approved", "in_progress", "qc"] },
  { title: "Ready", statuses: ["ready"] },
];
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function JobCard({ j, showAmt }: { j: JobSummary; showAmt: boolean }) {
  return (
    <Link href={`/app/jobs/${j.id}`} className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3 text-ink no-underline">
      <div className="flex items-center justify-between gap-1.5"><Plate plate={j.vehicle?.plate} size="sm" /><span className="font-mono text-[11px] text-muted">{jobNo(j.number)}</span></div>
      <span className="text-sm font-[650] leading-[1.3]">{carName(j.vehicle)}</span>
      <span className="text-[13px] leading-[1.35] text-ink-2">{j.complaint}</span>
      <div className="flex items-center justify-between gap-1.5 text-xs"><span className="text-ink-2">{j.assignedTo?.name ?? "Not given"}</span>{showAmt && j.estimatePaise !== undefined && <span className="font-[650] tabular-nums">{formatPaise(j.estimatePaise)}</span>}</div>
    </Link>
  );
}

export default function Today() {
  const { data: me } = useMe();
  const can = useCan();
  const isMech = !can("jobs.view_all") && can("jobs.view_own");
  const counter = can("jobs.view_all");
  const showMoney = can("money.view") && !isMech;
  const showUdhaar = can("udhaar.view") && !isMech;
  const q = useQuery({ queryKey: ["today"], queryFn: api.today });
  const jobsQ = useQuery({ queryKey: ["jobs", "today-board"], queryFn: () => api.jobs(), enabled: can(["jobs.view_all", "jobs.view_own"]) });
  const ud = useQuery({ queryKey: ["udhaar"], queryFn: api.udhaar, enabled: showUdhaar });
  const pend = useQuery({ queryKey: ["payments", "pending"], queryFn: () => api.payments("pending"), enabled: can("payments.view") && !isMech });
  const billsQ = useQuery({ queryKey: ["bills", "all"], queryFn: () => api.bills(), enabled: can("bills.view") && !counter && !isMech });
  const cashQ = useQuery({ queryKey: ["cash-day", "today"], queryFn: () => api.cashDay(), enabled: showMoney && can(["cash.close", "expenses.view"]) });
  const dayQ = useQuery({ queryKey: ["daybook", "today"], queryFn: () => api.daybook(), enabled: showMoney && can(["expenses.view", "cash.close", "reports.view"]) });

  const c = q.data ?? {};
  const jobs = jobsQ.data ?? [];
  const first = me?.user.name?.trim().split(/\s+/)[0];
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const by = c.jobsByStatus ?? {};
  const waiting = c.jobsByStatus?.estimate_sent;
  const inWork = (by.approved ?? 0) + (by.in_progress ?? 0) + (by.qc ?? 0);
  const waitingJob = jobs.find((j) => j.status === "estimate_sent");
  const readyJobs = jobs.filter((j) => j.status === "ready");
  const mine = jobs.filter((j) => !["delivered", "cancelled"].includes(j.status));
  const pendingN = c.pendingPayments ?? pend.data?.length;
  const dues = ud.data?.customers ?? [];
  const today = todayIST();
  const billsToday = (billsQ.data ?? []).filter((b) => b.status === "issued" && b.issuedAt && b.issuedAt.slice(0, 10) === today);

  const subtitle = isMech
    ? `${date} · ${plural(mine.length, "job")} ${mine.length === 1 ? "is" : "are"} given to you`
    : counter
      ? `${date}${c.openJobs !== undefined ? ` · ${plural(c.openJobs, "car")} in the garage${c.readyForDelivery ? `, ${c.readyForDelivery} ready to go` : ""}` : ""}`
      : `${date}${pendingN ? ` · ${plural(pendingN, "UPI payment")} ${pendingN === 1 ? "needs" : "need"} a check` : ""}`;

  type T = { label: string; value: string | number; note?: string; href: string; color?: string };
  const tiles: T[] = [];
  if (isMech) tiles.push({ label: "My jobs today", value: mine.length, note: mine.slice(0, 2).map((j) => carName(j.vehicle)).join(", ") || undefined, href: "/app/jobs" });
  else {
    if (counter && c.openJobs !== undefined) tiles.push({ label: "Cars in the garage", value: c.openJobs, note: `${waiting ?? 0} waiting, ${inWork} in work`, href: "/app/jobs" });
    if (counter && waiting !== undefined) tiles.push({ label: "Waiting for approval", value: waiting, note: waitingJob ? carName(waitingJob.vehicle) : undefined, href: "/app/jobs?status=estimate_sent", color: "#7a4b05" });
    if (counter && c.readyForDelivery !== undefined) tiles.push({ label: "Ready for pickup", value: c.readyForDelivery, note: readyJobs.slice(0, 3).map((j) => j.vehicle?.model ?? carName(j.vehicle)).join(", ") || undefined, href: "/app/jobs?status=ready", color: "#135c32" });
    if (showMoney && c.collectedTodayPaise !== undefined) tiles.push({ label: "Collected today", value: formatPaise(c.collectedTodayPaise), href: "/app/cash", color: "#15803d" });
    if (!counter) {
      if (pendingN !== undefined) tiles.push({ label: "UPI to confirm", value: pendingN, note: "Customers typed a UTR", href: "/app/payments", color: "#7a4b05" });
      if (showMoney && c.udhaarPaise !== undefined) tiles.push({ label: "Udhaar outstanding", value: formatPaise(c.udhaarPaise), note: ud.data ? plural(dues.length, "customer") : undefined, href: "/app/udhaar", color: "#b42318" });
      if (can("bills.view") && billsQ.data) tiles.push({ label: "Bills today", value: billsToday.length, note: can("money.view") ? `${formatPaise(billsToday.reduce((s, b) => s + b.totalPaise, 0))} billed` : undefined, href: "/app/bills" });
    }
  }

  type N = { title: string; note?: string; cta: string; href: string; bg: string; fg: string };
  const needs: N[] = [];
  const pays = pend.data ?? [];
  if (pays.length) needs.push({ title: `${plural(pays.length, "UPI payment")} to confirm`, note: pays.slice(0, 3).map((p) => `${p.bill?.customer?.name ?? "Customer"} ${formatPaise(p.amountPaise)}`).join(" · "), cta: "Check UTRs", href: "/app/payments", bg: "#dde8fd", fg: "#1d3f99" });
  if (counter && waitingJob) needs.push({ title: `${waitingJob.customer?.name ?? "A customer"} has not answered the estimate`, note: `${carName(waitingJob.vehicle)}${waitingJob.estimatePaise !== undefined ? ` · ${formatPaise(waitingJob.estimatePaise)}` : ""}`, cta: "Open job", href: `/app/jobs/${waitingJob.id}`, bg: "#fdf0c8", fg: "#7a4b05" });
  if (counter && readyJobs.length) needs.push({ title: `${readyJobs.length === 1 ? carName(readyJobs[0].vehicle) + " is" : plural(readyJobs.length, "car") + " are"} ready`, note: "Tell the customers their cars are ready", cta: "See ready cars", href: "/app/jobs?status=ready", bg: "#d8f3e1", fg: "#135c32" });
  const oldest = [...dues].sort((a, b) => a.oldestIssuedAt.localeCompare(b.oldestIssuedAt))[0];
  if (!counter && oldest) needs.push({ title: `${oldest.customer.name} has owed ${formatPaise(oldest.balancePaise)} for ${agoText(dayAge(oldest.oldestIssuedAt))}`, cta: "Open ledger", href: `/app/customers/${oldest.customer.id}`, bg: "#fde0dc", fg: "#9b1c1c" });

  const money: { k: string; v: string; color: string; w: number }[] = [];
  if (dayQ.data) {
    const sum = (m: (x: string) => boolean) => dayQ.data!.payments.filter((p) => p.status === "confirmed" && m(p.method)).reduce((s, p) => s + (p.amountPaise ?? 0), 0);
    money.push({ k: "UPI received", v: formatPaise(sum((m) => m === "upi")), color: "#15803d", w: 400 });
  }
  if (cashQ.data) {
    money.push({ k: "Cash received", v: formatPaise(cashQ.data.cashInPaise), color: "#17140f", w: 400 });
    money.push({ k: "Cash paid out", v: `− ${formatPaise(cashQ.data.cashOutPaise)}`, color: "#b42318", w: 400 });
    money.push({ k: "Cash in drawer", v: formatPaise(cashQ.data.expectedPaise), color: "#17140f", w: 650 });
  }
  if (!money.length && c.collectedTodayPaise !== undefined) money.push({ k: "Collected today", v: formatPaise(c.collectedTodayPaise), color: "#15803d", w: 650 });

  return (
    <Page>
      <TitleBlock title={`${greeting()}${first ? `, ${first}` : ""}`} subtitle={subtitle}>
        {showMoney && can("cash.close") && <ALink href="/app/cash">Close today’s hisab</ALink>}
      </TitleBlock>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      {tiles.length > 0 && <div className={TILE_GRID}>{tiles.map((t) => <Tile key={t.label} {...t} />)}</div>}

      {isMech && (
        <section aria-labelledby="mine-h" className="flex flex-col gap-3.5">
          <h2 id="mine-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">My jobs today</h2>
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))]">
            {mine.map((j) => (
              <article key={j.id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[18px]">
                <div className="flex flex-wrap items-center justify-between gap-2.5"><Plate plate={j.vehicle?.plate} /><Chip status={j.status} /></div>
                <div className="flex flex-col gap-1"><span className="font-heading text-xl font-bold">{carName(j.vehicle)} · {jobNo(j.number)}</span><span className="text-[15px] text-ink-2">{j.complaint}</span></div>
                <div className="flex flex-wrap gap-2"><ALink kind="primary" href={`/app/jobs/${j.id}`}>{j.status === "approved" || j.status === "received" ? "Start work" : "Open job"}</ALink></div>
              </article>
            ))}
          </div>
          {jobsQ.data && mine.length === 0 && <p className="m-0 text-sm text-muted">No jobs are given to you right now.</p>}
          <p className="m-0 text-[13px] text-muted">You see only the jobs given to you. Prices and customer numbers are kept with the counter.</p>
        </section>
      )}

      {(needs.length > 0 || money.length > 0) && (
        <div className="flex flex-wrap items-start gap-5">
          {!isMech && needs.length > 0 && (
            <Section id="needs-h" title="Needs you now" aside={<span className="font-normal text-muted">{plural(needs.length, "thing")}</span>} className="flex-[999_1_460px]">
              {needs.map((n) => (
                <div key={n.title} className="flex flex-wrap items-center gap-3.5 rounded-xl border border-[#efece5] bg-paper p-3">
                  <span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px] text-lg font-bold" style={{ background: n.bg, color: n.fg }}>!</span>
                  <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5"><span className="text-[15px] font-semibold">{n.title}</span>{n.note && <span className="text-[13px] text-muted">{n.note}</span>}</div>
                  <ALink kind="small" href={n.href}>{n.cta}</ALink>
                </div>
              ))}
            </Section>
          )}
          {showMoney && money.length > 0 && (
            <Section id="money-h" title="Money today" aside={can("cash.close") ? <Link href="/app/cash">Daily hisab</Link> : undefined} className="flex-[1_1_320px] gap-2.5">
              {money.map((m) => (
                <div key={m.k} className="flex justify-between gap-3 border-b border-[#f0ece4] py-2 text-[15px]" style={{ fontWeight: m.w }}><span>{m.k}</span><span className="tabular-nums" style={{ color: m.color }}>{m.v}</span></div>
              ))}
              <span className="text-[13px] text-muted">{me?.garage.upiId ? `UPI goes straight to ${me.garage.upiId}. ` : ""}Garage OS takes ₹0.</span>
            </Section>
          )}
        </div>
      )}

      {counter && jobsQ.data && (
        <section aria-labelledby="board-h" className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="board-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Cars in the garage</h2><Link href="/app/jobs" className="text-sm font-semibold">Open jobs board</Link></div>
          <div className="overflow-x-auto pb-1">
            <div className="grid min-w-[760px] grid-cols-4 gap-3">
              {COLS.map((col) => {
                const cards = jobs.filter((j) => col.statuses.includes(j.status));
                return (
                  <div key={col.title} className="flex flex-col gap-2.5 rounded-2xl bg-[#f2efe8] p-3">
                    <div className="flex items-center justify-between px-1 py-0.5"><span className="text-[13px] font-[650]">{col.title}</span><span className="rounded-full bg-white px-2 py-px text-xs font-[650] text-ink-2">{cards.length}</span></div>
                    {cards.map((j) => <JobCard key={j.id} j={j} showAmt={can("jobs.prices")} />)}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {showUdhaar && dues.length > 0 && (
        <Section id="udhaar-h" title={<>Udhaar due · <span className="tabular-nums text-bad">{formatPaise(ud.data?.totalPaise)}</span></>} aside={<Link href="/app/udhaar">See all udhaar</Link>}>
          <div role="table" aria-label="Udhaar due" className="flex flex-col">
            <div role="row" className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2"><span role="columnheader">Customer</span><span role="columnheader">Since</span><span role="columnheader" className="text-right">Amount</span></div>
            {dues.slice(0, 4).map((u) => {
              const age = dayAge(u.oldestIssuedAt);
              return (
                <div role="row" key={u.customer.id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]">
                  <span role="cell" className="flex min-w-0 flex-col"><Link href={`/app/customers/${u.customer.id}`} className="truncate font-semibold">{u.customer.name}</Link><span className="text-[13px] text-muted">{plural(u.bills.length, "bill")}</span></span>
                  <span role="cell" className={(age ?? 0) > 30 ? "font-[650] text-bad" : "text-ink-2"}>{agoText(age)}</span>
                  <span role="cell" className="text-right font-[650] tabular-nums"><Money paise={u.balancePaise} /></span>
                </div>
              );
            })}
          </div>
        </Section>
      )}
    </Page>
  );
}
