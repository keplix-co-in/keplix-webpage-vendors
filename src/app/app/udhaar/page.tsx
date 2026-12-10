"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading, Phone } from "@/components/ui";
import { FOOT_NOTE, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, agoText, dayAge } from "@/components/work";
import { formatPaise } from "@/lib/money";

const GRID = "grid-cols-[minmax(0,1.6fr)_minmax(0,.6fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)]";
const BUCKETS = [{ label: "0 to 7 days", max: 7, color: "#d8b97a" }, { label: "8 to 30 days", max: 30, color: "#e08a4a" }, { label: "31 to 60 days", max: 60, color: "#b42318" }, { label: "Over 60 days", max: Infinity, color: "#7f1d1d" }];

export default function Udhaar() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("udhaar.view");
  const q = useQuery({ queryKey: ["udhaar"], queryFn: api.udhaar, enabled: allowed });
  if (!allowed) return <Page><NoAccess need="View udhaar" role={me?.role.name} person={me?.user.name} /></Page>;
  const rows = [...(q.data?.customers ?? [])].sort((a, b) => b.balancePaise - a.balancePaise);
  const total = q.data?.totalPaise ?? 0;
  const bills = rows.flatMap((r) => r.bills.map((b) => ({ ...b, name: r.customer.name })));
  const amt = BUCKETS.map((bk, i) => { const lo = i ? BUCKETS[i - 1].max : -1; const l = bills.filter((b) => { const d = dayAge(b.issuedAt) ?? 0; return d > lo && d <= bk.max; }); return { ...bk, total: l.reduce((s, b) => s + b.balancePaise, 0), names: Array.from(new Set(l.map((b) => b.name))) }; });
  const oldest = [...rows].sort((a, b) => a.oldestIssuedAt.localeCompare(b.oldestIssuedAt))[0];
  return (
    <Page>
      <TitleBlock title="Udhaar" subtitle="Who owes you money, how old it is, and a one-tap WhatsApp reminder." />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {q.data && (
        <section aria-label="Total outstanding" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-[18px]">
          <div className="flex flex-col gap-1"><span className="text-[13px] font-semibold text-ink-2">Total outstanding</span><span className="font-heading text-[32px] font-bold tabular-nums text-bad">{formatPaise(total)}</span><span className="text-sm text-ink-2">{rows.length} customer{rows.length === 1 ? "" : "s"}{oldest ? ` · oldest is ${oldest.customer.name} at ${agoText(dayAge(oldest.oldestIssuedAt))}` : ""}</span></div>
          {total > 0 && (
            <>
              <div role="img" aria-label={`Ageing: ${amt.map((a) => `${a.label} ${formatPaise(a.total)}`).join(", ")}`} className="flex h-3 overflow-hidden rounded-full bg-[#f2efe8]">
                {amt.map((a) => a.total > 0 && <span key={a.label} style={{ width: `${(a.total / total) * 100}%`, background: a.color }} />)}
              </div>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
                {amt.map((a) => <div key={a.label} className="flex flex-col gap-0.5"><span className="flex items-center gap-2 text-[13px] font-semibold text-ink-2"><span aria-hidden className="size-2.5 rounded-full" style={{ background: a.color }} />{a.label}</span><span className="text-lg font-bold tabular-nums">{a.total > 0 ? formatPaise(a.total) : "None"}</span><span className="text-[13px] text-muted">{a.names.join(", ")}</span></div>)}
              </div>
            </>
          )}
        </section>
      )}
      {q.data && rows.length === 0 && <p className="m-0 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-2">No one owes you anything.</p>}
      {rows.length > 0 && (
        <TableShell label="Udhaar by customer" minW={760}>
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Customer</span><span role="columnheader">Bills</span><span role="columnheader">Owing since</span><span role="columnheader" className="text-right">Amount</span><span role="columnheader"><span className="sr-only">Actions</span></span></div>
          {rows.map((u) => {
            const age = dayAge(u.oldestIssuedAt);
            const ph = u.customer.phone && !/x/i.test(u.customer.phone) ? u.customer.phone.replace(/\D/g, "") : "";
            const text = `Namaste ${u.customer.name}, a gentle reminder: ${formatPaise(u.balancePaise)} is pending at ${me?.garage.name ?? "our garage"}. Thank you.`;
            return (
              <div role="row" key={u.customer.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
                <span role="cell" className="flex min-w-0 flex-col"><Link href={`/app/customers/${u.customer.id}`} className="font-semibold">{u.customer.name}</Link><span className="text-[13px] text-muted"><Phone value={u.customer.phone} /></span></span>
                <span role="cell"><Link href="/app/bills?unpaid=1" className="no-underline">{u.bills.length}</Link></span>
                <span role="cell" className={(age ?? 0) > 30 ? "font-[650] text-bad" : "text-ink-2"}>{agoText(age)}</span>
                <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(u.balancePaise)}</span>
                <span role="cell" className="flex flex-wrap justify-end gap-2">
                  {ph && <a className="inline-flex min-h-10 items-center rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold text-ink no-underline" target="_blank" rel="noreferrer" href={`https://wa.me/${ph.length === 10 ? "91" + ph : ph}?text=${encodeURIComponent(text)}`}>Remind</a>}
                  {u.bills[0] && can("payments.record") && <Link href={`/app/bills/${u.bills[0].id}`} className="inline-flex min-h-10 items-center text-sm font-semibold">Record payment</Link>}
                </span>
              </div>
            );
          })}
        </TableShell>
      )}
      <p className={FOOT_NOTE}>Remind opens WhatsApp with a polite message. Nothing is sent until you press send.</p>
    </Page>
  );
}
