"use client";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { Button, Empty, ErrorNote, Loading, Money, PageHeader } from "@/components/ui";

export default function Payments() {
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["payments"], queryFn: () => api.payments() });
  const done = () => { void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["bills"] }); void qc.invalidateQueries({ queryKey: ["today"] }); };
  const ok = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: done });
  const no = useMutation({ mutationFn: (id: string) => api.rejectPayment(id), onSuccess: done });
  return (
    <>
      <PageHeader title="Paise · UTRs to confirm" />
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? ok.error ?? no.error} />
      {q.data?.length === 0 && <Empty>Nothing waiting for confirmation.</Empty>}
      <ul className="space-y-2">
        {q.data?.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card p-3 text-sm">
            <Link href={`/app/bills/${p.billId}`} className="underline">Bill #{p.bill?.number ?? "—"}</Link>
            <span>{p.bill?.customer?.name ?? "—"}</span><Money paise={p.amountPaise} /><span className="font-mono">{p.utr ?? "—"}</span>
            {can("payments.confirm") && <span className="ml-auto flex gap-2"><Button disabled={ok.isPending} onClick={() => ok.mutate(p.id)}>Confirm</Button><Button variant="ghost" disabled={no.isPending} onClick={() => no.mutate(p.id)}>Reject</Button></span>}
          </li>
        ))}
      </ul>
    </>
  );
}
