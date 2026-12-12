"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, FIELD_TEXTAREA, FOOT_NOTE, LField, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";

const PAST = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.6fr)]";
const row = "flex justify-between gap-3 border-b border-[#f0ece4] py-2 text-[15px]";

export default function Cash() {
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can(["cash.close", "expenses.view"]);
  const [date, setDate] = useState(todayIST()); const [month, setMonth] = useState(monthIST());
  const [counted, setCounted] = useState(""); const [note, setNote] = useState(""); const [bank, setBank] = useState("");
  const day = useQuery({ queryKey: ["cash", "day", date], queryFn: () => api.cashDay(date), enabled: allowed });
  const book = useQuery({ queryKey: ["cash", "book", month], queryFn: () => api.cashBook(month), enabled: allowed });
  const dbQ = useQuery({ queryKey: ["daybook", date], queryFn: () => api.daybook(date), enabled: allowed && can(["expenses.view", "cash.close", "reports.view"]) });
  const expQ = useQuery({ queryKey: ["expenses", date, date], queryFn: () => api.expenses({ from: date, to: date }), enabled: can("expenses.view") });
  const close = useMutation({ mutationFn: () => api.closeCash({ date, countedPaise: rupeesToPaise(counted) ?? 0, ...(note ? { note } : {}) }), onSuccess: () => { setCounted(""); setNote(""); void qc.invalidateQueries({ queryKey: ["cash"] }); } });
  if (!allowed) return <Page><NoAccess need="Daily closing" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = day.data;
  const cp = rupeesToPaise(counted);
  const diff = d && cp !== null && counted !== "" ? cp - d.expectedPaise : null;
  const confirmed = (dbQ.data?.payments ?? []).filter((p) => p.status === "confirmed");
  const mode = (m: string) => confirmed.filter((p) => p.method === m);
  const tot = (l: { amountPaise?: number }[]) => l.reduce((s, p) => s + (p.amountPaise ?? 0), 0);
  const upi = tot(mode("upi"));
  const bankP = rupeesToPaise(bank);
  const billed = (dbQ.data?.bills ?? []).filter((b) => b.status !== "cancelled").reduce((s, b) => s + (b.totalPaise ?? 0), 0);
  const needNote = diff !== null && diff !== 0 && !note.trim();
  const dateLabel = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const sign = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatPaise(Math.abs(n))}`;

  return (
    <Page>
      <TitleBlock title="Daily hisab" subtitle={`${dateLabel}. Count the drawer, check UPI against the bank app, then close the day.`}>
        <input type="date" aria-label="Day" max={todayIST()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-11 rounded-[10px] border border-line-strong bg-white px-3 text-[15px]" />
        <ALink href={`/app/daybook?date=${date}`}>Day book</ALink>
        <ALink href="/app/cashbook">Cash book</ALink>
      </TitleBlock>
      {day.isLoading && <Loading />}<ErrorNote error={day.error} />
      {d && (
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
            <Section id="s1" title="1. Cash in the drawer" className="p-5">
              <div className="flex flex-col">
                <div className={row}><span>Opening cash</span><Money paise={d.openingPaise} /></div>
                <div className={row}><span>Cash received</span><Money paise={d.cashInPaise} className="text-ok-bright" /></div>
                <div className={row}><span>Cash paid out</span><span className="font-mono tabular-nums text-bad">− <Money paise={d.cashOutPaise} className="text-bad" /></span></div>
                <div className={`${row} border-b-0 font-bold`}><span>Should be in the drawer</span><Money paise={d.expectedPaise} /></div>
              </div>
              {d.closing ? (
                <p role="status" className="m-0 rounded-xl bg-[#d8f3e1] p-3 text-sm">Closed: counted <Money paise={d.closing.countedPaise} /> · difference <Money paise={d.closing.differencePaise} className={d.closing.differencePaise === 0 ? "" : "font-bold text-bad"} />{d.closing.note ? ` · ${d.closing.note}` : ""}</p>
              ) : can("cash.close") ? (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] items-end gap-3.5">
                  <LField id="counted" label="Cash you counted (₹)"><input id="counted" inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} className={FIELD_INPUT} /></LField>
                  <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Difference</span><span className={`flex min-h-11 items-center text-xl font-bold tabular-nums ${diff === null ? "text-muted" : diff === 0 ? "text-ok-bright" : "text-bad"}`} aria-live="polite">{diff === null ? "—" : diff === 0 ? "Matches" : sign(diff)}</span></div>
                </div>
              ) : <p className="m-0 text-sm text-ink-2">Not closed yet.</p>}
            </Section>
            {dbQ.data && (
              <Section id="s2" title="2. UPI against the bank" className="p-5">
                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] items-end gap-3.5">
                  <div className="flex flex-col gap-1"><span className="text-[13px] font-semibold text-ink-2">Bills paid by UPI</span><span className="font-heading text-[28px] font-bold tabular-nums">{formatPaise(upi)}</span><span className="text-[13px] text-muted">{mode("upi").length} confirmed payments</span></div>
                  <LField id="bank" label="Credited in bank app (₹)"><input id="bank" inputMode="decimal" value={bank} onChange={(e) => setBank(e.target.value)} className={FIELD_INPUT} /></LField>
                </div>
                {bankP !== null && bank !== "" && <div role="status" className={`rounded-xl p-3 text-sm font-semibold ${bankP === upi ? "bg-[#d8f3e1] text-ok" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{bankP === upi ? "UPI matches the bank." : `UPI differs from the bank by ${formatPaise(Math.abs(bankP - upi))}. Check the UTRs.`}</div>}
              </Section>
            )}
            {expQ.data && (
              <Section id="s3" title="3. Expenses" aside={<Link href="/app/expenses">Add expense</Link>} className="p-5">
                {expQ.data.expenses.map((x) => <div key={x.id} className={row}><span className="flex flex-col"><span className="font-semibold">{x.category?.name ?? "—"}</span><span className="text-[13px] text-muted">{[x.paidTo, x.note].filter(Boolean).join(" · ")} · {x.paidFrom}</span></span><Money paise={x.amountPaise} /></div>)}
                {expQ.data.expenses.length === 0 && <p className="m-0 text-sm text-ink-2">No expenses on this day.</p>}
                <div className="flex justify-between font-bold"><span>Total expenses</span><Money paise={expQ.data.totalPaise} /></div>
              </Section>
            )}
            {needNote && (
              <section className="flex flex-col gap-2.5 rounded-2xl border border-[#f4c9c3] bg-[#fde0dc] p-5">
                <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal text-[#9b1c1c]">Cash is {diff! < 0 ? "short" : "over"} by {formatPaise(Math.abs(diff!))}. Say why.</h2>
                <label htmlFor="why" className="text-[13px] font-semibold text-ink-2">Note (required to close)</label>
                <textarea id="why" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Gave ₹150 change, slip not written" className={FIELD_TEXTAREA} />
                <span className="text-[13px] text-ink-2">The note and the difference are saved with this day’s hisab.</span>
              </section>
            )}
          </div>
          <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px] shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]">
              <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">This day in one line</h2>
              {dbQ.data && <div className="flex flex-col gap-0.5"><span className="text-[13px] font-semibold text-ink-2">Collected</span><span className="font-heading text-[32px] font-bold tabular-nums text-ok-bright">{formatPaise(tot(confirmed))}</span><span className="text-[13px] text-muted">UPI {formatPaise(upi)} · cash {formatPaise(tot(mode("cash")))}</span></div>}
              {dbQ.data && <div className="flex justify-between gap-3 text-[15px]"><span>Billed</span><span className="font-semibold tabular-nums">{formatPaise(billed)}</span></div>}
              {expQ.data && <div className="flex justify-between gap-3 text-[15px]"><span>Expenses</span><span className="font-semibold tabular-nums">{formatPaise(expQ.data.totalPaise)}</span></div>}
              {!d.closing && can("cash.close") && <Btn disabled={close.isPending || counted === "" || needNote} onClick={() => close.mutate()}>Close day</Btn>}
              <ErrorNote error={close.error} />
              {!d.closing && can("cash.close") && (counted === "" || needNote) && <span className="text-[13px] text-muted">{counted === "" ? "Count the drawer first." : "Add a note to close."}</span>}
            </section>
          </aside>
        </div>
      )}
      <section aria-labelledby="past-h" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="past-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Past days</h2>
          <div className="flex items-center gap-2"><button type="button" className={btnClass("small")} aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button><span className="font-mono text-sm">{month}</span><button type="button" className={btnClass("small")} aria-label="Next month" disabled={month >= monthIST()} onClick={() => setMonth(shiftMonth(month, 1))}>›</button></div></div>
        <TableShell label="Past days" minW={640}>
          <div role="row" className={`${TABLE_HEAD} ${PAST}`}><span role="columnheader">Day</span><span role="columnheader" className="text-right">Expected</span><span role="columnheader" className="text-right">Counted</span><span role="columnheader">Difference</span><span role="columnheader">Note</span></div>
          {book.data?.closings.map((c) => (
            <div role="row" key={c.date} className={`${TABLE_ROW} ${PAST}`}>
              <span role="cell"><button type="button" className="font-semibold underline" onClick={() => setDate(c.date.slice(0, 10))}>{fmtDate(c.date)}</button></span>
              <span role="cell" className="text-right tabular-nums"><Money paise={c.expectedPaise} /></span><span role="cell" className="text-right tabular-nums"><Money paise={c.countedPaise} /></span>
              <span role="cell"><Chip tone={c.differencePaise === 0 ? "done" : "bad"}>{c.differencePaise === 0 ? "Matches" : sign(c.differencePaise)}</Chip></span>
              <span role="cell" className="text-ink-2">{c.note ?? ""}</span>
            </div>
          ))}
          {book.data?.closings.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No closings this month.</div>}
        </TableShell>
      </section>
      <p className={FOOT_NOTE}>After closing, the figures for the day are saved with the count and the note.</p>
    </Page>
  );
}
