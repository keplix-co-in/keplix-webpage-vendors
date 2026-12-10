"use client";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtDate, fmtQty } from "@/lib/dates";
import { Card, ErrorNote, LinkButton, Loading, Money, PageHeader, StatusPill } from "@/components/ui";

export default function PurchasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan();
  const q = useQuery({ queryKey: ["purchase", id], queryFn: () => api.purchase(id) });
  if (q.isLoading) return <Loading />;
  const b = q.data;
  if (!b) return <ErrorNote error={q.error ?? new Error("Purchase not found")} />;
  const owed = b.totalPaise != null && b.paidPaise != null ? b.totalPaise - b.paidPaise : undefined;
  return (
    <>
      <PageHeader title={`Purchase #${b.billNo}`}>
        <StatusPill status={b.status} />
        {b.supplier && <LinkButton href={`/app/suppliers/${b.supplier.id}`} variant="ghost">{can("suppliers.pay") && (owed ?? 0) > 0 ? "Pay supplier" : b.supplier.name}</LinkButton>}
      </PageHeader>
      <Card className="mb-4 text-sm">
        <div>{b.supplier?.name ?? "—"} · {fmtDate(b.billDate)}</div>
        <ul className="mt-2 divide-y divide-line">
          {(b.lines ?? []).map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 py-2">
              {l.part ? <Link className="flex-1 underline" href={`/app/parts/${l.part.id}`}>{l.part.name}</Link> : <span className="flex-1">Part</span>}
              <span className="font-mono">{fmtQty(l.qty)} {l.part?.unit ?? ""}</span>
              <span className="text-xs text-muted">@ <Money paise={l.ratePaise} /> · GST {l.gstRate}%</span>
              <Money paise={l.totalPaise} />
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3">
          <div className="flex justify-between font-bold"><dt>Total</dt><dd><Money paise={b.totalPaise} /></dd></div>
          <div className="flex justify-between"><dt>Paid</dt><dd><Money paise={b.paidPaise} /></dd></div>
          <div className="flex justify-between font-bold text-accent-dark"><dt>Owed</dt><dd><Money paise={owed} /></dd></div>
        </dl>
      </Card>
      {(b.payments?.length ?? 0) > 0 && (
        <Card><h2 className="mb-2 font-bold">Payments</h2>
          <ul className="divide-y divide-line text-sm">{b.payments!.map((p) => <li key={p.id} className="flex justify-between py-2"><span className="uppercase">{p.mode}{p.ref ? ` · ${p.ref}` : ""}</span><Money paise={p.amountPaise} /></li>)}</ul>
        </Card>
      )}
    </>
  );
}
