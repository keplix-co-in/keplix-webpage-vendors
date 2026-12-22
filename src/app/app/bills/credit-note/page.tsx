"use client";
import { useT, tk, usePrintInEnglish } from "@/lib/i18n";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CreditNoteDoc } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { billNo, fmtDay, waLink } from "@/lib/moneyUi";

const REASONS = [["wrong_amount", tk("Wrong amount charged")], ["returned", tk("Customer returned the part or work")], ["duplicate", tk("Duplicate bill")]] as const;
const MODES = [["upi", tk("Refund by UPI to the customer")], ["cash", tk("Give cash back")], ["udhaar", tk("Adjust in udhaar (reduce what they owe)")]] as const;
const G = "grid-cols-[minmax(0,2fr)_minmax(0,.8fr)_minmax(0,.9fr)_minmax(0,1fr)]";

function CreditNote() {
  const tr = useT(); usePrintInEnglish();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const start = useSearchParams().get("bill") ?? "";
  const allowed = can("bills.create"); const owner = can("bills.cancel");
  const bills = useQuery({ queryKey: ["bills", "all"], queryFn: () => api.bills(), enabled: allowed });
  const [picked, setPicked] = useState(start); const billId = picked || start || bills.data?.[0]?.id || "";
  const bq = useQuery({ queryKey: ["bill", billId], queryFn: () => api.bill(billId), enabled: allowed && !!billId });
  const [reason, setReason] = useState<(typeof REASONS)[number][0]>("wrong_amount"); const [mode, setMode] = useState<"upi" | "cash" | "udhaar">("upi"); const [utr, setUtr] = useState(""); const [credit, setCredit] = useState<Record<string, string>>({}); const [made, setMade] = useState<CreditNoteDoc | null>(null);
  const make = useMutation({
    mutationFn: () => api.createCreditNote({ billId, reason, mode, utr: utr || undefined, lines: Object.entries(credit).map(([lineId, v]) => ({ lineId, creditPaise: rupeesToPaise(v) ?? 0 })).filter((l) => l.creditPaise > 0) }),
    onSuccess: (n) => { setMade(n); for (const k of ["bill", "bills", "payments", "udhaar"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  if (!allowed) return <Page><NoAccess need={tr("Credit note")} role={me?.role.name} person={me?.user.name} /></Page>;
  const b = bq.data; const lines = (b?.lines ?? []).filter((l): l is typeof l & { id: string; totalPaise: number } => !!l.id && typeof l.totalPaise === "number");
  const sel = lines.map((l) => { const c = rupeesToPaise(credit[l.id] ?? "") ?? 0; const tax = l.totalPaise > 0 ? Math.round((l.taxPaise ?? 0) * Math.min(c, l.totalPaise) / l.totalPaise) : 0; return { l, c, tax }; });
  const taxable = sel.reduce((s, x) => s + x.c, 0); const tax = sel.reduce((s, x) => s + x.tax, 0); const total = taxable + tax;
  const cg = Math.floor(tax / 2); const over = sel.some((x) => x.c > x.l.totalPaise);
  return (
    <Page>
      <TitleBlock title={tr("Credit note")} subtitle={tr("Cancel or reduce a bill. The GST on the credited part is taken back, and the money goes back the way you choose.")}><ALink href={b ? `/app/bills/${b.id}` : "/app/bills"}>{tr("Back to bill")}</ALink></TitleBlock>
      {made && (
        <div role="status" className="flex flex-col gap-2 rounded-xl bg-[#d8f3e1] px-4 py-3 text-[#135c32]">
          <b>{made.status === "created" ? tr("Created") : tr("Sent to the owner to approve")} · {made.no}</b>
          <span className="text-sm">{tr("Against invoice")} {b ? billNo(b.number, b.issuedAt, b.invoiceNo) : ""} · {formatPaise(made.totalPaise)} {made.mode === "udhaar" ? tr("taken off what they owe") : tr("refunded by {a}", { a: made.mode.toUpperCase() })} {tr("to")} {made.customerName}{b ? tr(" · bill now {a}", { a: formatPaise(b.totalPaise - (made.status === "created" ? made.totalPaise : 0)) }) : ""}</span>
          <span className="flex gap-3 text-sm font-semibold"><button type="button" className="font-semibold underline" onClick={() => window.print()}>{tr("Print credit note")}</button>{b?.customer?.phone && <a href={waLink(b.customer.phone, `Credit note ${made.no} for ${formatPaise(made.totalPaise)} against invoice ${billNo(b.number, b.issuedAt, b.invoiceNo)}.`)} target="_blank" rel="noreferrer">{tr("Send on WhatsApp")}</a>}</span>
        </div>
      )}
      {(bills.isLoading || bq.isLoading) && <Loading />}<ErrorNote error={bq.error ?? make.error} />
      <div className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <FormSection title={tr("1. Which bill?")}>
            <div className="flex flex-col gap-1.5"><label htmlFor="cn-bill" className={FIELD_LABEL}>{tr("Invoice number")}</label><select id="cn-bill" value={billId} onChange={(e) => { setPicked(e.target.value); setCredit({}); setMade(null); }} className={FIELD_INPUT}>{(bills.data ?? []).filter((x) => x.status === "issued").map((x) => <option key={x.id} value={x.id}>{billNo(x.number, x.issuedAt, x.invoiceNo)} · {x.customer?.name}</option>)}</select>
              {b && <span className={HINT}>{b.customer?.name} · {[b.job?.vehicle?.make, b.job?.vehicle?.model].filter(Boolean).join(" ")} · {formatPaise(b.totalPaise)}{b.payments?.[0] ? tr(" · paid by {a} on {b}", { a: b.payments[0].method.toUpperCase(), b: fmtDay((b.payments[0].createdAt ?? "").slice(0, 10)) }) : ""}.</span>}</div>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Why?")}</span>{REASONS.map(([v, l]) => <label key={v} className="flex items-center gap-2 text-[15px]"><input type="radio" name="cn-reason" checked={reason === v} onChange={() => setReason(v)} className="size-4" />{tr(l)}</label>)}<span className={HINT}>{tr("Shown on the credit note and in the audit log.")}</span></div>
          </FormSection>
          <FormSection title={tr("2. What to credit?")} hint={tr("Tick the lines")}>
            <TableShell label={tr("Lines to credit")} minW={560}>
              <div role="row" className={`${TABLE_HEAD} ${G}`}><span role="columnheader">{tr("Line")}</span><span role="columnheader">{tr("HSN / SAC")}</span><span role="columnheader" className="text-right">{tr("Billed")}</span><span role="columnheader" className="text-right">{tr("Credit")}</span></div>
              {lines.map((l) => <div role="row" key={l.id} className={`${TABLE_ROW} ${G}`}><span role="cell" className="font-semibold">{l.name}</span><span role="cell" className="font-mono text-sm">{l.hsn ?? "—"}</span><span role="cell" className="text-right tabular-nums">{formatPaise(l.totalPaise)}</span><span role="cell" className="flex justify-end"><input aria-label={tr("Credit for {a}", { a: l.name })} inputMode="decimal" value={credit[l.id] ?? ""} placeholder="0" onChange={(e) => setCredit({ ...credit, [l.id]: e.target.value })} className="h-9 w-24 rounded-[10px] border border-line-strong px-2 text-right text-sm" /></span></div>)}
            </TableShell>
            <span className={HINT}>{tr("A part line can be credited in full or by quantity. Here the customer was charged for skimming both discs but only one was done, so the skimming line is credited.")}</span>
          </FormSection>
          <FormSection title={tr("3. Where does the money go?")}>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Refund mode")}</span>{MODES.map(([v, l]) => <label key={v} className="flex items-center gap-2 text-[15px]"><input type="radio" name="cn-mode" checked={mode === v} onChange={() => setMode(v)} className="size-4" />{tr(l)}</label>)}</div>
            {mode === "upi" && <div className="flex max-w-sm flex-col gap-1.5"><label htmlFor="cn-utr" className={FIELD_LABEL}>{tr("UTR of the refund (after you send it)")}</label><input id="cn-utr" inputMode="numeric" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono`} /><span className={HINT}>{tr("Optional now. Add it later from Payments.")}</span></div>}
          </FormSection>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={btnClass("primary")} disabled={make.isPending || total <= 0 || over} onClick={() => make.mutate()}>{owner ? tr("Create credit note") : tr("Ask owner to approve")}</button>
            {!owner && <span className="text-sm text-ink-2">{tr("Managers cannot cancel a bill alone. Send this to the owner to approve.")}</span>}
          </div>
        </div>
        <aside className={FORM_ASIDE}>
          <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("GST reversal")}</h2>
            {([[tr("Credited value"), taxable], ...(b?.interstate ? [[tr("IGST reversed"), tax] as const] : [[tr("CGST reversed"), cg] as const, [tr("SGST reversed"), tax - cg] as const])] as (readonly [string, number])[]).map(([k, v]) => <div key={k} className="flex justify-between text-[15px]"><span>{k}</span><span className="tabular-nums">{formatPaise(v)}</span></div>)}
            <div className="flex justify-between border-t border-line pt-2.5 text-lg font-bold"><span>{tr("Total credit")}</span><span className="tabular-nums">{formatPaise(total)}</span></div>
            <div className="flex justify-between text-sm text-ink-2"><span>{tr("Invoice before")}</span><span className="tabular-nums">{formatPaise(b?.totalPaise ?? 0)}</span></div>
            <div className="flex justify-between text-sm text-ink-2"><span>{tr("Invoice after credit")}</span><span className="tabular-nums">{formatPaise((b?.totalPaise ?? 0) - total)}</span></div>
            <span className={HINT}>{tr("Credit note number is given when you create it. It is filed in the GST report for this month.")}</span></section>
          <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("Who can do this")}</h2><span className="text-sm">{tr("Owner creates it directly. Manager prepares it and the owner approves. Accountant and Mechanic have no access here.")}</span></section>
        </aside>
      </div>
    </Page>
  );
}
export default function CreditNotePage() { return <Suspense fallback={<Loading />}><CreditNote /></Suspense>; }
