"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { Card, ErrorNote, LinkButton, Loading, Money, PageHeader } from "@/components/ui";

export default function Today() {
  const { data: me } = useMe();
  const can = useCan();
  const q = useQuery({ queryKey: ["today"], queryFn: api.today });
  const c = q.data ?? {};
  const tiles: { label: string; value: number | undefined; href: string }[] = [
    { label: "Open jobs", value: c.openJobs, href: "/app/jobs" },
    { label: "Ready for pickup", value: c.readyForDelivery, href: "/app/jobs?status=ready" },
    { label: "UTRs to confirm", value: c.pendingPayments, href: "/app/payments" },
    { label: "Unpaid bills", value: c.unpaidBills, href: "/app/bills?unpaid=1" },
  ];
  return (
    <>
      <PageHeader title={`Aaj${me ? ` · ${me.garage.name}` : ""}`}>
        {can("jobs.create") && <LinkButton href="/app/jobs/new">+ New job</LinkButton>}
      </PageHeader>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-xl border border-line bg-card p-4">
            <div className="text-xs text-muted">{t.label}</div>
            <div className="font-heading text-3xl font-bold">{t.value ?? "—"}</div>
          </Link>
        ))}
      </div>
      {can("money.view") && (
        <Card className="mt-4"><div className="text-xs text-muted">Collected today</div><Money paise={c.collectedTodayPaise} className="text-2xl font-bold" /></Card>
      )}
    </>
  );
}
