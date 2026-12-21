"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FOOT_NOTE, NoAccess, Page, Plate, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass, type Tone } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { downloadCsv, waLink } from "@/lib/moneyUi";
import { useState } from "react";

const GRID = "grid-cols-[minmax(0,1.6fr)_minmax(0,1.3fr)_minmax(0,.7fr)_minmax(0,.9fr)_minmax(0,1fr)_90px]";
const B: Record<string, { bar: string; tone: Tone }> = { "0-15": { bar: "#d4cec2", tone: "received" }, "16-30": { bar: "#e8b04a", tone: "estimate" }, "31-60": { bar: "#d9503f", tone: "bad" }, "60+": { bar: "#9b1c1c", tone: "bad" } };

export default function AgeingReport() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can(["udhaar.view", "reports.view"]); const canRemind = can("udhaar.manage");
  const q = useQuery({ queryKey: ["udhaar", "ageing"], queryFn: () => api.ageingReport(), enabled: allowed });
  const [bulk, setBulk] = useState<{ customer: { id: string; name: string; phone?: string | null }; balancePaise: number }[] | null>(null);
  const remind = useMutation({ mutationFn: (id: string) => api.udhaarRemind(id, "whatsapp"), onSuccess: () => qc.invalidateQueries({ queryKey: ["udhaar"] }) });
  const over = useMutation({ mutationFn: () => api.udhaarRemindOver(30), onSuccess: (r) => setBulk(r.customers) });
  if (!allowed) return <Page><NoAccess need={tr("View udhaar ageing")} role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data;
  const rows = d?.customers ?? [];
  const total = d?.totalPaise ?? 0;
  const oldest = rows.reduce<(typeof rows)[number] | null>((m, c) => (!m || c.ageDays > m.ageDays ? c : m), null);
  const over30 = rows.filter((c) => c.ageDays > 30).reduce((s, c) => s + c.balancePaise, 0);
  const max = Math.max(1, ...(d?.buckets ?? []).map((b) => b.totalPaise));
  const msg = (n: string, p: number) => `Namaste ${n}, a gentle reminder from ${me?.garage.name ?? tr("the garage")}: ${formatPaise(p)} is pending. Thank you.`;
  const empty = d && rows.length === 0;
  return (
    <Page>
      <div className="flex flex-col gap-3">
        <ALink href="/app/reports" className="self-start">{tr("All reports")}</ALink>
        <TitleBlock title={tr("Udhaar ageing")} subtitle={tr("Who owes you money, grouped by how old the udhaar is. The older it gets, the harder it is to get back.")}>
          <button type="button" className={btnClass("secondary")} disabled={rows.length === 0} onClick={() => downloadCsv("udhaar-ageing.csv", rows.map((c) => ({ Customer: c.customer.name, Vehicle: c.plate ?? "", "Age (days)": c.ageDays, "Owed (₹)": c.balancePaise / 100, Bucket: c.bucket })))}>{tr("Download Excel")}</button>
          {canRemind && <button type="button" className={btnClass("secondary")} disabled={over.isPending} onClick={() => over.mutate()}>{tr("Remind everyone over 30 days")}</button>}
        </TitleBlock>
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? remind.error ?? over.error} />
      {bulk && <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]"><h2 className="m-0 font-sans text-[17px] font-[650]">{bulk.length === 0 ? tr("No one is over 30 days.") : tr("{a} reminder{b} logged. Open each to send on WhatsApp.", { a: bulk.length, b: bulk.length === 1 ? "" : "s" })}</h2>{bulk.map((c) => <a key={c.customer.id} target="_blank" rel="noreferrer" className="text-sm font-semibold" href={waLink(c.customer.phone, msg(c.customer.name, c.balancePaise))}>{c.customer.name} · {formatPaise(c.balancePaise)}</a>)}</section>}
      {d && (
        <div className={TILE_GRID}>
          <Tile label={tr("Total udhaar")} value={formatPaise(total)} note={rows.length ? (rows.length === 1 ? tr("1 customer") : tr("{a} customers", { a: rows.length })) : tr("No one owes you")} color={rows.length ? "#b42318" : "#15803d"} />
          <Tile label={tr("Oldest")} value={oldest ? tr("{a} days", { a: oldest.ageDays }) : tr("None")} note={oldest ? oldest.customer.name : tr("All clear")} />
          <Tile label={tr("Over 30 days")} value={formatPaise(over30)} note={rows.length ? tr("{a}% of the total", { a: total ? Math.round((over30 / total) * 100) : 0 }) : tr("Nothing late")} color={over30 ? "#b42318" : "#15803d"} />
          <Tile label={tr("Average age")} value={rows.length ? tr("{a} days", { a: d.averageAgeDays ?? 0 }) : tr("None")} note={rows.length ? tr("weighted by amount") : ""} />
        </div>
      )}
      {d && !empty && (
        <>
          <section aria-labelledby="b-h" className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-[18px]">
            <h2 id="b-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Udhaar by age")}</h2>
            {!!d.pendingPaise && <p className="m-0 text-sm text-ink-2">{tr("{a} is waiting for check. It is still counted here until you confirm it.", { a: formatPaise(d.pendingPaise) })}</p>}
            <div role="img" aria-label={`${d.buckets.map((b) => `${b.label}: ${formatPaise(b.totalPaise)}`).join(". ")}.`} className="grid grid-cols-4 items-end gap-4">
              {d.buckets.map((b) => (
                <div key={b.key} aria-hidden="true" className="flex flex-col gap-2">
                  <div className="flex h-[120px] items-end rounded-lg bg-[#faf8f4]"><div className="w-full rounded-lg" style={{ height: `${Math.round((b.totalPaise / max) * 120)}px`, background: B[b.key]?.bar ?? "#d4cec2" }} /></div>
                  <div className="flex flex-col"><span className="text-[13px] font-semibold text-ink-2">{tr(b.label)}</span><span className="text-lg font-bold tabular-nums">{formatPaise(b.totalPaise)}</span><span className="text-[13px] text-muted">{b.customers === 0 ? tr("No one here") : (b.customers === 1 ? tr("1 customer") : tr("{a} customers", { a: b.customers }))}</span></div>
                </div>
              ))}
            </div>
            <span className={FOOT_NOTE}>{tr("Days are counted from the bill date.")}{d.buckets.find((b) => b.key === "60+")?.totalPaise === 0 ? tr(" Nothing is over 60 days right now.") : ""}</span>
          </section>
          <section aria-labelledby="p-h" className="flex flex-col gap-3">
            <h2 id="p-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Customers who owe you")}</h2>
            <TableShell label={tr("Udhaar by customer")} minW={760}>
              <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("Vehicle")}</span><span role="columnheader">{tr("Age")}</span><span role="columnheader" className="text-right">{tr("Owed")}</span><span role="columnheader">{tr("Bucket")}</span><span role="columnheader"><span className="sr-only">{tr("Action")}</span></span></div>
              {rows.map((c) => (
                <div role="row" key={c.customer.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
                  <span role="cell"><Link href={`/app/udhaar/${c.customer.id}`} className="font-semibold">{c.customer.name}</Link><br /><span className="text-[13px] text-muted">{c.customer.phone}</span></span>
                  <span role="cell">{c.plate ? <Plate plate={c.plate} size="sm" /> : "—"}</span>
                  <span role="cell">{tr("{a} days", { a: c.ageDays })}</span>
                  <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(c.balancePaise)}</span>
                  <span role="cell"><Chip tone={B[c.bucket]?.tone ?? "received"}>{tr(d.buckets.find((b) => b.key === c.bucket)?.label ?? c.bucket)}</Chip></span>
                  <span role="cell" className="text-right">{canRemind && <a target="_blank" rel="noreferrer" href={waLink(c.customer.phone, msg(c.customer.name, c.balancePaise))} onClick={() => remind.mutate(c.customer.id)} className={btnClass("small")}>{tr("Remind")}</a>}</span>
                </div>
              ))}
            </TableShell>
            <span className={FOOT_NOTE}>{tr("Open a name to see the full ledger or")} <Link href="/app/udhaar">{tr("record a payment from the Udhaar page")}</Link>{tr(". Reminders go from your own WhatsApp number.")}</span>
          </section>
        </>
      )}
      {empty && (
        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-12 text-center"><h2 className="m-0 font-heading text-2xl font-bold">{tr("No udhaar. Nice.")}</h2><p className="m-0 text-[15px] text-ink-2">{tr("Every customer has paid. When you give udhaar on a bill it will show up here, grouped by age.")}</p><Link href="/app/udhaar" className={btnClass("secondary")}>{tr("Go to Udhaar")}</Link></section>
      )}
    </Page>
  );
}
