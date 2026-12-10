"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { Card, ErrorNote, LinkButton, Loading, Money, PageHeader, StatTile, StatusPill, STATUS_LABEL } from "@/components/ui";

const BOARD = ["received", "inspecting", "estimate_sent", "approved", "in_progress", "qc", "ready"];

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Today() {
  const { data: me } = useMe();
  const can = useCan();
  const q = useQuery({ queryKey: ["today"], queryFn: api.today });
  const showUdhaar = can("udhaar.view");
  const ud = useQuery({ queryKey: ["udhaar"], queryFn: api.udhaar, enabled: showUdhaar });
  const c = q.data ?? {};
  const first = me?.user.name?.trim().split(/\s+/)[0];
  const date = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const tiles: { label: string; value: number | undefined; href: string }[] = [
    { label: "Open jobs", value: c.openJobs, href: "/app/jobs" },
    { label: "Ready for pickup", value: c.readyForDelivery, href: "/app/jobs?status=ready" },
    { label: "UTRs to confirm", value: c.pendingPayments, href: "/app/payments" },
    { label: "Unpaid bills", value: c.unpaidBills, href: "/app/bills?unpaid=1" },
  ];
  const needs = tiles.filter((t) => (t.value ?? 0) > 0 && t.label !== "Open jobs");
  const board = BOARD.map((s) => ({ s, n: c.jobsByStatus?.[s] ?? 0 })).filter((b) => b.n > 0);
  const dues = (ud.data?.customers ?? []).slice(0, 5);

  return (
    <>
      <PageHeader title={`${greeting()}${first ? `, ${first}` : ""}`}>
        {can("jobs.create") && <LinkButton href="/app/jobs/new">+ New job</LinkButton>}
      </PageHeader>
      <p className="-mt-2 mb-4 text-sm text-muted">{date}{me ? ` · ${me.garage.name}` : ""}</p>
      {q.isLoading && <Loading />}
      <ErrorNote error={q.error} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => <StatTile key={t.label} label={t.label} value={t.value ?? "—"} href={t.href} />)}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {needs.length > 0 && (
          <Card>
            <h2 className="mb-2 text-lg font-bold">Needs you now</h2>
            <ul className="divide-y divide-line">
              {needs.map((t) => (
                <li key={t.label}><Link href={t.href} className="flex min-h-11 items-center justify-between text-sm hover:underline"><span>{t.label}</span><span className="font-heading text-xl font-bold">{t.value}</span></Link></li>
              ))}
            </ul>
          </Card>
        )}
        {can("money.view") && (
          <Card>
            <h2 className="mb-2 text-lg font-bold">Money today</h2>
            <div className="text-[13px] text-muted">Collected today</div>
            <Money paise={c.collectedTodayPaise} className="text-[32px] font-bold" />
            {c.udhaarPaise !== undefined && <div className="mt-2 text-[13px] text-muted">Udhaar outstanding: <Money paise={c.udhaarPaise} className="font-semibold text-ink" /></div>}
          </Card>
        )}
      </div>

      {board.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-3 text-lg font-bold">Cars in the garage</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {board.map((b) => (
              <li key={b.s}><Link href={`/app/jobs?status=${b.s}`} className="flex items-center justify-between rounded-xl border border-line p-3 hover:border-line-strong"><StatusPill status={b.s} /><span className="sr-only">{STATUS_LABEL[b.s]}:</span><span className="font-heading text-xl font-bold">{b.n}</span></Link></li>
            ))}
          </ul>
        </Card>
      )}

      {showUdhaar && dues.length > 0 && (
        <Card className="mt-4 overflow-x-auto">
          <h2 className="mb-2 text-lg font-bold">Udhaar due</h2>
          <table className="w-full text-left text-sm">
            <thead className="text-[13px] text-muted"><tr><th className="py-2 font-medium">Customer</th><th className="py-2 font-medium">Oldest bill</th><th className="py-2 text-right font-medium">Due</th></tr></thead>
            <tbody className="divide-y divide-line">
              {dues.map((d) => (
                <tr key={d.customer.id}>
                  <td className="py-2"><Link href={`/app/customers/${d.customer.id}`} className="font-medium hover:underline">{d.customer.name}</Link></td>
                  <td className="py-2 text-muted">{new Date(d.oldestIssuedAt).toLocaleDateString("en-IN")}</td>
                  <td className="py-2 text-right"><Money paise={d.balancePaise} className="font-semibold" /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/app/udhaar" className="mt-2 inline-block text-sm font-semibold text-accent hover:underline">See all udhaar</Link>
        </Card>
      )}
    </>
  );
}
