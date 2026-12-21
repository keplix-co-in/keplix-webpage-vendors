"use client";
import { useT, english } from "@/lib/i18n";
import Link from "next/link";
import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { GarageHead } from "@/components/print/GarageHead";
import { Btn, FIELD_INPUT, NoAccess, Page } from "@/components/work";
import { formatPaise } from "@/lib/money";

const d8 = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** Customer statement (print): every bill and payment of one customer, with a running balance. Money, so only for people with money.view. Opening it is written to the audit log. */
export default function CustomerStatement({ params }: { params: Promise<{ id: string }> }) {
  const tr = useT();
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("money.view");
  const [range, setRange] = useState({ from: "", to: "" });
  const q = useQuery({ queryKey: ["customers", "statement", id, range], queryFn: () => apiE.statement(id, { from: range.from || undefined, to: range.to || undefined }), enabled: allowed });
  if (!allowed) return <Page><NoAccess need={tr("View customer statements")} role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const s = q.data; if (!s) return <Page><ErrorNote error={q.error} /></Page>;
  return (
    <Page>
      <style>{tr("@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}}")}</style>
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={`/app/customers/${id}`} className="text-sm font-semibold">{tr("Back to {a}", { a: s.customer.name })}</Link>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-sm">{tr("From")} <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} className={FIELD_INPUT} /></label>
          <label className="text-sm">{tr("To")} <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} className={FIELD_INPUT} /></label>
          <Btn onClick={() => window.print()}>{tr("Print or save as PDF")}</Btn>
        </div>
      </div>
      <article className="mx-auto flex w-full max-w-[794px] flex-col gap-6 rounded-2xl border border-line bg-white p-10 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-4">
          <GarageHead g={me?.garage} title={english("Statement of account")} />
          <div className="text-right text-sm"><div className="font-semibold">{s.customer.companyName ?? s.customer.name}</div>{s.customer.gstin && <div className="text-ink-2">{english("GSTIN {a}", { a: s.customer.gstin })}</div>}<div className="text-ink-2">{s.from ? d8(s.from) : english("Start")} {english("to")} {s.to ? d8(s.to) : "today"}</div></div>
        </header>
        <table className="w-full border-collapse text-sm">
          <thead><tr className="border-b border-ink text-left text-xs uppercase tracking-wide"><th className="py-2">{english("Date")}</th><th>{english("Details")}</th><th className="text-right">{english("Billed")}</th><th className="text-right">{english("Paid")}</th><th className="text-right">{english("Balance")}</th></tr></thead>
          <tbody>{s.lines.map((l, i) => <tr key={i} className="border-b border-[#f0ece4]"><td className="py-2">{d8(l.date)}</td><td>{l.ref}{l.method ? ` (${l.method})` : ""}</td><td className="text-right tabular-nums">{l.debitPaise ? formatPaise(l.debitPaise) : ""}</td><td className="text-right tabular-nums">{l.creditPaise ? formatPaise(l.creditPaise) : ""}</td><td className="text-right tabular-nums">{formatPaise(l.balancePaise)}</td></tr>)}</tbody>
        </table>
        {s.lines.length === 0 && <p className="m-0 text-sm text-ink-2">{english("No bills in this period.")}</p>}
        <div className="flex justify-between border-t-2 border-ink pt-3 text-lg font-bold"><span>{english("Total due")}</span><span className="tabular-nums">{formatPaise(s.duePaise)}</span></div>
      </article>
    </Page>
  );
}
