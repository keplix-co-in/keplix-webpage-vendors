"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Card, Empty, ErrorNote, Loading, Money, PageHeader, Phone } from "@/components/ui";

export default function AgeingReport() {
  const q = useQuery({ queryKey: ["report", "ageing"], queryFn: api.ageingReport });
  const r = q.data;
  return (
    <>
      <PageHeader title="Udhaar ageing" />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {r && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
            {r.buckets.map((b) => <Card key={b.key}><div className="text-xs text-muted">{b.label}</div><Money paise={b.totalPaise} className="font-bold" /><div className="text-xs text-muted">{b.customers} customers</div></Card>)}
            <Card><div className="text-xs text-muted">Total</div><Money paise={r.totalPaise} className="font-bold text-accent-dark" /></Card>
          </div>
          {r.customers.length === 0 && <Empty>No one owes you anything.</Empty>}
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
            {r.customers.map((c) => (
              <li key={c.customer.id} className="flex flex-wrap items-center gap-3 p-3">
                <Link href={`/app/customers/${c.customer.id}`} className="flex-1 font-medium underline">{c.customer.name}</Link><Phone value={c.customer.phone} />
                <Link href="/app/bills?unpaid=1" className="text-muted underline">{c.billCount} bills</Link><span className="text-xs text-muted">{c.ageDays} days · {c.bucket}</span><Money paise={c.balancePaise} className="font-bold" />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
