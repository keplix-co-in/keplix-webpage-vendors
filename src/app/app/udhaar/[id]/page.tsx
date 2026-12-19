"use client";
import { useT } from "@/lib/i18n";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, FIELD_INPUT, FIELD_LABEL, HINT, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import type { PayMethod } from "@/lib/api";
import { fmtDate, todayIST } from "@/lib/dates";
import { billNo, waLink } from "@/lib/moneyUi";
import { callablePhone, showPhone } from "@/lib/phone";

const GRID = "grid-cols-[90px_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]";
const card = "flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]";
const h2 = "m-0 font-sans text-[17px] font-[650] tracking-normal";
const day = (iso: string) => fmtDate(iso).replace(/ \d{4}$/, "");

export default function Ledger({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("udhaar.view"); const ownerMoney = can("bills.cancel"); const owner = can("roles.manage"); const manage = can("udhaar.manage");
  const q = useQuery({ queryKey: ["udhaar", "ledger", id], queryFn: () => api.udhaarLedger(id), enabled: allowed });
  const [date, setDate] = useState(""); const [lim, setLim] = useState<string | null>(null);
  const [form, setForm] = useState<null | "pay" | "opening" | "writeoff">(null);
  const [amt, setAmt] = useState(""); const [method, setMethod] = useState<PayMethod>("cash"); const [utr, setUtr] = useState(""); const [why, setWhy] = useState(""); const [when, setWhen] = useState("");
  const closeForm = () => { setForm(null); setAmt(""); setUtr(""); setWhy(""); setWhen(""); };
  const refresh = () => qc.invalidateQueries({ queryKey: ["udhaar"] });
  const remind = useMutation({ mutationFn: () => api.udhaarRemind(id, "whatsapp"), onSuccess: refresh });
  const money = rupeesToPaise(amt);
  const done = { onSuccess: () => { closeForm(); void refresh(); for (const k of ["bills", "bill", "payments", "customers", "today"]) void qc.invalidateQueries({ queryKey: [k] }); } };
  const pay = useMutation({ mutationFn: () => api.udhaarPay(id, { amountPaise: money ?? 0, method, utr: method === "upi" && utr ? utr : undefined }), ...done });
  const opening = useMutation({ mutationFn: () => api.udhaarOpening(id, { amountPaise: money ?? 0, date: when || undefined, note: why || undefined }), ...done });
  const writeOff = useMutation({ mutationFn: () => api.udhaarWriteOff(id, { amountPaise: money ?? 0, reason: why }), ...done });
  const promise = useMutation({ mutationFn: () => api.udhaarPromise(id, date), onSuccess: refresh });
  const limit = useMutation({ mutationFn: (p: number) => api.udhaarLimit(id, p), onSuccess: refresh });
  if (!allowed) return <Page><NoAccess need={tr("View udhaar")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const d = q.data;
  if (!d) return <ErrorNote error={q.error ?? new Error(tr("Not found"))} />;
  const car = [d.vehicle?.make, d.vehicle?.model].filter(Boolean).join(" ");
  const stmt = `Namaste ${d.customer.name}, your statement from ${me?.garage.name ?? tr("the garage")}: ${formatPaise(d.balancePaise)} is pending. ${me?.garage.upiId ? tr("Pay by UPI to {a}. ", { a: me.garage.upiId }) : ""}Thank you.`;
  const daysTo = d.promise ? Math.round((Date.parse(`${d.promise.date}T00:00:00Z`) - Date.parse(`${todayIST()}T00:00:00Z`)) / 86400000) : 0;
  const ico = (p: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p} /></svg>;
  const chan = (c?: string) => (c === "call" ? tr("Phone call") : tr("Sent"));
  return (
    <Page>
      <TitleBlock title={tr("{a}: udhaar ledger", { a: d.customer.name })} subtitle={tr("Every bill and payment, with a running balance. Send this as a statement when you need to talk about it.")}><ALink href="/app/udhaar">{ico("M15 6l-6 6 6 6")}{tr("All udhaar")}</ALink></TitleBlock>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <section className={`${card} gap-4`}>
            <div className="flex flex-col gap-0.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Owes you")}</span><span className="font-heading text-[40px] font-bold leading-none tracking-[-0.02em] tabular-nums text-bad">{formatPaise(d.balancePaise)}</span><span className="text-sm text-ink-2">{d.balancePaise > 0 ? tr("Oldest amount is {a} days old · ", { a: d.ageDays }) : ""}{d.openingPaise ? tr("{a} is an old balance · ", { a: formatPaise(d.openingPaise) }) : ""}{tr("limit")} {formatPaise(d.limitPaise)} ({d.limitUsedPct}{tr("% used)")}{d.pendingPaise ? tr(" · {a} waiting for check", { a: formatPaise(d.pendingPaise) }) : ""}</span></div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-3">
              {d.vehicle ? <div className="flex flex-wrap items-center gap-3"><Plate plate={d.vehicle.plate} /><span className="text-sm text-ink-2">{car}</span></div> : <span />}
              {callablePhone(d.customer.phone) && <span className="inline-flex items-center gap-1.5 text-sm font-semibold">{ico("M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z")}{showPhone(d.customer.phone)}</span>}
            </div>
          </section>
          <TableShell label={tr("Ledger")} minW={640}>
            <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">{tr("Date")}</span><span role="columnheader">{tr("Bill or payment")}</span><span role="columnheader" className="text-right">{tr("Debit")}</span><span role="columnheader" className="text-right">{tr("Credit")}</span><span role="columnheader" className="text-right">{tr("Balance")}</span></div>
            {d.entries.map((e) => (
              <div role="row" key={`${e.kind}${e.id}`} className={`${TABLE_ROW} ${GRID}`}>
                <span role="cell" className="text-ink-2">{day(e.at)}</span>
                <span role="cell" className="flex flex-col"><span><span className="font-mono text-[13px] font-semibold">{e.kind === "bill" ? <Link href={`/app/bills/${e.id}`} className="no-underline">{billNo(Number(e.ref), e.at, e.invoiceNo)}</Link> : e.ref}</span> {e.what}</span><span className="text-[13px] text-muted">{e.note}</span></span>
                <span role="cell" className="text-right tabular-nums">{e.debitPaise ? formatPaise(e.debitPaise) : ""}</span>
                <span role="cell" className="text-right tabular-nums text-ok-bright">{e.creditPaise ? formatPaise(e.creditPaise) : ""}</span>
                <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(e.balancePaise)}</span>
              </div>
            ))}
            {d.entries.length === 0 && <div className="px-4 py-8 text-center text-ink-2">{tr("No bills yet.")}</div>}
          </TableShell>
          <section className={card}>
            <h2 className={h2}>{tr("Reminders sent")}</h2>
            {d.reminders.length === 0 && <span className="text-sm text-ink-2">{tr("No reminders yet.")}</span>}
            {d.reminders.map((r, i) => <div key={i} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-2.5 text-sm first:border-t-0 first:pt-0"><span className="w-14 text-ink-2">{day(r.at)}</span><span className="flex-1">{r.channel === "call" ? (r.note ?? tr("Phone call")) : tr("WhatsApp reminder, {a}", { a: formatPaise(d.balancePaise) })}</span><span className="font-semibold" style={{ color: r.channel === "call" ? "#1d3f99" : "#3b362f" }}>{chan(r.channel)}</span></div>)}
          </section>
        </div>
        <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <section className={card}>
            <h2 className={h2}>{tr("Actions")}</h2>
            <a target="_blank" rel="noreferrer" href={waLink(d.customer.phone, stmt)} onClick={() => manage && remind.mutate()} className={btnClass("primary")}>{ico("M4 20l1.5-4A8 8 0 1 1 9 19z")}{tr("Send statement on WhatsApp")}</a>
            {can("payments.record") && d.balancePaise > 0 && <button type="button" className={btnClass("secondary")} onClick={() => { closeForm(); setForm("pay"); }}>{ico("M3 7h18v10H3zM12 10v4")}{tr("Receive money")}</button>}
            {ownerMoney && <button type="button" className={btnClass("secondary")} onClick={() => { closeForm(); setForm("opening"); }}>{ico("M12 5v14M5 12h14")}{tr("Add old balance")}</button>}
            {ownerMoney && d.balancePaise > 0 && <button type="button" className={btnClass("secondary")} onClick={() => { closeForm(); setForm("writeoff"); }}>{ico("M6 6l12 12M18 6L6 18")}{tr("Write off")}</button>}
            {manage && <button type="button" className={btnClass("secondary")} disabled={remind.isPending} onClick={() => remind.mutate()}>{ico("M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0")}{remind.isSuccess ? tr("Reminder logged") : tr("Send reminder now")}</button>}
            {form && (
              <form className="flex flex-col gap-2.5 rounded-xl border border-line bg-[#faf8f3] p-3" onSubmit={(e) => { e.preventDefault(); (form === "pay" ? pay : form === "opening" ? opening : writeOff).mutate(); }}>
                <h3 className="m-0 font-sans text-[15px] font-[650]">{form === "pay" ? tr("Receive money") : form === "opening" ? tr("Add old balance") : tr("Write off udhaar")}</h3>
                <span className={HINT}>{form === "pay" ? tr("It goes to the oldest bill first, then the old balance. You cannot take more than they owe.") : form === "opening" ? tr("What this customer already owed you before you started using this app.") : tr("Use this only when the money will never come. It is counted as a loss, not as income.")}</span>
                <label htmlFor="u-amt" className={FIELD_LABEL}>{tr("Amount (₹)")}</label>
                <input id="u-amt" required inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} />
                {form === "pay" && <>
                  <label htmlFor="u-method" className={FIELD_LABEL}>{tr("How did they pay?")}</label>
                  <select id="u-method" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)} className={FIELD_INPUT}><option value="cash">{tr("Cash")}</option>{can("payments.confirm") && <><option value="upi">{tr("UPI")}</option><option value="card">{tr("Card")}</option><option value="bank">{tr("Bank transfer")}</option></>}</select>
                  {method === "upi" && <><label htmlFor="u-utr" className={FIELD_LABEL}>{tr("UTR (12 digits, optional)")}</label><input id="u-utr" inputMode="numeric" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value)} className={FIELD_INPUT} /></>}
                </>}
                {form === "opening" && <><label htmlFor="u-when" className={FIELD_LABEL}>{tr("Since (date, optional)")}</label><input id="u-when" type="date" max={todayIST()} value={when} onChange={(e) => setWhen(e.target.value)} className={FIELD_INPUT} /></>}
                {form !== "pay" && <><label htmlFor="u-why" className={FIELD_LABEL}>{form === "writeoff" ? tr("Why (required)") : tr("Note (optional)")}</label><input id="u-why" required={form === "writeoff"} minLength={form === "writeoff" ? 3 : undefined} value={why} onChange={(e) => setWhy(e.target.value)} className={FIELD_INPUT} /></>}
                <ErrorNote error={(form === "pay" ? pay : form === "opening" ? opening : writeOff).error} />
                <div className="flex gap-2"><button type="submit" className={btnClass("primary")} disabled={!money || (form === "writeoff" && why.trim().length < 3) || pay.isPending || opening.isPending || writeOff.isPending}>{tr("Save")}</button><button type="button" className={btnClass("secondary")} onClick={closeForm}>{tr("Cancel")}</button></div>
              </form>
            )}
            <span className={HINT}>{tr("The statement is a WhatsApp message with your UPI ID, so they can pay the same minute.")}</span>
          </section>
          <section className={card}>
            <h2 className={h2}>{tr("Promise to pay")}</h2>
            {d.promise ? <div className="flex flex-col gap-0.5"><span className="font-bold">{fmtDate(d.promise.date)}</span><span className="text-sm text-ink-2">{d.promise.note ? `${d.promise.note}. ` : ""}{daysTo >= 0 ? tr("{a} day{b} from today.", { a: daysTo, b: daysTo === 1 ? "" : "s" }) : tr("That date has passed.")}</span></div> : <span className="text-sm text-ink-2">{tr("No promise saved yet.")}</span>}
            {manage && <>
              <div className="flex flex-col gap-1.5"><label htmlFor="promise-date" className={FIELD_LABEL}>{tr("Change date")}</label><input id="promise-date" type="date" min={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} className={FIELD_INPUT} /><span className={HINT}>{tr("Automatic reminders pause until this date.")}</span></div>
              <ErrorNote error={promise.error} />
              <button type="button" className={btnClass("secondary")} disabled={!date || promise.isPending} onClick={() => promise.mutate()}>{ico("M5 12l5 5 9-10")}{tr("Save promise")}</button>
            </>}
          </section>
          <section className={card}>
            <h2 className={h2}>{tr("Credit limit")}</h2>
            <div className="flex flex-col gap-1.5"><label htmlFor="limit" className={FIELD_LABEL}>{tr("Limit for {a}", { a: d.customer.name })}</label>
              <input id="limit" key={d.limitPaise} value={lim ?? `₹${d.limitPaise / 100}`} readOnly={!owner} onChange={(e) => setLim(e.target.value)} onBlur={() => { const p = rupeesToPaise((lim ?? "").replace("₹", "")); if (owner && lim !== null && p !== null && p !== d.limitPaise) limit.mutate(p, { onSuccess: () => setLim(null) }); }} className={FIELD_INPUT} />
              <span className={HINT}>{tr("New bills above this show a warning at the counter.")}</span></div>
            <ErrorNote error={limit.error} />
            {!owner && <span className="text-[13px] font-semibold text-ink-2">{tr("Only the owner can change a limit.")}</span>}
          </section>
        </aside>
      </div>
    </Page>
  );
}
