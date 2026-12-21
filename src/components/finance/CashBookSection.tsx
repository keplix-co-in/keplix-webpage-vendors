"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CashStatus } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { downloadCsv, fmtDay } from "@/lib/moneyUi";

const GRID = "grid-cols-[minmax(0,.8fr)_repeat(5,minmax(0,1fr))_minmax(0,1fr)_minmax(0,.9fr)]";
const ST: Record<CashStatus, [string, string, string, string]> = { open: [tk("Open"), "#dde8fd", "#1d3f99", "#faf8f4"], matched: [tk("Matched"), "#d8f3e1", "#135c32", "#ffffff"], short: [tk("Short"), "#fde0dc", "#9b1c1c", "#ffffff"], excess: [tk("Excess"), "#fdf0c8", "#7a4b05", "#ffffff"], not_closed: [tk("Not closed"), "#efece5", "#4a443b", "#ffffff"] };
const monthName = (m: string) => new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const signed = (p: number) => (p === 0 ? "₹0" : `${p > 0 ? "+" : "-"}${formatPaise(Math.abs(p))}`);

export function CashBookSection({ onPick }: { onPick: (date: string) => void }) {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can(["cash.close", "money.view"]);
  const [month, setMonth] = useState(monthIST());
  const [adding, setAdding] = useState(false); const [amt, setAmt] = useState(""); const [slip, setSlip] = useState("");
  const q = useQuery({ queryKey: ["cash", "book", month], queryFn: () => api.cashBook(month), enabled: allowed });
  const dep = useMutation({ mutationFn: () => api.addDeposit({ amountPaise: rupeesToPaise(amt) ?? 0, slip: slip || undefined }), onSuccess: () => { setAdding(false); setAmt(""); setSlip(""); void qc.invalidateQueries({ queryKey: ["cash"] }); } });
  if (!allowed) return null;
  const d = q.data; const cur = month === monthIST(); const today = todayIST();
  
  const first = `1 ${new Date(`${month}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short" })}`;
  const days = d?.days ?? [];
  return (
    <section aria-labelledby="cb-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1"><h2 id="cb-h" className="m-0 font-heading text-[22px] font-bold tracking-[-0.02em]">{tr("Cash book")}</h2><p className="m-0 text-sm text-ink-2">{tr("Every rupee of cash that came in, went out or went to the bank, day by day for {a}.", { a: monthName(month) })}</p></div>
        <button type="button" className={btnClass("secondary")} disabled={days.length === 0} onClick={() => downloadCsv(`cash-book-${month}.csv`, days.map((x) => ({ Day: x.date, Opening: x.openingPaise / 100, "Cash in": x.cashInPaise / 100, "Cash out": x.cashOutPaise / 100, "Sent to bank": x.depositPaise / 100, Closing: x.closingPaise / 100 })))}>{tr("Download CSV")}</button>
      </div>
      <div role="group" aria-label={tr("Month")} className="flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
        {[shiftMonth(monthIST(), -1), monthIST()].map((mm) => <button key={mm} type="button" aria-current={mm === month ? "page" : undefined} onClick={() => setMonth(mm)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${mm === month ? "bg-ink text-paper" : "text-ink"}`}>{monthName(mm)}</button>)}
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? dep.error} />
      {d && (
        <>
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))]">
            <Tile label={tr("Opening cash, {a}", { a: first })} value={formatPaise(d.openingPaise)} note={tr("Last closing counted")} />
            <Tile label={tr("Cash in")} value={formatPaise(d.cashInPaise)} note={tr("{a} to {b}, cash payments only", { a: first, b: days.length ? new Date(`${days[days.length - 1]!.date}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "" })} color="#15803d" />
            <Tile label={tr("Cash out")} value={formatPaise(d.cashOutPaise)} note={tr("Paid from the drawer")} color="#b42318" />
            <Tile label={tr("Sent to bank")} value={formatPaise(d.depositPaise)} note={(d.depositCount === 1 ? tr("1 deposit") : tr("{n} deposits", { n: d.depositCount ?? 0 }))} />
            <Tile label={tr("Cash in drawer now")} value={formatPaise(d.closingPaise)} note={cur ? tr("Expected, after today’s entries") : tr("At the end of the month")} />
          </div>
          <div className="flex flex-wrap items-start gap-6">
            <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-3">
              <TableShell label={tr("Cash book by day")} minW={900}>
                <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">{tr("Day")}</span><span role="columnheader" className="text-right">{tr("Opening")}</span><span role="columnheader" className="text-right">{tr("Cash in")}</span><span role="columnheader" className="text-right">{tr("Cash out")}</span><span role="columnheader" className="text-right">{tr("To bank")}</span><span role="columnheader" className="text-right">{tr("Closing")}</span><span role="columnheader" className="text-right">{tr("Counted gap")}</span><span role="columnheader">{tr("Status")}</span></div>
                {days.map((x) => { const s = ST[x.status]; const isToday = x.date === today; return (
                  <div role="row" key={x.date} className={`${TABLE_ROW} ${GRID} text-[15px]`} style={{ background: isToday ? "#faf8f4" : "#fff" }}>
                    <span role="cell"><button type="button" onClick={() => onPick(x.date)} className="cursor-pointer border-0 bg-transparent p-0 font-semibold underline">{isToday ? tr("Today") : fmtDay(x.date)}</button></span>
                    <span role="cell" className="text-right tabular-nums">{formatPaise(x.openingPaise)}</span>
                    <span role="cell" className="text-right tabular-nums">{formatPaise(x.cashInPaise)}</span>
                    <span role="cell" className="text-right tabular-nums">{x.cashOutPaise ? formatPaise(x.cashOutPaise) : "—"}</span>
                    <span role="cell" className="text-right tabular-nums">{x.depositPaise ? formatPaise(x.depositPaise) : "—"}</span>
                    <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(x.closingPaise)}</span>
                    <span role="cell" className="text-right tabular-nums" style={{ color: (x.gapPaise ?? 0) < 0 ? "#b42318" : (x.gapPaise ?? 0) > 0 ? "#7a4b05" : "#3b362f" }}>{x.gapPaise === null ? "—" : signed(x.gapPaise)}</span>
                    <span role="cell"><span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: s[1], color: s[2] }}>{tr(s[0])}</span></span>
                  </div>); })}
                {days.length === 0 && <div className="px-4 py-8 text-center text-ink-2">{tr("No days yet this month.")}</div>}
              </TableShell>
              <p className={FOOT_NOTE}>{tr("Closing = opening + cash in - cash out - sent to bank, then adjusted by what you actually counted. Click a day to open its closing above.")}</p>
            </div>
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
                <div><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Flagged days")}</h2><p className="m-0 text-[13px] text-muted">{tr("Days where the drawer did not match.")}</p></div>
                {(d.flagged ?? []).length === 0 && <span className="text-sm text-ink-2">{tr("None. The drawer matched every closed day.")}</span>}
                {(d.flagged ?? []).map((f) => <button type="button" key={f.date} onClick={() => onPick(f.date)} className="flex items-center justify-between gap-3 rounded-xl bg-[#faf8f4] px-3.5 py-2.5 no-underline"><span className="flex flex-col"><b className="text-[15px]">{fmtDay(f.date)}, {f.gapPaise < 0 ? tr("Short") : tr("Excess")}</b><span className="text-[13px] text-ink-2">{f.gapPaise < 0 ? tr("Counted {a} less than expected", { a: formatPaise(Math.abs(f.gapPaise)) }) : tr("Counted {a} more than expected", { a: formatPaise(Math.abs(f.gapPaise)) })}</span></span><span className="font-bold tabular-nums" style={{ color: f.gapPaise < 0 ? "#b42318" : "#7a4b05" }}>{signed(f.gapPaise)}</span></button>)}
              </section>
              <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
                <div><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Sent to the bank")}</h2><p className="m-0 text-[13px] text-muted">{tr("Cash you took to the bank this month.")}</p></div>
                {(d.deposits ?? []).length === 0 && <span className="text-sm text-ink-2">{tr("No deposits yet.")}</span>}
                {(d.deposits ?? []).map((x, i) => <div key={i} className="flex items-center justify-between gap-3 text-[15px]"><span className="flex flex-col"><b>{fmtDay(x.date)}</b><span className="text-[13px] text-muted">{x.slip ? tr("Slip {a}", { a: x.slip }) : tr("No slip number")}</span></span><span className="font-semibold tabular-nums">{formatPaise(x.amountPaise)}</span></div>)}
                {can("cash.close") && cur && (adding ? (
                  <form className="flex flex-col gap-2.5 border-t border-line pt-3" onSubmit={(e) => { e.preventDefault(); dep.mutate(); }}>
                    <div className="flex flex-col gap-1.5"><label htmlFor="dep-amt" className={FIELD_LABEL}>{tr("Amount (₹)")}</label><input id="dep-amt" required inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} /></div>
                    <div className="flex flex-col gap-1.5"><label htmlFor="dep-slip" className={FIELD_LABEL}>{tr("Slip number")}</label><input id="dep-slip" value={slip} onChange={(e) => setSlip(e.target.value)} className={FIELD_INPUT} /></div>
                    <div className="flex gap-2"><button type="submit" className={btnClass("primary")} disabled={dep.isPending}>{tr("Save deposit")}</button><button type="button" className={btnClass("secondary")} onClick={() => setAdding(false)}>{tr("Cancel")}</button></div>
                  </form>
                ) : <button type="button" className={btnClass("secondary", "w-fit")} onClick={() => setAdding(true)}>{tr("Add a deposit")}</button>)}
              </section>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
