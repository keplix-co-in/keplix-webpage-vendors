"use client";
import Link from "next/link";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page } from "@/components/work";
import { formatPaise } from "@/lib/money";

const d8 = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** Fleet statement (print): the open bills of one fleet account on one page. Money fields come only to people who can see money. */
export default function StatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("money.view");
  const q = useQuery({ queryKey: ["crm", "fleet", id], queryFn: () => apiC.fleetOne(id), enabled: allowed });
  if (!allowed) return <Page><NoAccess need="View fleet statements" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const a = q.data; if (!a) return <Page><ErrorNote error={q.error} /></Page>;
  const bills = (a.bills ?? []) as { id: string; number: number; what: string; issuedAt: string; dueAt: string; pendingPaise: number }[];
  return (
    <Page>
      <style>{"@media print{aside,header,nav,.no-print{display:none!important}main{padding:0!important}body{background:#fff!important}}"}</style>
      <div className="no-print flex items-center justify-between"><Link href={`/app/fleet/${id}`} className="text-sm font-semibold">Back to {a.name}</Link><Btn onClick={() => window.print()}>Print or save as PDF</Btn></div>
      <article className="mx-auto flex w-full max-w-[794px] flex-col gap-6 rounded-2xl border border-line bg-white p-10 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-ink pb-4">
          <div><h1 className="m-0 font-heading text-2xl font-bold">{me?.garage.name}</h1><p className="m-0 text-sm text-ink-2">Statement of account</p></div>
          <div className="text-right text-sm"><div className="font-semibold">{a.name}</div><div className="text-ink-2">{a.vehicles.length} vehicles · {a.termsDays} day credit</div><div className="text-ink-2">As on {d8(new Date().toISOString())}</div></div>
        </header>
        <table className="w-full border-collapse text-sm"><thead><tr className="border-b border-ink text-left text-xs uppercase tracking-wide"><th className="py-2">Bill</th><th>Work</th><th>Date</th><th>Due</th><th className="text-right">Pending</th></tr></thead>
          <tbody>{bills.map((b) => <tr key={b.id} className="border-b border-[#f0ece4]"><td className="py-2 font-mono">{b.number}</td><td>{b.what}</td><td>{d8(b.issuedAt)}</td><td>{d8(b.dueAt)}</td><td className="text-right tabular-nums">{formatPaise(b.pendingPaise)}</td></tr>)}</tbody></table>
        {bills.length === 0 && <p className="m-0 text-sm text-ink-2">Nothing is outstanding.</p>}
        <div className="flex justify-between border-t-2 border-ink pt-3 text-lg font-bold"><span>Total outstanding</span><span className="tabular-nums">{formatPaise(a.owedPaise ?? 0)}</span></div>
        <p className="m-0 text-xs text-muted">Each bill listed here is a tax invoice already issued. Pay by UPI or bank transfer using the details on the bill. Please pay within {a.termsDays} days of the bill date.</p>
      </article>
    </Page>
  );
}
