"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type DayEntry } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtTime, todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, FIELD_INPUT, FOOT_NOTE, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { fmtDayLong } from "@/lib/moneyUi";

const KIND: Record<DayEntry["kind"], [string, string, string]> = { bill: ["Bill", "#dde8fd", "#1d3f99"], payment: ["Payment", "#d8f3e1", "#135c32"], expense: ["Expense", "#fde0dc", "#9b1c1c"], purchase: ["Purchase", "#fdf0c8", "#7a4b05"], stock: ["Stock", "#efece5", "#4a443b"] };
const FILTERS: [string, DayEntry["kind"] | "all"][] = [["Everything", "all"], ["Bills", "bill"], ["Payments", "payment"], ["Expenses", "expense"], ["Purchases", "purchase"], ["Stock", "stock"]];
const GRID = "grid-cols-[60px_100px_minmax(0,2.2fr)_70px_minmax(0,.9fr)_minmax(0,.9fr)_minmax(0,.9fr)]";
const addDay = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const MODE: Record<string, string> = { upi: "UPI", cash: "Cash", card: "Card", bank: "Bank", credit: "Credit", owner: "Owner" };
const card = "flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]";
const h2 = "m-0 font-sans text-[17px] font-[650] tracking-normal";
const chev = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function DayBook() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can(["expenses.view", "cash.close", "reports.view"]);
  const today = todayIST();
  const [date, setDate] = useState(useSearchParams().get("date") ?? today);
  const [only, setOnly] = useState<DayEntry["kind"] | "all">("all");
  const q = useQuery({ queryKey: ["daybook", date], queryFn: () => api.daybook(date), enabled: allowed });
  if (!allowed) return <Page><NoAccess need="Day book" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data; const s = d?.summary;
  const all = d?.entries ?? [];
  const rows = only === "all" ? all : all.filter((e) => e.kind === only);
  const cash = s?.cashPaise ?? 0; const upi = s?.upiPaise ?? 0; const other = s?.cardPaise ?? 0; const coll = s?.collectedPaise ?? 0;
  const pct = (n: number) => (coll ? `${Math.round((n / coll) * 1000) / 10}%` : "0%");
  const sub = (e: DayEntry) => (e.amountPaise !== undefined && e.kind !== "payment" ? `${e.sub}${e.kind === "bill" ? ` ${formatPaise(e.amountPaise)}` : ""}` : e.sub);
  return (
    <Page>
      <div className="flex flex-col gap-3">
        <ALink href="/app/reports" className="self-start">All reports</ALink>
        <TitleBlock title="Day book" subtitle={`Everything that happened at the garage on one day, in time order. ${fmtDayLong(date)}.`}>
          <button type="button" className={btnClass("secondary")} onClick={() => window.print()}>Download PDF</button>
          {can("cash.close") && <Link href={`/app/closing${date === today ? "" : `?date=${date}`}`} className={btnClass("secondary")}>Go to Daily closing</Link>}
        </TitleBlock>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <button type="button" aria-label="Previous day" className={btnClass("secondary", "!px-3")} onClick={() => setDate(addDay(date, -1))}>{chev("M15 6l-6 6 6 6")}</button>
        <div className="flex flex-col gap-1.5"><label htmlFor="d-day" className="text-[13px] font-semibold text-ink-2">Day</label><input id="d-day" type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} aria-describedby="d-day-h" className={`${FIELD_INPUT} w-[190px]`} /><span id="d-day-h" className="text-[13px] text-muted">Pick any past day. Today is the latest.</span></div>
        <button type="button" aria-label="Next day" disabled={date >= today} className={btnClass("secondary", "!px-3")} onClick={() => setDate(addDay(date, 1))}>{chev("M9 6l6 6-6 6")}</button>
        <div className="pb-2.5 text-sm text-ink-2">Showing: <strong>{only === "all" ? "all entries" : FILTERS.find((f) => f[1] === only)![0].toLowerCase()}</strong></div>
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {d && s && (
        <>
          <div className={TILE_GRID}>
            <Tile label="Billed today" value={formatPaise(s.billedPaise)} note={s.billCount === undefined ? "Not part of your role" : `${s.billCount} bill${s.billCount === 1 ? "" : "s"}`} />
            <Tile label="Collected" value={formatPaise(s.collectedPaise)} note={s.collectedPaise === undefined ? "Not part of your role" : `UPI ${formatPaise(upi)}, cash ${formatPaise(cash)}`} color="#15803d" />
            <Tile label="Expenses" value={formatPaise(s.outPaise)} note={`${s.expenseCount} entr${s.expenseCount === 1 ? "y" : "ies"}`} color="#b42318" />
            <Tile label="Net for the day" value={formatPaise(s.netPaise)} note="collected minus expenses" />
          </div>
          <section aria-labelledby="l-h" className={card}>
            <h2 id="l-h" className={h2}>Timeline</h2>
            <div role="group" aria-label="Show only" className="flex flex-wrap gap-2">
              {FILTERS.map(([l, k]) => <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${only === k ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{l}</button>)}
            </div>
            <TableShell label="Day book entries" minW={820}>
              <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Time</span><span role="columnheader">What</span><span role="columnheader">Details</span><span role="columnheader">Mode</span><span role="columnheader" className="text-right">Money in</span><span role="columnheader" className="text-right">Money out</span><span role="columnheader" className="text-right">Running</span></div>
              {rows.map((e, i) => { const k = KIND[e.kind]; return (
                <div role="row" key={`${e.kind}${e.refId}${i}`} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
                  <span role="cell" className="text-sm text-ink-2">{fmtTime(e.at)}</span>
                  <span role="cell"><span className="inline-block rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: k[1], color: k[2] }}>{k[0]}</span></span>
                  <span role="cell"><span className="font-semibold">{e.title}</span><br /><span className="text-[13px] text-muted">{sub(e)}</span></span>
                  <span role="cell" className="text-sm">{MODE[e.mode] ?? e.mode}</span>
                  <span role="cell" className="text-right tabular-nums text-ok-bright">{e.inPaise ? formatPaise(e.inPaise) : ""}</span>
                  <span role="cell" className="text-right tabular-nums text-bad">{e.outPaise ? formatPaise(e.outPaise) : ""}</span>
                  <span role="cell" className="text-right tabular-nums">{e.runningPaise !== null ? formatPaise(e.runningPaise) : ""}</span>
                </div>); })}
              <div role="row" className={`${TABLE_ROW} ${GRID} bg-[#faf8f4] font-bold`}><span role="cell" /><span role="cell" /><span role="cell">Day total</span><span role="cell" /><span role="cell" className="text-right tabular-nums">{formatPaise(s.inPaise)}</span><span role="cell" className="text-right tabular-nums">{formatPaise(s.outPaise)}</span><span role="cell" className="text-right tabular-nums">{formatPaise(s.netPaise)}</span></div>
              {rows.length === 0 && <div className="px-4 py-8 text-center text-ink-2">Nothing of this kind happened {date === today ? "today" : "that day"}.</div>}
            </TableShell>
            <span className={FOOT_NOTE}>Running = money received minus money paid out during the day. A bill raised on udhaar or a purchase on credit moves no money, so it does not change Running.</span>
          </section>
          <div className="flex flex-wrap items-start gap-5">
            <section aria-labelledby="sp-h" className={`${card} min-w-[300px] flex-[1_1_420px]`}>
              <h2 id="sp-h" className={h2}>Money in, by mode</h2>
              <div role="img" aria-label={`UPI ${upi / 100} rupees, cash ${cash / 100} rupees`} className="flex h-3 overflow-hidden rounded-full bg-[#f2efe8]"><div style={{ width: pct(upi), background: "#1d3f99" }} /><div style={{ width: pct(cash), background: "#15803d" }} /><div style={{ width: pct(other), background: "#e8b04a" }} /></div>
              <div className="flex justify-between text-[15px]"><span>UPI ({pct(upi)})</span><span className="tabular-nums">{formatPaise(upi)}</span></div>
              <div className="flex justify-between text-[15px]"><span>Cash ({pct(cash)})</span><span className="tabular-nums">{formatPaise(cash)}</span></div>
              {other > 0 && <div className="flex justify-between text-[15px]"><span>Card and bank ({pct(other)})</span><span className="tabular-nums">{formatPaise(other)}</span></div>}
              <div className="flex justify-between border-t border-line pt-2 text-[15px] font-bold"><span>Collected today</span><span className="tabular-nums">{formatPaise(coll)}</span></div>
              <span className={FOOT_NOTE}>Matches Today and <Link href="/app/closing">Daily closing</Link>.</span>
            </section>
            <section aria-labelledby="ex-h" className={`${card} min-w-[300px] flex-[1_1_420px]`}>
              <h2 id="ex-h" className={h2}>Left to settle</h2>
              <div className="flex justify-between text-[15px]"><span>Expenses today</span><span className="tabular-nums">{formatPaise(s.expensesPaise)}</span></div>
              {s.supplierCreditPaise !== undefined && <div className="flex justify-between text-[15px]"><span>Supplier bill on credit</span><span className="tabular-nums">{formatPaise(s.supplierCreditPaise)}</span></div>}
              {s.udhaarPaise !== undefined && <div className="flex justify-between text-[15px]"><span>Udhaar outstanding</span><span className="tabular-nums">{formatPaise(s.udhaarPaise)}</span></div>}
              {s.udhaarPaise !== undefined && <span className={FOOT_NOTE}>See <Link href="/app/reports/udhaar">Udhaar ageing</Link> for who owes what.</span>}
            </section>
          </div>
        </>
      )}
    </Page>
  );
}
export default function DayBookPage() { return <Suspense fallback={<Loading />}><DayBook /></Suspense>; }
