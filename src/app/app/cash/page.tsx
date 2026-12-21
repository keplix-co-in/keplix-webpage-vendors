"use client";
import { useT, useLang } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { CashBookSection } from "@/components/finance/CashBookSection";
import { CashAdjust } from "@/components/finance/CashAdjust";
import { Btn, Chip, FIELD_INPUT, FIELD_TEXTAREA, FOOT_NOTE, LField, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";

const row = "flex justify-between gap-3 border-b border-[#f0ece4] py-2 text-[15px]";

export default function Cash() {
  const tr = useT();
  const locale = useLang() === "hi" ? "hi-IN" : "en-IN";
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can(["cash.close", "money.view"]);
  const [date, setDate] = useState(todayIST());
  const [counted, setCounted] = useState(""); const [note, setNote] = useState(""); const [bank, setBank] = useState("");
  const day = useQuery({ queryKey: ["cash", "day", date], queryFn: () => api.cashDay(date), enabled: allowed });
  const dbQ = useQuery({ queryKey: ["daybook", date], queryFn: () => api.daybook(date), enabled: allowed });
  const expQ = useQuery({ queryKey: ["expenses", date, date], queryFn: () => api.expenses({ from: date, to: date }), enabled: allowed && can("expenses.view") });
  const close = useMutation({ mutationFn: () => api.closeCash({ date, countedPaise: rupeesToPaise(counted) ?? 0, ...(note ? { note } : {}) }), onSuccess: () => { setCounted(""); setNote(""); void qc.invalidateQueries({ queryKey: ["cash"] }); } });
  if (!allowed) return <Page><NoAccess need={tr("Daily closing")} role={me?.role.name} person={me?.user.name} /></Page>;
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
  const dateLabel = new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const sign = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatPaise(Math.abs(n))}`;

  return (
    <Page>
      <TitleBlock title={tr("Daily hisab")} subtitle={tr("{a}. Count the drawer, check UPI against the bank app, then close the day.", { a: dateLabel })}>
        <input type="date" aria-label={tr("Day")} max={todayIST()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-11 rounded-[10px] border border-line-strong bg-white px-3 text-[15px]" />
      </TitleBlock>
      {day.isLoading && <Loading />}<ErrorNote error={day.error} />
      {d && (
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
            <Section id="s1" title={tr("1. Cash in the drawer")} className="p-5">
              <div className="flex flex-col">
                <div className={row}><span>{tr("Opening cash")}</span><Money paise={d.openingPaise} /></div>
                <div className={row}><span>{tr("Cash received")}</span><Money paise={d.cashInPaise} className="text-ok-bright" /></div>
                {(d.adjustPaise ?? 0) !== 0 && <div className={row}><span>{tr("Your own entries (put in / took out)")}</span><span className="font-mono tabular-nums">{sign(d.adjustPaise ?? 0)}</span></div>}
                <div className={row}><span>{tr("Cash paid out")}</span><span className="font-mono tabular-nums text-bad">− <Money paise={d.cashOutPaise} className="text-bad" /></span></div>
                <div className={`${row} border-b-0 font-bold`}><span>{tr("Should be in the drawer")}</span><Money paise={d.expectedPaise} /></div>
              </div>
              {d.closing ? (
                <p role="status" className="m-0 rounded-xl bg-[#d8f3e1] p-3 text-sm">{tr("Closed: counted")} <Money paise={d.closing.countedPaise} /> {tr("· difference")} <Money paise={d.closing.differencePaise} className={d.closing.differencePaise === 0 ? "" : "font-bold text-bad"} />{d.closing.note ? ` · ${d.closing.note}` : ""}</p>
              ) : can("cash.close") ? (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] items-end gap-3.5">
                  <LField id="counted" label={tr("Cash you counted (₹)")}><input id="counted" inputMode="decimal" value={counted} onChange={(e) => setCounted(e.target.value)} className={FIELD_INPUT} /></LField>
                  <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Difference")}</span><span className={`flex min-h-11 items-center text-xl font-bold tabular-nums ${diff === null ? "text-muted" : diff === 0 ? "text-ok-bright" : "text-bad"}`} aria-live="polite">{diff === null ? "—" : diff === 0 ? tr("Matches") : sign(diff)}</span></div>
                </div>
              ) : <p className="m-0 text-sm text-ink-2">{tr("Not closed yet.")}</p>}
            </Section>
            <CashAdjust date={date} day={d} />
            {dbQ.data && (
              <Section id="s2" title={tr("2. UPI against the bank")} className="p-5">
                <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] items-end gap-3.5">
                  <div className="flex flex-col gap-1"><span className="text-[13px] font-semibold text-ink-2">{tr("Bills paid by UPI")}</span><span className="font-heading text-[28px] font-bold tabular-nums">{formatPaise(upi)}</span><span className="text-[13px] text-muted">{mode("upi").length} {tr("confirmed payments")}</span></div>
                  <LField id="bank" label={tr("Credited in bank app (₹)")}><input id="bank" inputMode="decimal" value={bank} onChange={(e) => setBank(e.target.value)} className={FIELD_INPUT} /></LField>
                </div>
                {bankP !== null && bank !== "" && <div role="status" className={`rounded-xl p-3 text-sm font-semibold ${bankP === upi ? "bg-[#d8f3e1] text-ok" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{bankP === upi ? tr("UPI matches the bank.") : tr("UPI differs from the bank by {a}. Check the UTRs.", { a: formatPaise(Math.abs(bankP - upi)) })}</div>}
              </Section>
            )}
            {expQ.data && (
              <Section id="s3" title={tr("3. Expenses")} className="p-5">
                {expQ.data.expenses.map((x) => <div key={x.id} className={row}><span className="flex flex-col"><span className="font-semibold">{x.category?.name ?? "—"}</span><span className="text-[13px] text-muted">{[x.paidTo, x.note].filter(Boolean).join(" · ")} · {x.paidFrom}</span></span><Money paise={x.amountPaise} /></div>)}
                {expQ.data.expenses.length === 0 && <p className="m-0 text-sm text-ink-2">{tr("No expenses on this day.")}</p>}
                <div className="flex justify-between font-bold"><span>{tr("Total expenses")}</span><Money paise={expQ.data.totalPaise} /></div>
              </Section>
            )}
            {needNote && (
              <section className="flex flex-col gap-2.5 rounded-2xl border border-[#f4c9c3] bg-[#fde0dc] p-5">
                <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal text-[#9b1c1c]">{diff! < 0 ? tr("Cash is short by {a}. Say why.", { a: formatPaise(Math.abs(diff!)) }) : tr("Cash is over by {a}. Say why.", { a: formatPaise(Math.abs(diff!)) })}</h2>
                <label htmlFor="why" className="text-[13px] font-semibold text-ink-2">{tr("Note (required to close)")}</label>
                <textarea id="why" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("e.g. Gave ₹150 change, slip not written")} className={FIELD_TEXTAREA} />
                <span className="text-[13px] text-ink-2">{tr("The note and the difference are saved with this day’s hisab.")}</span>
              </section>
            )}
          </div>
          <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px] shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]">
              <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("This day in one line")}</h2>
              {dbQ.data && <div className="flex flex-col gap-0.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Collected")}</span><span className="font-heading text-[32px] font-bold tabular-nums text-ok-bright">{formatPaise(tot(confirmed))}</span><span className="text-[13px] text-muted">{tr("UPI")} {formatPaise(upi)} {tr("· cash")} {formatPaise(tot(mode("cash")))}</span></div>}
              {dbQ.data && <div className="flex justify-between gap-3 text-[15px]"><span>{tr("Billed")}</span><span className="font-semibold tabular-nums">{formatPaise(billed)}</span></div>}
              {expQ.data && <div className="flex justify-between gap-3 text-[15px]"><span>{tr("Expenses")}</span><span className="font-semibold tabular-nums">{formatPaise(expQ.data.totalPaise)}</span></div>}
              {!d.closing && can("cash.close") && <Btn disabled={close.isPending || counted === "" || needNote} onClick={() => close.mutate()}>{tr("Close day")}</Btn>}
              <ErrorNote error={close.error} />
              {!d.closing && can("cash.close") && (counted === "" || needNote) && <span className="text-[13px] text-muted">{counted === "" ? tr("Count the drawer first.") : tr("Add a note to close.")}</span>}
            </section>
          </aside>
        </div>
      )}
      <CashBookSection onPick={(d) => { setDate(d); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      <p className={FOOT_NOTE}>{tr("After closing, the figures for the day are saved with the count and the note.")}</p>
    </Page>
  );
}
