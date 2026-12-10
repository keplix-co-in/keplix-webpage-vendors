"use client";
import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { fmtQty, todayIST } from "@/lib/dates";
import { Card, ErrorNote, Field, Input, Loading, Money, PageHeader, StatusPill } from "@/components/ui";

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  if (count === 0) return null;
  return <Card className="mb-4"><h2 className="mb-2 font-bold">{title} <span className="text-xs font-normal text-muted">({count})</span></h2><ul className="divide-y divide-line text-sm">{children}</ul></Card>;
}
const row = "flex flex-wrap items-center gap-3 py-2";

function DayBook() {
  const [date, setDate] = useState(useSearchParams().get("date") ?? todayIST());
  const q = useQuery({ queryKey: ["daybook", date], queryFn: () => api.daybook(date) });
  const d = q.data;
  const empty = d && [d.bills, d.payments, d.expenses, d.purchases, d.supplierPayments, d.stockMovements].every((x) => x.length === 0);
  return (
    <>
      <PageHeader title="Day book" />
      <div className="mb-4 max-w-xs"><Field label="Day"><Input type="date" max={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {empty && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">Nothing happened on this day.</p>}
      {d && (
        <>
          <Section title="Bills" count={d.bills.length}>{d.bills.map((b) => <li key={b.id}><Link href={`/app/bills/${b.id}`} className={row}><span className="font-mono">#{b.number}</span><span className="flex-1">{b.customer?.name ?? "—"}</span><StatusPill status={b.status} /><Money paise={b.totalPaise} /></Link></li>)}</Section>
          <Section title="Payments" count={d.payments.length}>{d.payments.map((p) => <li key={p.id}><Link href={`/app/bills/${p.billId}`} className={row}><span className="flex-1 uppercase">{p.method}</span><StatusPill status={p.status} /><Money paise={p.amountPaise} /></Link></li>)}</Section>
          <Section title="Expenses" count={d.expenses.length}>{d.expenses.map((e) => <li key={e.id}><Link href="/app/expenses" className={row}><span className="flex-1">{e.category?.name ?? "—"}{e.note ? ` · ${e.note}` : ""}</span><span className="text-xs uppercase text-muted">{e.paidFrom}</span><Money paise={e.amountPaise} /></Link></li>)}</Section>
          <Section title="Purchases" count={d.purchases.length}>{d.purchases.map((p) => <li key={p.id}><Link href={`/app/purchases/${p.id}`} className={row}><span className="flex-1">{p.supplier?.name ?? "—"} <span className="font-mono">#{p.billNo}</span></span><Money paise={p.totalPaise} /></Link></li>)}</Section>
          <Section title="Supplier payments" count={d.supplierPayments.length}>{d.supplierPayments.map((p) => <li key={p.id}><Link href={`/app/suppliers/${p.supplierId}`} className={row}><span className="flex-1 uppercase">{p.mode}</span><Money paise={p.amountPaise} /></Link></li>)}</Section>
          <Section title="Stock movements" count={d.stockMovements.length}>{d.stockMovements.map((m) => <li key={m.id}><Link href={`/app/parts/${m.partId}`} className={row}><span className="flex-1">{m.part?.name ?? "Part"}</span><span className="uppercase">{m.type}</span><span className="font-mono">{m.qty > 0 ? "+" : ""}{fmtQty(m.qty)}</span></Link></li>)}</Section>
        </>
      )}
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><DayBook /></Suspense>; }
