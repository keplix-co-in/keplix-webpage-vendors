"use client";
import { useT, tk } from "@/lib/i18n";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, type BillRow } from "@/lib/api";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/work";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Chip, FOOT_NOTE, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass, type Tone } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { billNo, downloadCsv } from "@/lib/moneyUi";

type Tab = "all" | "paid" | "part" | "udhaar" | "cancelled";
type View = "bill" | "customer";
const GRID = "grid-cols-[minmax(0,1.5fr)_70px_minmax(0,1.3fr)_minmax(0,.9fr)_minmax(0,1.9fr)_minmax(0,.9fr)_110px_120px]";
const CHIP: Record<Exclude<Tab, "all">, [string, Tone]> = { cancelled: [tk("Cancelled"), "received"], paid: [tk("Paid"), "done"], part: [tk("Part paid"), "estimate"], udhaar: [tk("Udhaar"), "bad"] };
const MODE: Record<string, string> = { upi: "UPI", cash: "Cash", card: "Card", bank: "Bank" };
const DATES = ["This month", "Today", "Last month", "All time"] as const;
const kindOf = (b: BillRow): Exclude<Tab, "all"> => b.status === "cancelled" ? "cancelled" : b.balancePaise <= 0 ? "paid" : b.paidPaise > 0 ? "part" : "udhaar";
const sum = (l: BillRow[], f: (b: BillRow) => number) => l.reduce((s, b) => s + f(b), 0);

/** Finance board "Bills & payments": every bill and the money against it, by bill or grouped by customer. Record payment lives inside the bill. */
function Bills() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe();
  const [tab, setTab] = useState<Tab>("all"); const [view, setView] = useState<View>("bill"); const [q, setQ] = useState(""); const [range, setRange] = useState<(typeof DATES)[number]>("This month"); const [open, setOpen] = useState<Record<string, boolean>>({});
  const allowed = can("bills.view");
  const today = todayIST();
  const m = monthIST();
  // the date range is asked of the server, so the list pages ("Load more") and the tab counts cover ALL bills in it
  const span = (r: (typeof DATES)[number]): { from?: string; to?: string } => {
    if (r === "All time") return {};
    if (r === "Today") return { from: today, to: today };
    const mm = r === "This month" ? m : shiftMonth(m, -1);
    const [y, mo] = mm.split("-").map(Number) as [number, number];
    return { from: `${mm}-01`, to: `${mm}-${String(new Date(Date.UTC(y, mo, 0)).getUTCDate()).padStart(2, "0")}` };
  };
  // the search is asked of the server too (after a short pause in typing), so it finds bills that are not loaded yet
  const [find, setFind] = useState("");
  useEffect(() => { const t = setTimeout(() => setFind(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const sp = { ...span(range), ...(find ? { q: find } : {}) };
  const bq = useInfiniteQuery({ queryKey: ["bills", "page", sp.from, sp.to, find], placeholderData: keepPreviousData, initialPageParam: undefined as string | undefined, queryFn: ({ pageParam }) => api.billsPage({ ...sp, cursor: pageParam }), getNextPageParam: (l) => l.nextCursor ?? undefined, enabled: allowed });
  const cq = useQuery({ queryKey: ["bills", "counts", sp.from, sp.to, find], placeholderData: keepPreviousData, queryFn: () => api.billCounts(sp), enabled: allowed });
  const totals = useQuery({ queryKey: ["bills", "summary"], queryFn: () => api.billsSummary(), enabled: allowed });
  if (!allowed) return <Page><NoAccess need={tr("View bills")} role={me?.role.name} person={me?.user.name} /></Page>;
  const bills = (bq.data?.pages ?? []).flatMap((p) => p.bills);
  const found = bills;
  const names: Tab[] = ["all", "paid", "part", "udhaar", "cancelled"];
  const label: Record<Tab, string> = { all: tr("All"), paid: tr("Paid"), part: tr("Part paid"), udhaar: tr("Udhaar"), cancelled: tr("Cancelled") };
  const inTab = (b: BillRow, t: Tab) => t === "all" || kindOf(b) === t;
  const rows = found.filter((b) => inTab(b, tab));
  const t = totals.data;
  const money = (p?: number) => (p === undefined ? "—" : formatPaise(p));
  const groups = [...new Set(rows.map((b) => b.customer?.name ?? "—"))].map((name) => ({ name, list: rows.filter((b) => (b.customer?.name ?? "—") === name) }));
  const justOpen = (b: BillRow) => kindOf(b) === "paid" || kindOf(b) === "cancelled" || !can("payments.record");
  const cta = (b: BillRow) => (justOpen(b) ? tr("Open") : tr("Record payment"));
  const href = (b: BillRow) => (justOpen(b) ? `/app/bills/${b.id}` : `/app/bills/${b.id}?pay=1`);
  const row = (b: BillRow) => { const k = kindOf(b); return (
    <div role="row" key={b.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
      <span role="cell"><Link href={`/app/bills/${b.id}`} className="font-mono text-sm font-semibold no-underline">{billNo(b.number, b.issuedAt, b.invoiceNo)}</Link><span className="block text-xs text-muted">{b.vehicle?.plate ? <Plate plate={b.vehicle.plate} size="sm" /> : "B2C"}</span></span>
      <span role="cell" className="text-sm text-ink-2">{fmtDate(b.issuedAt).replace(/ \d{4}$/, "")}</span>
      <span role="cell" className="font-semibold">{b.customer?.name ?? "—"}</span>
      <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(b.totalPaise)}</span>
      <span role="cell" className="flex flex-wrap gap-1.5 text-sm text-ink-2">{b.paidBy?.length ? b.paidBy.map((x) => <span key={x} className="rounded-full border border-line bg-[#efece5] px-2 py-[3px] text-xs font-[650] text-ink">{tr(MODE[x] ?? x)}</span>) : <span className="text-muted">{k === "cancelled" ? tr("Credit note") : tr("Nothing yet")}</span>}{(b.pendingCount ?? 0) > 0 && <span className="rounded-full border border-dashed border-[#b7791f] bg-[#fdf0c8] px-2 py-[3px] text-xs font-[650] text-[#7a4b05]">{tr("UTR to check {a}", { a: formatPaise(b.pendingUtrPaise ?? 0) })}</span>}</span>
      <span role="cell" className={`text-right font-[650] tabular-nums ${b.balancePaise > 0 && k !== "cancelled" ? "text-bad" : ""}`}>{k === "cancelled" ? "—" : formatPaise(b.balancePaise)}</span>
      <span role="cell"><Chip tone={CHIP[k][1]}>{tr(CHIP[k][0])}</Chip></span>
      <span role="cell" className="text-right"><Link href={href(b)} className={btnClass("small")}>{cta(b)}</Link></span>
    </div>); };
  const head = <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">{tr("Bill no.")}</span><span role="columnheader">{tr("Date")}</span><span role="columnheader">{tr("Customer")}</span><span role="columnheader" className="text-right">{tr("Total")}</span><span role="columnheader">{tr("Paid")}</span><span role="columnheader" className="text-right">{tr("Balance")}</span><span role="columnheader">{tr("Status")}</span><span role="columnheader"><span className="sr-only">{tr("Action")}</span></span></div>;
  return (
    <Page>
      <TitleBlock title={tr("Bills & payments")} subtitle={tr("Every bill and the money against it. UPI goes straight to your own UPI ID.")}>
        {can("bills.create") && <Link href="/app/bills/new" className={btnClass("primary")}>{tr("New bill")}</Link>}
      </TitleBlock>
      {me?.role.key === "accountant" && <p role="note" className="m-0 rounded-xl bg-[#dde8fd] px-4 py-3 text-sm font-semibold text-[#1d3f99]">{tr("Accountant view. You can open every bill, record payments (cash, UPI, card, udhaar) and export. You cannot delete a payment, cancel a bill or change prices.")}</p>}
      <div className={TILE_GRID}>
        <Tile label={tr("Billed today")} value={money(t?.todayBilledPaise)} note={t?.todayCount === 1 ? tr("1 bill made today") : tr("{a} bills made today", { a: t?.todayCount ?? 0 })} />
        <Tile label={tr("Collected today")} value={money(t?.collectedTodayPaise)} note={tr("Money received today, advances too")} color="#15803d" />
        <Tile label={tr("Udhaar outstanding")} value={money(t?.udhaarPaise)} note={`${tr("{a} bills still to be paid", { a: t?.unpaidCount ?? 0 })}${t?.pendingPaise ? tr(" · {a} waiting for check", { a: formatPaise(t.pendingPaise) }) : ""}`} color="#b42318" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={tr("Status")} className="flex flex-wrap gap-0.5 rounded-full border border-line bg-[#f2efe8] p-[3px]">
          {names.map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-10 cursor-pointer rounded-full border-0 px-4 text-sm font-[650] ${tab === t ? "bg-ink text-paper" : "bg-transparent text-ink"}`}>{label[t]}<span className="ml-1.5 font-medium tabular-nums opacity-75">{cq.data ? cq.data[t] : found.filter((b) => inTab(b, t)).length}</span></button>)}
        </div>
        <div role="group" aria-label={tr("View")} className="flex gap-0.5 rounded-full border border-line bg-[#f2efe8] p-[3px]">
          {([["bill", tr("By bill")], ["customer", tr("By customer")]] as const).map(([v, l]) => <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-10 cursor-pointer rounded-full border-0 px-4 text-sm font-[650] ${view === v ? "bg-ink text-paper" : "bg-transparent text-ink"}`}>{l}</button>)}
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-white px-4 py-3.5">
        <div className="flex min-w-[240px] flex-[2_1_240px] flex-col gap-1.5"><label htmlFor="bp-search" className={FIELD_LABEL}>{tr("Search")}</label><input id="bp-search" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder={tr("Customer, bill number or vehicle")} className={FIELD_INPUT} /></div>
        <div className="flex min-w-[150px] flex-[1_1_150px] flex-col gap-1.5"><label htmlFor="bp-date" className={FIELD_LABEL}>{tr("Date")}</label><select id="bp-date" value={range} onChange={(e) => setRange(e.target.value as (typeof DATES)[number])} className={FIELD_INPUT}>{DATES.map((d) => <option key={d} value={d}>{tr(d)}</option>)}</select></div>
      </div>
      {bq.isLoading && <Loading />}<ErrorNote error={bq.error} />
      {view === "bill" ? (
        <TableShell label={tr("Bills and payments")} minW={1060}>
          {head}
          {rows.map(row)}
          {rows.length === 0 && !bq.isLoading && <div className="px-4 py-8 text-center text-[15px] text-ink-2">{tr("Nothing here. Nice.")}</div>}
        </TableShell>
      ) : (
        <div className="flex flex-col gap-3">
          {groups.map((g) => { const isOpen = open[g.name] ?? false; const live2 = g.list.filter((b) => b.status !== "cancelled"); return (
            <section key={g.name} aria-label={g.name} className="overflow-hidden rounded-2xl border border-line bg-white">
              <button type="button" aria-expanded={isOpen} aria-label={`${isOpen ? tr("Hide") : tr("Show")} · ${tr("Bills of {a}", { a: g.name })}`} onClick={() => setOpen({ ...open, [g.name]: !isOpen })} className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 border-0 bg-white px-4 py-3.5 text-left">
                <span className="flex flex-col"><span className="text-base font-bold">{g.name}</span><span className="text-[13px] text-muted">{(g.list.length === 1 ? tr("1 bill") : tr("{a} bills", { a: g.list.length }))}</span></span>
                <span className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm tabular-nums"><span>{tr("Billed")} <b>{formatPaise(sum(live2, (b) => b.totalPaise))}</b></span><span>{tr("Paid")} <b>{formatPaise(sum(g.list, (b) => b.paidPaise))}</b></span><span className={sum(live2, (b) => b.balancePaise) > 0 ? "text-bad" : ""}>{tr("Balance")} <b>{formatPaise(sum(live2, (b) => b.balancePaise))}</b></span><span aria-hidden className="text-lg font-bold">{isOpen ? "−" : "+"}</span></span>
              </button>
              {isOpen && <TableShell label={tr("Bills of {a}", { a: g.name })} minW={1060}>{head}{g.list.map(row)}</TableShell>}
            </section>); })}
          {groups.length === 0 && !bq.isLoading && <div className="rounded-2xl border border-line bg-white px-4 py-8 text-center text-[15px] text-ink-2">{tr("Nothing here. Nice.")}</div>}
        </div>
      )}
      {bq.hasNextPage && <div className="flex justify-center"><button type="button" disabled={bq.isFetchingNextPage} onClick={() => void bq.fetchNextPage()} className={btnClass("secondary")}>{bq.isFetchingNextPage ? tr("Loading…") : tr("Load more bills")}</button></div>}
      <p className={FOOT_NOTE}>{tr("A dashed amber chip is a UPI payment you have not confirmed in your bank app yet. Cancelled bills stay in the list: a bill is a tax record and is never deleted. Customer balances are on the Udhaar page.")}</p>
    </Page>
  );
}
export default function BillsPage() { return <Suspense fallback={<Loading />}><Bills /></Suspense>; }
