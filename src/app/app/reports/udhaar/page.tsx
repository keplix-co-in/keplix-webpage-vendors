"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { RSection, RTile, RTiles, ReportHead, downloadCsv, pct } from "@/components/reports";
import { Chip, DataTable, LinkButton, ErrorState, Loading, NoAccess, Phone } from "@/components/ui";

const TONE = { "0-15": "done", "16-30": "estimate", "31-60": "work", "60+": "bad" } as const;

export default function AgeingReport() {
  const can = useCan(); const me = useMe();
  const q = useQuery({ queryKey: ["report", "ageing"], queryFn: api.ageingReport, enabled: can("reports.view") });
  if (!can("reports.view")) return <NoAccess need="Udhaar ageing" person={me.data?.user.name} role={me.data?.role.name} />;
  const r = q.data;
  const people = r ? [...r.customers].sort((a, b) => b.ageDays - a.ageDays) : [];
  const over30 = people.filter((c) => c.ageDays > 30).reduce((s, c) => s + c.balancePaise, 0);
  const oldest = people[0];
  const avg = r && r.totalPaise ? Math.round(people.reduce((s, c) => s + c.ageDays * c.balancePaise, 0) / r.totalPaise) : 0;
  const maxB = r ? Math.max(1, ...r.buckets.map((b) => b.totalPaise)) : 1;
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Udhaar ageing" subtitle="Who owes you money, grouped by how old the udhaar is. The older it gets, the harder it is to get back."
        csv={r ? () => downloadCsv("udhaar-ageing", [["Customer", "Phone", "Age (days)", "Owed", "Bucket"], ...people.map((c) => [c.customer.name, c.customer.phone ?? "", c.ageDays, c.balancePaise / 100, c.bucket])]) : undefined} />
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what="udhaar ageing" error={q.error} onRetry={() => q.refetch()} />}
      {r && r.customers.length === 0 && (
        <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-line bg-card p-10 text-center"><h2 className="text-2xl font-bold">No udhaar. Nice.</h2><p className="max-w-md text-[15px] text-ink-2">Every customer has paid. When you give udhaar on a bill it will show up here, grouped by age.</p><LinkButton href="/app/udhaar">Go to Udhaar</LinkButton></div>
      )}
      {r && r.customers.length > 0 && (
        <>
          <RTiles>
            <RTile k="Total udhaar" v={formatPaise(r.totalPaise)} note={`${people.length} customers`} tone="bad" />
            <RTile k="Oldest" v={`${oldest.ageDays} days`} note={oldest.customer.name} />
            <RTile k="Over 30 days" v={formatPaise(over30)} note={`${pct(over30, r.totalPaise)} of the total`} tone={over30 ? "bad" : "good"} />
            <RTile k="Average age" v={`${avg} days`} note="weighted by amount" />
          </RTiles>
          <div className="flex flex-wrap items-start gap-5">
            <RSection id="ab-h" title="Udhaar by age">
              <div className="flex flex-col gap-3">
                {r.buckets.map((b) => (
                  <div key={b.key} className="flex flex-col gap-1">
                    <span className="h-2.5 overflow-hidden rounded-full bg-sunken"><span className="block h-2.5 rounded-full bg-accent" style={{ width: `${(b.totalPaise / maxB) * 100}%` }} /></span>
                    <span className="flex justify-between gap-2 text-sm"><span className="font-semibold">{b.label}</span><span className="tabular-nums">{formatPaise(b.totalPaise)} · {b.customers} {b.customers === 1 ? "person" : "people"}</span></span>
                  </div>
                ))}
              </div>
              <span className="text-[13px] text-muted">Days are counted from the bill date.</span>
            </RSection>
            <RSection id="cu-h" title="Customers who owe you">
              <DataTable label="Customers who owe you" min={520} rows={people} rowKey={(c) => c.customer.id} cols={[
                { header: "Customer", w: "minmax(0,2fr)", cell: (c) => <div className="flex flex-col"><Link href={`/app/customers/${c.customer.id}`} className="font-semibold underline">{c.customer.name}</Link><span className="text-xs text-muted"><Phone value={c.customer.phone} /></span></div> },
                { header: "Age", right: true, w: "80px", cell: (c) => `${c.ageDays} days` },
                { header: "Owed", right: true, w: "110px", cell: (c) => <b>{formatPaise(c.balancePaise)}</b> },
                { header: "Bucket", w: "100px", cell: (c) => <Chip tone={TONE[c.bucket as keyof typeof TONE] ?? "received"}>{c.bucket}</Chip> },
              ]} />
              <span className="text-[13px] text-muted">Open a name to see the customer, or <Link href="/app/udhaar" className="underline">record a payment from the Udhaar page</Link>.</span>
            </RSection>
          </div>
        </>
      )}
    </div>
  );
}
