"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CashStatus } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { downloadCsv, fmtDay } from "@/lib/moneyUi";

const GRID = "grid-cols-[minmax(0,.8fr)_repeat(5,minmax(0,1fr))_minmax(0,1fr)_minmax(0,.9fr)]";
const ST: Record<CashStatus, [string, string, string, string]> = { open: ["Open", "#dde8fd", "#1d3f99", "#faf8f4"], matched: ["Matched", "#d8f3e1", "#135c32", "#ffffff"], short: ["Short", "#fde0dc", "#9b1c1c", "#ffffff"], excess: ["Excess", "#fdf0c8", "#7a4b05", "#ffffff"], not_closed: ["Not closed", "#efece5", "#4a443b", "#ffffff"] };
const monthName = (m: string) => new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const signed = (p: number) => (p === 0 ? "₹0" : `${p > 0 ? "+" : "-"}${formatPaise(Math.abs(p))}`);

export default function CashBook() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can(["cash.close", "expenses.view"]);
  const [month, setMonth] = useState(monthIST());
  const [adding, setAdding] = useState(false); const [amt, setAmt] = useState(""); const [slip, setSlip] = useState("");
  const q = useQuery({ queryKey: ["cash", "book", month], queryFn: () => api.cashBook(month), enabled: allowed });
  const dep = useMutation({ mutationFn: () => api.addDeposit({ amountPaise: rupeesToPaise(amt) ?? 0, slip: slip || undefined }), onSuccess: () => { setAdding(false); setAmt(""); setSlip(""); void qc.invalidateQueries({ queryKey: ["cash"] }); } });
  if (!allowed) return <Page><NoAccess need="Cash book" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data; const cur = month === monthIST(); const today = todayIST();
  
  const first = `1 ${new Date(`${month}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short" })}`;
  const days = d?.days ?? [];
  return (
    <Page>
      <div className="flex flex-col gap-3">
        <Link href="/app/closing" className="self-start text-sm font-semibold">Daily closing</Link>
        <TitleBlock title="Cash book" subtitle={`Every rupee of cash that came in, went out or went to the bank, day by day for ${monthName(month)}.`}>
          <button type="button" className={btnClass("secondary")} disabled={days.length === 0} onClick={() => downloadCsv(`cash-book-${month}.csv`, days.map((x) => ({ Day: x.date, Opening: x.openingPaise / 100, "Cash in": x.cashInPaise / 100, "Cash out": x.cashOutPaise / 100, "To bank": x.depositPaise / 100, Closing: x.closingPaise / 100, "Counted gap": (x.gapPaise ?? 0) / 100, Status: ST[x.status][0] })))}>Export for accountant</button>
          {can("cash.close") && <Link href="/app/closing" className={btnClass("primary")}>Close today</Link>}
        </TitleBlock>
      </div>
      <div role="group" aria-label="Month" className="flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
        {[shiftMonth(monthIST(), -1), monthIST()].map((mm) => <button key={mm} type="button" aria-current={mm === month ? "page" : undefined} onClick={() => setMonth(mm)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${mm === month ? "bg-ink text-paper" : "text-ink"}`}>{monthName(mm)}</button>)}
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? dep.error} />
      {d && (
        <>
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))]">
            <Tile label={`Opening cash, ${first}`} value={formatPaise(d.openingPaise)} note="Last closing counted" />
            <Tile label="Cash in" value={formatPaise(d.cashInPaise)} note={`${first} to ${days.length ? new Date(`${days[days.length - 1]!.date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""}, cash payments only`} color="#15803d" />
            <Tile label="Cash out" value={formatPaise(d.cashOutPaise)} note="Expenses paid from the drawer" color="#b42318" />
            <Tile label="Sent to bank" value={formatPaise(d.depositPaise)} note={`${d.depositCount ?? 0} deposit${d.depositCount === 1 ? "" : "s"}`} />
            <Tile label="Cash in drawer now" value={formatPaise(d.closingPaise)} note={cur ? "Expected, after today’s entries" : "At the end of the month"} />
          </div>
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-3">
              <TableShell label="Cash book by day" minW={900}>
                <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Day</span><span role="columnheader" className="text-right">Opening</span><span role="columnheader" className="text-right">Cash in</span><span role="columnheader" className="text-right">Cash out</span><span role="columnheader" className="text-right">To bank</span><span role="columnheader" className="text-right">Closing</span><span role="columnheader" className="text-right">Counted gap</span><span role="columnheader">Status</span></div>
                {days.map((x) => { const s = ST[x.status]; const isToday = x.date === today; return (
                  <div role="row" key={x.date} className={`${TABLE_ROW} ${GRID} text-[15px]`} style={{ background: isToday ? "#faf8f4" : "#fff" }}>
                    <span role="cell"><Link href={`/app/closing?date=${x.date}`} className="font-semibold">{isToday ? "Today" : fmtDay(x.date)}</Link></span>
                    <span role="cell" className="text-right tabular-nums">{formatPaise(x.openingPaise)}</span>
                    <span role="cell" className="text-right tabular-nums">{formatPaise(x.cashInPaise)}</span>
                    <span role="cell" className="text-right tabular-nums">{x.cashOutPaise ? formatPaise(x.cashOutPaise) : "—"}</span>
                    <span role="cell" className="text-right tabular-nums">{x.depositPaise ? formatPaise(x.depositPaise) : "—"}</span>
                    <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(x.closingPaise)}</span>
                    <span role="cell" className="text-right tabular-nums" style={{ color: (x.gapPaise ?? 0) < 0 ? "#b42318" : (x.gapPaise ?? 0) > 0 ? "#7a4b05" : "#3b362f" }}>{x.gapPaise === null ? "—" : signed(x.gapPaise)}</span>
                    <span role="cell"><span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: s[1], color: s[2] }}>{s[0]}</span></span>
                  </div>); })}
                {days.length === 0 && <div className="px-4 py-8 text-center text-ink-2">No days yet this month.</div>}
              </TableShell>
              <p className={FOOT_NOTE}>Closing = opening + cash in - cash out - sent to bank, then adjusted by what you actually counted. Click a day to open its daily closing.</p>
            </div>
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
                <div><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Flagged days</h2><p className="m-0 text-[13px] text-muted">Days where the drawer did not match.</p></div>
                {(d.flagged ?? []).length === 0 && <span className="text-sm text-ink-2">None. The drawer matched every closed day.</span>}
                {(d.flagged ?? []).map((f) => <Link key={f.date} href={`/app/closing?date=${f.date}`} className="flex items-center justify-between gap-3 rounded-xl bg-[#faf8f4] px-3.5 py-2.5 no-underline"><span className="flex flex-col"><b className="text-[15px]">{fmtDay(f.date)}, {f.gapPaise < 0 ? "short" : "excess"}</b><span className="text-[13px] text-ink-2">Counted {formatPaise(Math.abs(f.gapPaise))} {f.gapPaise < 0 ? "less" : "more"} than expected</span></span><span className="font-bold tabular-nums" style={{ color: f.gapPaise < 0 ? "#b42318" : "#7a4b05" }}>{signed(f.gapPaise)}</span></Link>)}
              </section>
              <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
                <div><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Sent to the bank</h2><p className="m-0 text-[13px] text-muted">Cash you took to the bank this month.</p></div>
                {(d.deposits ?? []).length === 0 && <span className="text-sm text-ink-2">No deposits yet.</span>}
                {(d.deposits ?? []).map((x, i) => <div key={i} className="flex items-center justify-between gap-3 text-[15px]"><span className="flex flex-col"><b>{fmtDay(x.date)}</b><span className="text-[13px] text-muted">{x.slip ? `Slip ${x.slip}` : "No slip number"}</span></span><span className="font-semibold tabular-nums">{formatPaise(x.amountPaise)}</span></div>)}
                {can("cash.close") && cur && (adding ? (
                  <form className="flex flex-col gap-2.5 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); dep.mutate(); }}>
                    <div className="flex flex-col gap-1.5"><label htmlFor="dep-amt" className={FIELD_LABEL}>Amount (₹)</label><input id="dep-amt" required inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} /></div>
                    <div className="flex flex-col gap-1.5"><label htmlFor="dep-slip" className={FIELD_LABEL}>Slip number</label><input id="dep-slip" value={slip} onChange={(e) => setSlip(e.target.value)} className={FIELD_INPUT} /></div>
                    <div className="flex gap-2"><button type="submit" className={btnClass("primary")} disabled={dep.isPending}>Save deposit</button><button type="button" className={btnClass("secondary")} onClick={() => setAdding(false)}>Cancel</button></div>
                  </form>
                ) : <button type="button" className={btnClass("secondary", "w-fit")} onClick={() => setAdding(true)}>Add a deposit</button>)}
              </section>
            </div>
          </div>
        </>
      )}
    </Page>
  );
}
