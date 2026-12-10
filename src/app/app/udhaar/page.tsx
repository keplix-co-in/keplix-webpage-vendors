"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Empty, ErrorNote, Loading, Money, PageHeader, Phone } from "@/components/ui";

export default function Udhaar() {
  const q = useQuery({ queryKey: ["udhaar"], queryFn: api.udhaar });
  return (
    <>
      <PageHeader title="Udhaar" />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data?.customers.length === 0 && <Empty>No one owes you anything.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {q.data?.customers.map((r) => (
          <li key={r.customer.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <Link href={`/app/customers/${r.customer.id}`} className="font-medium underline">{r.customer.name}</Link>
            <Phone value={r.customer.phone} /><Link href={`/app/bills?unpaid=1`} className="text-muted underline">{r.bills.length} bills</Link>
            <Money paise={r.balancePaise} className="font-bold text-accent-dark" />
          </li>
        ))}
      </ul>
    </>
  );
}
