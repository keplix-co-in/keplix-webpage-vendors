"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtDate } from "@/lib/dates";
import { Empty, ErrorNote, LinkButton, Loading, Money, PageHeader, StatusPill } from "@/components/ui";

export default function Purchases() {
  const can = useCan();
  const q = useQuery({ queryKey: ["purchases"], queryFn: () => api.purchases() });
  return (
    <>
      <PageHeader title="Purchases">{can("purchases.manage") && <LinkButton href="/app/purchases/new">+ Enter purchase</LinkButton>}</PageHeader>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data?.length === 0 && <Empty>No purchases entered yet.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {q.data?.map((b) => (
          <li key={b.id}><Link href={`/app/purchases/${b.id}`} className="flex flex-wrap items-center gap-3 p-3 text-sm">
            <span className="font-medium">{b.supplier?.name ?? "—"}</span><span className="font-mono">#{b.billNo}</span>
            <span className="text-muted">{fmtDate(b.billDate)}</span><StatusPill status={b.status} />
            <span className="ml-auto"><Money paise={b.totalPaise} /></span>
          </Link></li>
        ))}
      </ul>
    </>
  );
}
