"use client";
import { useT, english } from "@/lib/i18n";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page } from "@/components/work";
import { billNo, docTitle, GST_DECLARATION } from "@/lib/moneyUi";
import { formatPlate } from "@/lib/plate";

const n2 = (p: number) => (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Row = ({ a, b, bold }: { a: string; b: string; bold?: boolean }) => <div className={`flex justify-between gap-2 ${bold ? "font-bold" : ""}`}><span>{a}</span><span>{b}</span></div>;

/** Board "ReceiptPrint": 80 mm thermal receipt. */
export default function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params); const can = useCan(); const { data: me } = useMe();
  const q = useQuery({ queryKey: ["bill", id], queryFn: () => api.bill(id), enabled: can("bills.view") });
  if (!can("bills.view")) return <Page><NoAccess need={tr("Print receipt")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Loading />;
  const b = q.data; if (!b) return <ErrorNote error={q.error ?? new Error(tr("Bill not found"))} />;
  const g = me?.garage; const v = b.job?.vehicle; const gstType = b.gstType ?? g?.gstType ?? "unregistered"; const regular = gstType === "regular"; const paid = (b.payments ?? []).filter((p) => p.status === "confirmed" && p.amountPaise > 0);
  const d = new Date(b.issuedAt ?? ""); const stamp = `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const first = (b.customer?.name ?? "").split(" ")[0];
  return (
    <Page>
      <style>{tr("@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}@page{size:80mm auto;margin:0}}")}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3"><Link href={`/app/bills/${id}`} className="text-sm font-semibold">{tr("Back to bill")}</Link><button type="button" className="min-h-10 rounded-full bg-ink px-5 text-sm font-semibold text-paper" onClick={() => window.print()}>{tr("Print receipt")}</button></div>
      <article aria-label={english("Receipt")} className="mx-auto flex w-[302px] flex-col gap-1 bg-white p-3 font-mono text-[12px] leading-snug text-black shadow-sm">
        <div className="text-center"><b className="text-[14px]">{(g?.name ?? "").toUpperCase()}</b><br />{g?.address ?? g?.city}<br />{g?.gstin ? `GSTIN ${g.gstin}` : ""}<br />{g?.phone}</div>
        <div className="border-y border-dashed border-black py-1 text-center font-bold">{english("{a} / RECEIPT", { a: docTitle(gstType).toUpperCase() })}</div>
        {b.status === "cancelled" && <div className="text-center text-[16px] font-bold">{english("CANCELLED")}</div>}
        <Row a={english("Bill no")} b={billNo(b.number, b.issuedAt, b.invoiceNo)} /><Row a={english("Date")} b={stamp} />{b.job && <Row a="Job" b={`J-${b.job.number}`} />}<Row a={english("Customer")} b={b.customer?.name ?? ""} />{v?.plate && <Row a={english("Vehicle")} b={`${formatPlate(v.plate)} ${[v.make, v.model].filter(Boolean).join(" ")}`} />}
        <div className="flex flex-col gap-1 border-y border-dashed border-black py-1">{(b.lines ?? []).map((l, i) => <div key={l.id ?? i}><Row a={l.name} b={n2(l.totalPaise ?? 0)} /><span className="text-[11px]">{l.hsn ? `${l.hsn.startsWith("99") ? "SAC" : "HSN"} ${l.hsn}` : ""}{regular && l.gstRate ? english(" · GST {a}%", { a: l.gstRate }) : ""}</span></div>)}</div>
        {regular && <><Row a={english("Taxable value")} b={n2(b.subtotalPaise)} />{b.interstate ? <Row a="IGST" b={n2(b.taxPaise)} /> : <><Row a="CGST" b={n2(b.cgstPaise ?? 0)} /><Row a="SGST" b={n2(b.sgstPaise ?? 0)} /></>}</>}<Row a="Round-off" b="0.00" />
        <Row bold a={regular ? english("TOTAL (incl. GST)") : "TOTAL"} b={`₹${n2(b.totalPaise)}`} />
        {paid.map((p) => <div key={p.id}><Row a={english("PAID BY {a}", { a: p.method.toUpperCase() })} b={`₹${n2(p.amountPaise)}`} />{p.utr && <span className="text-[11px]">{english("UTR {a}", { a: p.utr })}</span>}</div>)}
        <Row a={english("Balance due")} b={`₹${n2(Math.max(0, b.balancePaise))}`} />
        {GST_DECLARATION[gstType] && <div className="text-center text-[11px]">{GST_DECLARATION[gstType]}</div>}
        <div className="border-t border-dashed border-black pt-2 text-center">{english("Scan to see this bill online")}<br />{first ? english("Thank you, {a} ji!", { a: first }) : english("Thank you!")}<br />{english("30-day workmanship warranty")}<br /><span className="text-[11px]">{english("80 mm thermal paper · made with Keplix")}</span></div>
      </article>
    </Page>
  );
}
