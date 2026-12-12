"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";
import { fmtDayLong } from "@/lib/moneyUi";

const GRID = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]";
const row = "flex items-baseline justify-between gap-3 text-[15px]";
const tick = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>;
const dayShort = (iso: string) => new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

function Closing() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const date = useSearchParams().get("date") ?? todayIST();
  const allowed = can(["cash.close", "expenses.view"]); const canClose = can("cash.close");
  const q = useQuery({ queryKey: ["cash", "day", date], queryFn: () => api.cashDay(date), enabled: allowed });
  const [counted, setCounted] = useState<string | null>(null); const [bank, setBank] = useState(""); const [note, setNote] = useState("");
  const close = useMutation({ mutationFn: (c: number) => api.closeCash({ date, countedPaise: c, note: note.trim() || undefined }), onSuccess: () => qc.invalidateQueries({ queryKey: ["cash"] }) });
  if (!allowed) return <Page><NoAccess need="Daily closing" phone="Daily closing is for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const d = q.data;
  if (!d) return <ErrorNote error={q.error ?? new Error("Could not load the day")} />;
  const s = d.summary;
  const closed = d.closing;
  const countedP = closed ? closed.countedPaise : counted === null ? d.expectedPaise : rupeesToPaise(counted) ?? 0;
  const diff = countedP - d.expectedPaise;
  const bankP = bank === "" ? null : rupeesToPaise(bank);
  const upiGap = bankP === null || !s ? 0 : bankP - s.upiPaise;
  const mismatch = diff !== 0;
  const needNote = mismatch && !closed && !note.trim();
  const closeNote = mismatch ? "A mismatch needs a note. You can still close the day after writing it." : "Cash and UPI both match. Nothing else needs your attention.";
  return (
    <Page>
      <TitleBlock title="Daily hisab" subtitle={`${fmtDayLong(date)}. Count the drawer, check UPI against the bank app, then close the day.`} />
      <div className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <FormSection title="1. Cash in the drawer">
            <div className="flex flex-col gap-2">
              <div className={row}><span>Opening cash</span><span className="tabular-nums">{formatPaise(d.openingPaise)}</span></div>
              <div className={row}><span>Cash received today ({s?.cashCount ?? 0} bill{s?.cashCount === 1 ? "" : "s"})</span><span className="tabular-nums">{formatPaise(d.cashInPaise)}</span></div>
              <div className={row}><span>Cash expenses today</span><span className="tabular-nums">− {formatPaise(d.cashOutPaise)}</span></div>
              {(d.depositPaise ?? 0) > 0 && <div className={row}><span>Sent to the bank</span><span className="tabular-nums">− {formatPaise(d.depositPaise)}</span></div>}
              <div className={`${row} border-t border-line pt-2 font-bold`}><span>Should be in the drawer</span><span className="tabular-nums">{formatPaise(d.expectedPaise)}</span></div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
              <div className="flex flex-col gap-1.5"><label htmlFor="counted" className={FIELD_LABEL}>Cash you counted (₹)</label><input id="counted" inputMode="numeric" disabled={!!closed || !canClose} value={closed ? String(closed.countedPaise / 100) : counted ?? String(d.expectedPaise / 100)} onChange={(e) => setCounted(e.target.value)} className={FIELD_INPUT} /></div>
              <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Difference</span><span className="flex h-11 items-center text-lg font-bold" style={{ color: mismatch ? "#b42318" : "#15803d" }}>{diff === 0 ? "₹0, matches" : `${diff < 0 ? "− " : "+ "}${formatPaise(Math.abs(diff))} ${diff < 0 ? "short" : "extra"}`}</span></div>
            </div>
          </FormSection>
          <FormSection title="2. UPI against the bank">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
              <div className="flex flex-col gap-0.5"><span className={FIELD_LABEL}>Bills paid by UPI today</span><span className="font-heading text-2xl font-bold tabular-nums">{formatPaise(s?.upiPaise)}</span><span className={HINT}>{s?.upiCount ?? 0} payment{s?.upiCount === 1 ? "" : "s"}, all UTRs confirmed</span></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="bank" className={FIELD_LABEL}>Credited in bank app today (₹)</label><input id="bank" inputMode="numeric" value={bank} placeholder={String((s?.upiPaise ?? 0) / 100)} onChange={(e) => setBank(e.target.value)} className={FIELD_INPUT} /></div>
            </div>
            <div className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${upiGap === 0 ? "bg-[#d8f3e1] text-[#135c32]" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{upiGap === 0 ? tick : null}<span>{upiGap === 0 ? "UPI matches the bank." : `UPI is off by ${formatPaise(Math.abs(upiGap))}. Check the bank app again.`}{(s?.pendingUtrCount ?? 0) > 0 ? ` ${s!.pendingUtrCount} UTR${s!.pendingUtrCount === 1 ? " is" : "s are"} still waiting to be checked: not in today’s total.` : ""}</span></div>
          </FormSection>
          <FormSection title="3. Expenses today">
            <div className="flex items-center justify-between"><span className={HINT}>Everything that left the garage today.</span>{can("expenses.create") && <Link href="/app/expenses/new" className="text-sm font-semibold">Add expense</Link>}</div>
            {(d.expenses ?? []).map((x) => <div key={x.id} className={`${row} border-t border-[#f0ece4] pt-2`}><span className="flex flex-col"><span className="font-semibold">{x.note || x.category}</span><span className="text-[13px] text-muted">{x.category} · {x.paidFrom}</span></span><span className="tabular-nums">{formatPaise(x.amountPaise)}</span></div>)}
            {(d.expenses ?? []).length === 0 && <span className="text-sm text-ink-2">No expenses today.</span>}
            <div className={`${row} border-t border-line pt-2 font-bold`}><span>Total expenses</span><span className="tabular-nums">{formatPaise(s?.expensesPaise)}</span></div>
          </FormSection>
          {mismatch && !closed && (
            <FormSection title={`Cash is ${diff < 0 ? "short" : "over"} by ${formatPaise(Math.abs(diff))}. Say why.`}>
              <label htmlFor="why" className={FIELD_LABEL}>Note (required to close)</label>
              <textarea id="why" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Gave ₹150 change to the tea boy, slip not written" className="w-full box-border resize-y rounded-[10px] border border-line-strong bg-white px-3 py-2.5 text-base" />
              <span className={HINT}>The note and the difference are saved with today’s hisab. The owner sees every mismatch.</span>
            </FormSection>
          )}
        </div>
        <aside className={FORM_ASIDE}>
          <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]">
            <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Today in one line</h2>
            <div className="flex flex-col"><span className={FIELD_LABEL}>Collected</span><span className="font-heading text-[32px] font-bold tabular-nums text-ok-bright">{formatPaise(s?.collectedPaise)}</span><span className={HINT}>UPI {formatPaise(s?.upiPaise)} · cash {formatPaise(d.cashInPaise)}</span></div>
            <div className="flex flex-col gap-1.5 border-t border-line pt-3"><div className={row}><span>Billed today</span><span className="tabular-nums">{formatPaise(s?.billedPaise)}</span></div><div className={row}><span>Added to udhaar</span><span className="tabular-nums">{formatPaise(s?.udhaarAddedPaise)}</span></div><div className={row}><span>Expenses</span><span className="tabular-nums">{formatPaise(s?.expensesPaise)}</span></div></div>
            <ErrorNote error={close.error} />
            {closed ? <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#d8f3e1] px-3 py-2.5 font-semibold text-[#135c32]">{tick}Day closed{closed.closedByName ? ` by ${closed.closedByName}` : ""}</span>
              : canClose ? (needNote ? <span className="inline-flex min-h-11 cursor-not-allowed items-center justify-center rounded-xl border border-line bg-[#f2efe8] px-4 text-[15px] font-semibold text-muted">Close day: add a note first</span>
                : <button type="button" className={btnClass("primary")} disabled={close.isPending} onClick={() => close.mutate(countedP)}>{tick}Close day</button>) : <span className={HINT}>Only people who can close the day see this button.</span>}
            {!closed && <span className={HINT}>{closeNote}</span>}
          </section>
          <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Who closed</h2><span className="text-sm leading-snug text-ink-2">{closed?.closedByName ?? me?.user.name} {closed ? "closed" : "will close"} {date === todayIST() ? "today" : fmtDayLong(date)}. After closing, that day’s expenses cannot be deleted. Corrections show as new entries.</span></section>
        </aside>
      </div>
      <section className="flex flex-col gap-3" aria-labelledby="past-h">
        <h2 id="past-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Past days</h2>
        <TableShell label="Past days" minW={720}>
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Day</span><span role="columnheader" className="text-right">Collected</span><span role="columnheader">Closed by</span><span role="columnheader">Difference</span><span role="columnheader">Note</span></div>
          {(d.recent ?? []).map((r) => (
            <div role="row" key={r.date} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
              <span role="cell">{dayShort(r.date)}</span><span role="cell" className="text-right tabular-nums">{formatPaise(r.collectedPaise)}</span><span role="cell">{r.closedByName ?? "—"}</span>
              <span role="cell"><span className="inline-block rounded-full px-2.5 py-[3px] text-xs font-[650]" style={r.differencePaise === 0 ? { background: "#d8f3e1", color: "#135c32" } : { background: "#fdf0c8", color: "#7a4b05" }}>{r.differencePaise === 0 ? "Matched" : `${r.differencePaise < 0 ? "− " : "+ "}${formatPaise(Math.abs(r.differencePaise))}`}</span></span>
              <span role="cell" className="text-sm text-ink-2">{r.note ?? ""}</span>
            </div>
          ))}
          {(d.recent ?? []).length === 0 && <div className="px-4 py-8 text-center text-ink-2">No closed days yet.</div>}
        </TableShell>
      </section>
    </Page>
  );
}
export default function ClosingPage() { return <Suspense fallback={<Loading />}><Closing /></Suspense>; }
