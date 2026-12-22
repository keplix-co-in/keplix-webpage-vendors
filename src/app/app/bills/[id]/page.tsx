"use client";
import { useT, usePrintInEnglish } from "@/lib/i18n";
import { use, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { RecordPaymentPanel } from "@/components/finance/RecordPaymentPanel";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import qrcode from "qrcode-generator";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Btn, Chip, FIELD_INPUT, LField, NoAccess, Page, TitleBlock, btnClass, type Tone } from "@/components/work";
import { fmtDate, fmtTime } from "@/lib/dates";
import { formatPlate } from "@/lib/plate";
import { amountInWords, billNo, docTitle, shownPhone } from "@/lib/moneyUi";

const STATES: Record<string, string> = { "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "19": "West Bengal", "23": "Madhya Pradesh", "24": "Gujarat", "27": "Maharashtra", "29": "Karnataka", "32": "Kerala", "33": "Tamil Nadu", "36": "Telangana" };
const COLS = "grid-cols-[minmax(0,2.4fr)_70px_44px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,.9fr)]";
const head = "px-3 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2";
const cell = "px-3 py-2.5 text-[15px]";
const money2 = (p: number | null | undefined) => formatPaise(p, { decimals: true });

function UpiQr({ uri }: { uri: string }) {
  const tr = useT();
  const svg = useMemo(() => { const q = qrcode(0, "M"); q.addData(uri); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }, [uri]);
  return <div role="img" aria-label={tr("UPI QR code for this bill")} className="size-24 flex-none rounded-lg border border-line bg-white p-1.5 [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export default function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT(); usePrintInEnglish();
  const { id } = use(params);
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can("bills.view");
  const q = useQuery({ queryKey: ["bill", id], queryFn: () => api.bill(id), enabled: allowed });
  const upi = useQuery({ queryKey: ["bill-upi", id], queryFn: () => api.billUpi(id), enabled: allowed && !!me?.garage.upiId && q.data?.status === "issued" && (q.data?.balancePaise ?? 0) > 0, retry: false });
  const [reason, setReason] = useState("");
  const [panel, setPanel] = useState(useSearchParams().get("pay") === "1"); // ?pay=1 opens Record payment (from the bills list, udhaar and Today)
  const [reverseId, setReverseId] = useState<string | null>(null); const [why, setWhy] = useState("");
  const reverse = useMutation({ mutationFn: () => api.reversePayment(reverseId ?? "", why), onSuccess: () => { setReverseId(null); setWhy(""); for (const k of ["bill", "bills", "payments", "udhaar", "today", "cash"]) void qc.invalidateQueries({ queryKey: [k] }); } });
  const cancel = useMutation({ mutationFn: () => api.cancelBill(id, reason), onSuccess: () => { for (const k of ["bill", "bills", "payments", "udhaar"]) void qc.invalidateQueries({ queryKey: [k] }); } });
  if (!allowed) return <Page><NoAccess need={tr("View bills")} phone={tr("Bills are for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles.")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const b = q.data;
  if (!b) return <ErrorNote error={q.error ?? new Error(tr("Not found"))} />;
  const g = me?.garage;
  const title = docTitle(b.gstType ?? g?.gstType ?? "regular");
  const bal = b.balancePaise; const open = b.status === "issued"; const paid = open && bal <= 0;
  const st: [string, Tone] = !open ? [tr("Cancelled"), "received"] : paid ? [tr("Paid"), "done"] : b.paidPaise > 0 ? [tr("Part paid"), "estimate"] : [tr("Unpaid"), "estimate"];
  const no = billNo(b.number, b.issuedAt, b.invoiceNo);
  const v = b.job?.vehicle as { plate?: string; make?: string | null; model?: string | null; fuel?: string | null; odometerKm?: number | null } | undefined;
  const car = [v?.make, v?.model].filter(Boolean).join(" ");
  const lastPay = [...(b.payments ?? [])].reverse().find((p) => p.status === "confirmed") as (typeof b.payments extends (infer P)[] | undefined ? P : never) & { confirmedByName?: string | null } | undefined;
  const state = g?.gstin ? STATES[g.gstin.slice(0, 2)] : undefined;
  const waText = tr("Hi {a}, your bill {b} of {c} is ready. Pay here: {d}", { a: b.customer?.name ?? "", b: no, c: formatPaise(bal), d: b.payUrl ?? "" });
  const roleKey = me?.role.key;
  const taxLabel = (b.lines ?? []).find((l) => (l.gstRate ?? 0) > 0)?.gstRate;
  const icon = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  return (
    <Page>
      <TitleBlock title={`${title} ${no}`} subtitle={`${b.customer?.name ?? tr("Customer")}${car ? ` · ${car}` : ""} · ${tr("made {a}. This is what the customer gets.", { a: fmtDate(b.issuedAt) })}`}>
        <ALink href="/app/bills">{icon("M15 6l-6 6 6 6")}{tr("All bills")}</ALink>
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_560px]">
          <article aria-label={`${title} ${no}`} className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <span className="font-heading text-[22px] font-bold">{g?.name ?? tr("Garage")}</span>
                {(g?.address || g?.city) && <span className="text-sm text-ink-2">{g?.address ?? g?.city}</span>}
                {g?.gstin && <span className="text-sm text-ink-2">{tr("GSTIN")} <span className="font-mono font-semibold">{g.gstin}</span>{g.gstType ? ` · ${g.gstType[0]!.toUpperCase()}${g.gstType.slice(1)}` : ""}</span>}
                {g?.upiId && <span className="text-sm text-ink-2">{tr("UPI {a}", { a: g.upiId })}</span>}
              </div>
              <div className="flex flex-col gap-1 sm:text-right">
                <span className="text-xs font-bold tracking-[.1em] text-ink-2">{title.toUpperCase()}{open ? "" : tr(" · CANCELLED")}</span>
                <span className="font-mono text-base font-semibold">{no}</span>
                <span className="text-sm text-ink-2">{tr("Date {a}", { a: fmtDate(b.issuedAt) })}</span>
                {b.job && <Link href={`/app/jobs/${b.job.id}`} className="text-sm">{tr("Job J-{a}", { a: b.job.number })}</Link>}
              </div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 border-y border-line py-4">
              <div className="flex flex-col gap-0.5"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{tr("Bill to")}</span><span className="text-base font-semibold">{b.customer ? <Link href={`/app/customers/${b.customer.id}`} className="no-underline">{b.customer.name}</Link> : "—"}</span>{b.buyerName && b.buyerName !== b.customer?.name && <span className="text-sm text-ink-2">{b.buyerName}</span>}{b.gstin && <span className="text-sm text-ink-2">{tr("GSTIN")} <span className="font-mono">{b.gstin}</span></span>}{shownPhone(b.customer?.phone) && <span className="text-sm text-ink-2">{b.customer?.phone}</span>}{state && g?.gstin && <span className="text-sm text-ink-2">{tr("Place of supply: {a} ({b})", { a: state, b: g.gstin.slice(0, 2) })}</span>}</div>
              {v?.plate && <div className="flex flex-col gap-0.5"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{tr("Vehicle")}</span><span className="font-mono text-base font-semibold">{formatPlate(v.plate)}</span><span className="text-sm text-ink-2">{[car, v.fuel, v.odometerKm ? `${v.odometerKm.toLocaleString("en-IN")} km` : null].filter(Boolean).join(" · ")}</span></div>}
            </div>
            <div role="table" aria-label={tr("Invoice lines")} className="overflow-x-auto">
              <div className="min-w-[560px]">
                <div role="row" className={`grid bg-[#f2efe8] ${COLS}`}><span role="columnheader" className={head}>{tr("Description")}</span><span role="columnheader" className={head}>{tr("HSN / SAC")}</span><span role="columnheader" className={head}>{tr("Qty")}</span><span role="columnheader" className={`${head} text-right`}>{tr("Rate")}</span><span role="columnheader" className={`${head} text-right`}>{tr("Taxable")}</span><span role="columnheader" className={`${head} text-right`}>{tr("GST")}{taxLabel ? ` ${taxLabel}%` : ""}</span></div>
                {b.lines?.map((l, i) => (
                  <div role="row" key={i} className={`grid border-t border-[#f0ece4] ${COLS}`}><span role="cell" className={cell}>{l.name}</span><span role="cell" className={`${cell} font-mono text-sm`}>{(l as { hsn?: string | null }).hsn ?? "—"}</span><span role="cell" className={`${cell} tabular-nums`}>{l.qty}</span><span role="cell" className={`${cell} text-right tabular-nums`}>{money2(l.unitPaise)}</span><span role="cell" className={`${cell} text-right tabular-nums`}>{money2(l.totalPaise)}</span><span role="cell" className={`${cell} text-right tabular-nums`}>{money2(l.taxPaise)}</span></div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex min-w-[240px] flex-1 flex-col gap-3.5">
                {upi.data && (
                  <div className="flex items-center gap-3.5"><UpiQr uri={upi.data.upiUri} /><div className="flex flex-col gap-0.5"><span className="text-sm font-bold">{tr("Pay by UPI")}</span><span className="text-[13px] text-ink-2">{tr("Scan with any UPI app")}</span>{g?.upiId && <span className="font-mono text-[13px]">{g.upiId}</span>}</div></div>
                )}
                <div className="flex flex-col gap-0.5"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{tr("Amount in words")}</span><span className="text-sm font-semibold">{amountInWords(b.totalPaise)}</span></div>
              </div>
              <dl className="m-0 flex w-full max-w-[300px] flex-col gap-1.5 text-[15px]">
                <div className="flex justify-between"><dt>{tr("Taxable value")}</dt><dd className="m-0 tabular-nums">{money2(b.subtotalPaise)}</dd></div>
                {b.interstate && b.taxPaise > 0 ? <div className="flex justify-between"><dt>{tr("IGST")} {taxLabel ? `${taxLabel}%` : ""}</dt><dd className="m-0 tabular-nums">{money2(b.taxPaise)}</dd></div> : (b.cgstPaise ?? 0) + (b.sgstPaise ?? 0) > 0 ? <>
                  <div className="flex justify-between"><dt>{tr("CGST")} {taxLabel ? `${taxLabel / 2}%` : ""}</dt><dd className="m-0 tabular-nums">{money2(b.cgstPaise)}</dd></div>
                  <div className="flex justify-between"><dt>{tr("SGST")} {taxLabel ? `${taxLabel / 2}%` : ""}</dt><dd className="m-0 tabular-nums">{money2(b.sgstPaise)}</dd></div>
                </> : b.taxPaise > 0 && <div className="flex justify-between"><dt>{tr("Tax")}</dt><dd className="m-0 tabular-nums">{money2(b.taxPaise)}</dd></div>}
                <div className="flex justify-between border-t border-line pt-1.5 font-bold"><dt>{tr("Total")}</dt><dd className="m-0 tabular-nums">{money2(b.totalPaise)}</dd></div>
                <div className={`flex justify-between font-bold ${paid ? "text-ok-bright" : "text-bad"}`}><dt>{paid ? tr("Paid by {a}", { a: lastPay?.method?.toUpperCase() ?? "UPI" }) : tr("Balance due")}</dt><dd className="m-0 tabular-nums">{money2(paid ? b.paidPaise : bal)}</dd></div>
              </dl>
            </div>
            {b.cancelReason && <p className="m-0 text-sm text-bad">{tr("Cancelled: {a}", { a: b.cancelReason })}</p>}
            <div className="flex flex-wrap items-end justify-between gap-5 border-t border-line pt-4">
              <div className="flex min-w-[220px] max-w-[420px] flex-col gap-1"><span className="text-xs font-[650] uppercase tracking-[.06em] text-ink-2">{tr("Terms")}</span><span className="text-[13px] leading-snug text-ink-2">{tr("Goods and work are covered by a 30-day workmanship warranty. Parts carry the maker’s warranty. Please keep this invoice for claims.")}</span></div>
              <div className="flex flex-col items-end gap-0.5 text-right"><span className="h-9" /><span className="text-sm font-semibold">{tr("For")} {g?.name ?? tr("the garage")}</span><span className="text-xs text-muted">{tr("Authorised signatory")}</span></div>
            </div>
          </article>
        </div>
        <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <section aria-label={tr("Bill status")} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
            <div className="flex items-center justify-between"><span className="text-[13px] font-semibold text-ink-2">{tr("Status")}</span><Chip tone={st[1]}>{st[0]}</Chip></div>
            <span className="font-heading text-[32px] font-bold tabular-nums">{paid ? tr("{a} received", { a: formatPaise(b.paidPaise) }) : tr("{a} due", { a: formatPaise(bal) })}</span>
            <span className="text-sm text-ink-2">{paid && lastPay ? `${tr("Paid by {a}", { a: lastPay.method.toUpperCase() })}${lastPay.createdAt ? `, ${fmtTime(lastPay.createdAt)}` : ""}.${lastPay.utr ? ` UTR ${lastPay.utr}.` : ""} ${lastPay.confirmedByName ? tr("Confirmed by {a}.", { a: lastPay.confirmedByName }) : tr("Confirmed.")}` : open ? (b.paidPaise > 0 ? tr("{a} received so far.", { a: formatPaise(b.paidPaise) }) : tr("Nothing received yet. Send the bill, the customer can pay by UPI from the link.")) : tr("This bill was cancelled.")}</span>
            {open && b.payUrl && !paid && roleKey !== "accountant" && <a className={btnClass("primary")} target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(waText)}`}>{icon("M4 20l1.5-4A8 8 0 1 1 9 19z")}{tr("Send on WhatsApp")}</a>}
            {open && !paid && can("payments.record") && <button type="button" onClick={() => setPanel(true)} className={btnClass("secondary")}>{icon("M3 7h18v10H3zM12 10v4")}{tr("Record payment")}</button>}
            <button type="button" onClick={() => window.print()} className={btnClass("secondary")}>{icon("M12 3v12M7 10l5 5 5-5M4 21h16")}{tr("Download PDF")}</button>
            <Link href={`/app/bills/${b.id}/print`} className={btnClass("secondary")}>{tr("Print invoice (A4)")}</Link>
            <Link href={`/app/bills/${b.id}/receipt`} className={btnClass("secondary")}>{tr("Print receipt (80 mm)")}</Link>
            {can("bills.create") && b.status === "issued" && <Link href={`/app/bills/credit-note?bill=${b.id}`} className={btnClass("secondary")}>{tr("Credit note")}</Link>}
          </section>
          <section aria-labelledby="pay-h" className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-[18px]">
            <h2 id="pay-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Payments on this bill")}</h2>
            {(b.payments ?? []).length === 0 && <span className="text-sm text-ink-2">{tr("No payment yet. Until it is paid this bill shows as udhaar.")}</span>}
            {(b.payments ?? []).map((p) => {
              const undone = (b.payments ?? []).some((x) => x.reversalOf === p.id);
              const canReverse = can("bills.cancel") && open && p.status === "confirmed" && p.amountPaise > 0 && !p.reversalOf && !undone;
              return (
                <div key={p.id} className="flex flex-col gap-2 border-t border-[#f0ece4] pt-2.5">
                  <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 flex-col"><span className="text-sm font-[650]">{p.method.toUpperCase()}{p.reversalOf ? tr(" · money taken back") : undone ? tr(" · reversed") : p.status === "pending" ? tr(" · UTR to check") : p.status === "rejected" ? tr(" · rejected") : ""}</span><span className="text-[13px] text-muted">{p.createdAt ? `${fmtDate(p.createdAt)}, ${fmtTime(p.createdAt)}` : ""}{p.utr ? tr(" · UTR {a}", { a: p.utr }) : ""}{p.reason ? ` · ${p.reason}` : ""}</span></div><span className={`font-bold tabular-nums ${undone ? "text-muted line-through" : ""}`}>{formatPaise(p.amountPaise)}</span></div>
                  {canReverse && reverseId !== p.id && (p.fromAdvance ? <span className="text-[13px] text-muted">{tr("This came from the advance. To undo it, refund the advance on the job.")}</span> : <button type="button" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-bad underline" onClick={() => { setReverseId(p.id); setWhy(""); }}>{tr("Reverse this payment")}</button>)}
                  {reverseId === p.id && (
                    <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); reverse.mutate(); }}>
                      <LField id="reverse-reason" label={tr("Why? (wrong amount, wrong customer, bounced)")}><input id="reverse-reason" required minLength={3} value={why} onChange={(e) => setWhy(e.target.value)} className={FIELD_INPUT} /></LField>
                      <span className="text-[13px] text-muted">{tr("The payment stays on record. The bill goes back to unpaid, and the cash book shows this money going out today.")}</span>
                      <ErrorNote error={reverse.error} />
                      <div className="flex gap-2"><Btn type="submit" kind="danger" disabled={reverse.isPending || why.trim().length < 3}>{tr("Reverse payment")}</Btn><button type="button" className={btnClass("secondary")} onClick={() => setReverseId(null)}>{tr("Keep it")}</button></div>
                    </form>
                  )}
                </div>
              );
            })}
            <div className="flex justify-between border-t border-ink pt-2 text-sm font-[650]"><span>{tr("Paid so far")}</span><span className="tabular-nums">{formatPaise(b.paidPaise)}</span></div>
            <div className={`flex justify-between text-sm font-[650] ${bal > 0 ? "text-bad" : ""}`}><span>{tr("Balance")}</span><span className="tabular-nums">{formatPaise(bal)}</span></div>
          </section>
          {open && can("bills.cancel") && (
            <section aria-labelledby="can-h" className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
              <h2 id="can-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Cancel this bill")}</h2>
              <span className="text-[13px] leading-snug text-muted">{tr("A bill cannot be deleted, it is a tax record. Cancelling keeps it on file as cancelled, and the parts go back to stock.")}</span>
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); cancel.mutate(); }}>
                <LField id="cancel-reason" label={tr("Reason (required)")}><input id="cancel-reason" required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr("e.g. Wrong customer name on bill")} className={FIELD_INPUT} /></LField>
                <ErrorNote error={cancel.error} />
                <Btn type="submit" kind="danger" disabled={cancel.isPending}>{tr("Cancel bill")}</Btn>
              </form>
            </section>
          )}
          {open && !can("bills.cancel") && (
            <section aria-labelledby="can-h" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
              <h2 id="can-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Cancel this bill")}</h2>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2">{icon("M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4")}{tr("Owner only")}</span>
              <span className="text-[13px] text-muted">{roleKey === "accountant" ? tr("Accountants can read bills and record payments, not cancel them.") : tr("Ask the owner to cancel a bill.")}</span>
            </section>
          )}
        </aside>
      </div>
      {panel && <RecordPaymentPanel bill={b} onClose={() => setPanel(false)} />}
    </Page>
  );
}
