"use client";
/* eslint-disable @next/next/no-img-element */
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { amountInWords, billNo, docTitle, GST_DECLARATION, shownPhone } from "@/lib/moneyUi";
import { formatPlate } from "@/lib/plate";

const n2 = (p: number) => (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** What was taken off a line before tax. A few paise of difference is only unit price rounding. */
const lineOff = (l: { qty: number; unitPaise?: number | null; totalPaise?: number | null }) => { const d = Math.round(l.qty * (l.unitPaise ?? 0)) - (l.totalPaise ?? 0); return d > Math.ceil(l.qty) ? d : 0; };
const STATES: Record<string, string> = { "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "03": "Punjab", "27": "Maharashtra", "29": "Karnataka", "24": "Gujarat", "33": "Tamil Nadu" };

/** Board "BillPrint": A4 tax invoice, original for customer. */
export default function BillPrint({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan(); const { data: me } = useMe();
  const q = useQuery({ queryKey: ["bill", id], queryFn: () => api.bill(id), enabled: can("bills.view") });
  if (!can("bills.view")) return <Page><NoAccess need="Print invoice" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const b = q.data; if (!b) return <ErrorNote error={q.error ?? new Error("Bill not found")} />;
  const g = me?.garage; const lines = b.lines ?? []; const v = b.job?.vehicle; const gstType = b.gstType ?? g?.gstType ?? "unregistered"; const regular = gstType === "regular";
  const state = g?.gstin ? STATES[g.gstin.slice(0, 2)] : undefined; const rates = [...new Set(lines.map((l) => l.gstRate ?? 0))]; const pct = (share: number) => (rates.length === 1 ? ` ${rates[0]! / share}%` : "");
  const ownTerms = (g?.billTerms ?? "").split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 5);
  const cancelled = b.status === "cancelled"; const igst = !!b.interstate; const discounted = lines.some((l) => lineOff(l) > 0);
  const hsn = new Map<string, { t: number; tax: number; cgst: number }>();
  for (const l of lines) { const k = l.hsn ?? (l.kind === "labour" ? "9987" : "—"); const c = hsn.get(k) ?? { t: 0, tax: 0, cgst: 0 }; c.t += l.totalPaise ?? 0; c.tax += l.taxPaise ?? 0; c.cgst += Math.floor((l.taxPaise ?? 0) / 2); hsn.set(k, c); }
  const th = "border-b border-black/30 px-2 py-1.5 text-left text-[11px] font-bold uppercase"; const td = "border-b border-black/10 px-2 py-1.5";
  return (
    <Page>
      <style>{"@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}}"}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3"><Link href={`/app/bills/${id}`} className="text-sm font-semibold">Back to bill</Link><button type="button" className="min-h-10 rounded-full bg-ink px-5 text-sm font-semibold text-paper" onClick={() => window.print()}>Print invoice</button></div>
      <article aria-label="Invoice" className="mx-auto w-full max-w-[794px] bg-white p-8 text-[13px] text-black shadow-sm">
        {cancelled && <p className="mb-4 border-4 border-black py-2 text-center text-2xl font-bold tracking-[.2em]">CANCELLED</p>}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-black pb-4">
          <div className="flex items-start gap-3">{g?.logoDataUrl && <img src={g.logoDataUrl} alt="" className="h-14 w-14 object-contain" />}<div className="flex flex-col gap-0.5"><span className="font-heading text-2xl font-bold">{g?.name}</span>{g?.address && <span>{g.address}</span>}{g?.gstin && <span>GSTIN <b className="font-mono">{g.gstin}</b> · {`${gstType[0]!.toUpperCase()}${gstType.slice(1)}`}</span>}<span>{g?.upiId ? `UPI ${g.upiId}` : ""}{g?.phone ? ` · ${g.phone}` : ""}</span></div></div>
          <div className="flex flex-col gap-0.5 sm:text-right"><span className="text-xs font-bold tracking-[.12em]">{docTitle(gstType).toUpperCase()}</span><b className="font-mono text-lg">{billNo(b.number, b.issuedAt, b.invoiceNo)}</b><span>Date: {new Date(b.issuedAt ?? "").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>{b.job && <span>Job card: J-{b.job.number}</span>}<span className="text-xs">Original for customer</span></div>
        </header>
        <section className="grid gap-4 border-b border-black/20 py-4 sm:grid-cols-2">
          <div className="flex flex-col gap-0.5"><b className="text-[11px] uppercase">Bill to</b><span className="text-base font-semibold">{b.buyerName || b.customer?.name}</span><span>{shownPhone(b.customer?.phone)}</span><span className="text-xs">{igst ? (b.gstin ? `Place of supply: ${STATES[b.gstin.slice(0, 2)] ?? "Other state"} (${b.gstin.slice(0, 2)}) · ` : "") : state ? `Place of supply: ${state} (${g?.gstin?.slice(0, 2)}) · ` : ""}Customer GSTIN: {b.gstin || "not given (B2C)"}</span></div>
          {v?.plate && <div className="flex flex-col gap-0.5"><b className="text-[11px] uppercase">Vehicle</b><span className="font-mono text-base font-semibold">{formatPlate(v.plate)}</span><span>{[v.make, v.model].filter(Boolean).join(" ")}{v.fuel ? ` · ${v.fuel}` : ""}{v.odometerKm ? ` · ${v.odometerKm.toLocaleString("en-IN")} km` : ""}</span></div>}
        </section>
        <table className="mt-4 w-full border-collapse"><thead><tr><th className={th}>#</th><th className={th}>Description</th><th className={th}>HSN / SAC</th><th className={`${th} text-right`}>Qty</th><th className={`${th} text-right`}>Rate ₹</th>{discounted && <th className={`${th} text-right`}>Discount ₹</th>}<th className={`${th} text-right`}>Taxable ₹</th>{regular && (igst ? <th className={`${th} text-right`}>IGST{pct(1)}</th> : <><th className={`${th} text-right`}>CGST{pct(2)}</th><th className={`${th} text-right`}>SGST{pct(2)}</th></>)}<th className={`${th} text-right`}>Amount ₹</th></tr></thead>
          <tbody>{lines.map((l, i) => { const tax = l.taxPaise ?? 0; return <tr key={l.id ?? i}><td className={td}>{i + 1}</td><td className={td}>{l.name}{regular && rates.length > 1 ? ` (GST ${l.gstRate ?? 0}%)` : ""}</td><td className={`${td} font-mono`}>{l.hsn ?? (l.kind === "labour" ? "9987" : "")}</td><td className={`${td} text-right`}>{l.qty}</td><td className={`${td} text-right`}>{n2(l.unitPaise ?? 0)}</td>{discounted && <td className={`${td} text-right`}>{n2(lineOff(l))}</td>}<td className={`${td} text-right`}>{n2(l.totalPaise ?? 0)}</td>{regular && (igst ? <td className={`${td} text-right`}>{n2(tax)}</td> : <><td className={`${td} text-right`}>{n2(Math.floor(tax / 2))}</td><td className={`${td} text-right`}>{n2(tax - Math.floor(tax / 2))}</td></>)}<td className={`${td} text-right font-semibold`}>{n2((l.totalPaise ?? 0) + tax)}</td></tr>; })}</tbody></table>
        {regular && <div className="mt-4 grid gap-6 sm:grid-cols-2"><table className="w-full border-collapse text-xs"><caption className="pb-1 text-left font-bold">Tax summary by HSN / SAC</caption><thead><tr><th className={th}>HSN / SAC</th><th className={`${th} text-right`}>Taxable</th>{igst ? <th className={`${th} text-right`}>IGST</th> : <><th className={`${th} text-right`}>CGST</th><th className={`${th} text-right`}>SGST</th></>}<th className={`${th} text-right`}>Total tax</th></tr></thead><tbody>{[...hsn.entries()].map(([k, c]) => <tr key={k}><td className={`${td} font-mono`}>{k}</td><td className={`${td} text-right`}>{n2(c.t)}</td>{igst ? <td className={`${td} text-right`}>{n2(c.tax)}</td> : <><td className={`${td} text-right`}>{n2(c.cgst)}</td><td className={`${td} text-right`}>{n2(c.tax - c.cgst)}</td></>}<td className={`${td} text-right`}>{n2(c.tax)}</td></tr>)}</tbody></table>
          <div className="flex flex-col gap-1"><div className="flex justify-between"><span>Items total</span><span>₹{n2(b.subtotalPaise)}</span></div>{igst ? <div className="flex justify-between"><span>IGST{pct(1)}</span><span>₹{n2(b.taxPaise)}</span></div> : <><div className="flex justify-between"><span>CGST{pct(2)}</span><span>₹{n2(b.cgstPaise ?? 0)}</span></div><div className="flex justify-between"><span>SGST{pct(2)}</span><span>₹{n2(b.sgstPaise ?? 0)}</span></div></>}<div className="flex justify-between"><span>Round-off</span><span>₹0.00</span></div><div className="flex justify-between border-t border-black pt-1 text-base font-bold"><span>Total</span><span>{formatPaise(b.totalPaise)}</span></div></div></div>}
        {!regular && <div className="mt-4 flex justify-end text-base font-bold">Total {formatPaise(b.totalPaise)}</div>}
        <section className="mt-4 flex flex-col gap-1 border-t border-black/20 pt-3"><span><b>Amount in words:</b> {amountInWords(b.totalPaise)}</span>{cancelled ? <span><b>This bill is cancelled. Nothing is due on it.</b></span> : b.balancePaise > 0 ? <span><b>Pay by UPI:</b> {g?.upiId ?? "—"}. Any UPI app. Money goes straight to the garage.</span> : <span><b>Paid in full. Thank you.</b></span>}</section>
        {g?.billBank && <section className="mt-3 flex flex-col gap-0.5 text-xs"><b>Pay by bank transfer</b><span>{g.billBank.name} · {g.billBank.bank}</span><span>Account <span className="font-mono">{g.billBank.accountNo}</span>{g.billBank.ifsc ? <> · IFSC <span className="font-mono">{g.billBank.ifsc}</span></> : null}</span></section>}
        {/* the owner's own terms (Garage profile > Tax and bills) when set, else the standard ones */}
        <section className="mt-3 flex flex-col gap-0.5 text-xs"><b>Terms</b>{ownTerms.length > 0 ? ownTerms.map((t, i) => <span key={i}>{i + 1}. {t}</span>) : <><span>1. 30-day workmanship warranty on the work done. Parts carry the maker&apos;s warranty.</span><span>2. Keep this paper for any claim.</span><span>3. Disputes are subject to {g?.city ?? "local"} jurisdiction.</span></>}{!regular && <span>{(ownTerms.length || 3) + 1}. {GST_DECLARATION[gstType]}</span>}</section>
        <footer className="mt-8 flex items-end justify-between text-xs"><span>Made with Keplix · Page 1 of 1</span><span className="flex flex-col items-end gap-6"><span>For {g?.name}</span><span>Authorised signatory</span></span></footer>
      </article>
    </Page>
  );
}
