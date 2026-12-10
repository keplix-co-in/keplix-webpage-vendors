"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Empty, ErrorNote, Loading, Money, PageHeader, StatusPill } from "@/components/ui";

function Bills() {
  const unpaid = useSearchParams().get("unpaid") ?? undefined;
  const q = useQuery({ queryKey: ["bills", unpaid], queryFn: () => api.bills({ unpaid }) });
  return (
    <>
      <PageHeader title="Bills">
        <Link href="/app/bills" className="text-sm underline">All</Link><Link href="/app/bills?unpaid=1" className="text-sm underline">Unpaid</Link>
      </PageHeader>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data?.length === 0 && <Empty>No bills.</Empty>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
        {q.data?.map((b) => (
          <li key={b.id}><Link href={`/app/bills/${b.id}`} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <span className="font-mono">#{b.number}</span><span>{b.customer?.name ?? "—"}</span><span className="text-muted">{b.vehicle?.plate ?? (b.job ? `Job #${b.job.number}` : "")}</span>
            <Money paise={b.totalPaise} /><StatusPill status={b.status} />
          </Link></li>
        ))}
      </ul>
    </>
  );
}
export default function Page() { return <Suspense fallback={<Loading />}><Bills /></Suspense>; }
