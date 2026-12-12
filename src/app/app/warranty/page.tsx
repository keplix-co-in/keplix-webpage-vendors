"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiE } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { NoAccess, Page, Plate, Segmented, Tile, TILE_GRID, TitleBlock, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";

const W = "grid-cols-[90px_minmax(0,1.6fr)_150px_minmax(0,1fr)_110px_110px_90px]";
const Cm = "grid-cols-[80px_90px_minmax(0,1.6fr)_150px_minmax(0,1.2fr)_110px_100px]";

export default function WarrantyPage() {
  const can = useCan(); const { data: me } = useMe();
  const [tab, setTab] = useState<"w" | "c">("w");
  const allowed = can("appointments.manage") || can("reports.view");
  const q = useQuery({ queryKey: ["warranty"], queryFn: apiE.warranty, enabled: allowed });
  if (!allowed) return <Page><NoAccess need="View warranty and comebacks" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data; const s = d?.summary;
  return (
    <Page>
      <TitleBlock title="Warranty and comebacks" subtitle="What the garage promised to fix again for free, and the cars that came back with the same problem within 30 days." />
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {d && s && (<>
        <div className={TILE_GRID}>
          <Tile label="Under warranty now" value={s.underWarranty} note="Parts and labour promises" />
          <Tile label="Expiring in 30 days" value={s.expiringSoon} note="Tell the customer or fix early" />
          <Tile label="Comebacks, 30 days" value={`${s.comebacks} of ${s.jobs30}`} note={`About ${s.comebackPercent}% of jobs`} />
          <Tile label="Cost of comebacks" value={s.comebackCostPaise !== undefined ? formatPaise(s.comebackCostPaise) : "•••"} note="Parts and labour the garage absorbed" />
        </div>
        <Segmented label="Warranty views" value={tab} onChange={setTab} options={[{ value: "w", label: `Under warranty (${s.underWarranty})` }, { value: "c", label: `Comebacks (${s.comebacks})` }]} />
        {tab === "w" ? (
          <section aria-labelledby="w-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <h2 id="w-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Under warranty</h2>
            <div role="table" aria-label="Warranties" className="flex flex-col overflow-x-auto"><div style={{ minWidth: 820 }}>
              <div role="row" className={`grid gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2 ${W}`}><span role="columnheader">Job</span><span role="columnheader">Covered item</span><span role="columnheader">Vehicle</span><span role="columnheader">Customer</span><span role="columnheader">Given on</span><span role="columnheader">Expires</span><span role="columnheader">Left</span></div>
              {d.warranties.map((w, i) => (
                <div key={i} role="row" className={`grid items-center gap-3 border-t border-[#f0ece4] px-1 py-3 text-[15px] ${W}`}>
                  <Link role="cell" href={`/app/jobs/${w.jobId}`} className="font-mono text-[13px] font-semibold">{jobNo(w.jobNumber)}</Link>
                  <span role="cell" className="flex flex-col"><span className="font-semibold">{w.item}</span><span className="text-[13px] text-muted">{w.terms}</span></span>
                  <span role="cell">{w.plate && <Plate plate={w.plate} size="sm" />}</span>
                  <span role="cell">{w.customer.name}</span>
                  <span role="cell" className="text-ink-2">{fmtDate(w.givenAt)}</span>
                  <span role="cell" className="text-ink-2">{fmtDate(w.expiresAt)}</span>
                  <span role="cell"><span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={w.daysLeft <= 30 ? { background: "#fdf0c8", color: "#7a4b05" } : { background: "#d8f3e1", color: "#135c32" }}>{w.daysLeft} days</span></span>
                </div>
              ))}
              {d.warranties.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">Nothing is under warranty yet. It appears here once a bill is issued.</div>}
            </div></div>
            <p className="m-0 text-[13px] text-muted">Default terms on every bill: parts follow the maker warranty ({d.terms.partMonths} months), labour is covered for {d.terms.labourDays} days. Change this in Job settings.</p>
          </section>
        ) : (
          <section aria-labelledby="c-h" className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
            <h2 id="c-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Comebacks</h2>
            <div role="table" aria-label="Comebacks" className="flex flex-col overflow-x-auto"><div style={{ minWidth: 820 }}>
              <div role="row" className={`grid gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2 ${Cm}`}><span role="columnheader">Job</span><span role="columnheader">Original</span><span role="columnheader">What came back</span><span role="columnheader">Vehicle</span><span role="columnheader">Mechanic</span><span role="columnheader">Days after</span><span role="columnheader">Cost</span></div>
              {d.comebacks.map((b) => (
                <div key={b.jobId} role="row" className={`grid items-center gap-3 border-t border-[#f0ece4] px-1 py-3 text-[15px] ${Cm}`}>
                  <Link role="cell" href={`/app/jobs/${b.jobId}`} className="font-mono text-[13px] font-semibold">{jobNo(b.jobNumber)}</Link>
                  <Link role="cell" href={`/app/jobs/${b.originalJobId}`} className="font-mono text-[13px] font-semibold">{jobNo(b.originalNumber)}</Link>
                  <span role="cell" className="flex flex-col"><span className="font-semibold">{b.issue}</span>{b.note && <span className="text-[13px] text-muted">{b.note}</span>}</span>
                  <span role="cell">{b.plate && <Plate plate={b.plate} size="sm" />}</span>
                  <span role="cell">{b.mechanic ?? "—"}</span>
                  <span role="cell">{b.daysAfter} days</span>
                  <span role="cell" className="tabular-nums">{b.costPaise !== undefined ? formatPaise(b.costPaise) : "•••"}</span>
                </div>
              ))}
              {d.comebacks.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-2">No comebacks in the last 30 days.</div>}
            </div></div>
            <p className="m-0 text-[13px] text-muted">A comeback is the same vehicle back within 30 days for the same complaint. The comeback job is billed at ₹0 and its cost is counted against the original job and mechanic. Open a row to see both job cards{d.comebacks[0] ? <>: <Link href={`/app/jobs/${d.comebacks[0].jobId}`} className="font-semibold">{jobNo(d.comebacks[0].jobNumber)} job card</Link></> : null}.</p>
          </section>
        )}
      </>)}
      <p className="m-0 text-[13px] text-muted">Owner and Manager see and log warranty claims. Accountant can read the costs but not change anything. Mechanics do not see this page; their comeback count appears in the Owner&apos;s mechanic report.</p>
    </Page>
  );
}
