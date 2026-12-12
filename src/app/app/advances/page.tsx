"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type AdvanceDoc } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, FIELD_INPUT, FIELD_LABEL, FormSection, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { fmtDay } from "@/lib/moneyUi";

const GRID = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,.55fr)_minmax(0,.6fr)_minmax(0,1.2fr)_minmax(0,.7fr)_minmax(0,1.3fr)]";

export default function Advances() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("payments.view"); const act = can("bills.create");
  const q = useQuery({ queryKey: ["advances"], queryFn: () => api.advances(), enabled: allowed });
  const [open, setOpen] = useState(false); const [find, setFind] = useState(""); const [cid, setCid] = useState(""); const [jid, setJid] = useState(""); const [amt, setAmt] = useState(""); const [how, setHow] = useState<"cash" | "upi">("cash"); const [utr, setUtr] = useState(""); const [refund, setRefund] = useState("");
  const cust = useQuery({ queryKey: ["customers", find], queryFn: () => api.customers(find), enabled: allowed && open && find.length >= 2 });
  const jobs = useQuery({ queryKey: ["jobs", "all"], queryFn: () => api.jobs(), enabled: allowed && open });
  const refresh = () => void qc.invalidateQueries({ queryKey: ["advances"] });
  const take = useMutation({ mutationFn: () => api.takeAdvance({ customerId: cid, jobId: jid || undefined, amountPaise: rupeesToPaise(amt) ?? 0, method: how, utr: how === "upi" ? utr : undefined }), onSuccess: () => { setOpen(false); setAmt(""); setUtr(""); setCid(""); setFind(""); refresh(); } });
  const adjust = useMutation({ mutationFn: (id: string) => api.adjustAdvance(id), onSuccess: refresh });
  const refunded = useMutation({ mutationFn: (v: { id: string; mode: "cash" | "upi" }) => api.refundAdvance(v.id, v.mode), onSuccess: () => { setRefund(""); refresh(); } });
  if (!allowed) return <Page><NoAccess need="Advances" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data; const rows = d?.advances ?? []; const lr = d?.lastRefund;
  const status = (a: AdvanceDoc) => (a.status === "held" ? <Chip tone="estimate">Held</Chip> : a.status === "adjusted" ? <Chip tone="done">Adjusted</Chip> : <Chip tone="bad">Refunded</Chip>);
  return (
    <Page>
      <TitleBlock title="Advances" subtitle="Deposits customers paid at check-in, for parts or a big job. Each one is either taken off the final bill or given back.">
        {act && <button type="button" className={btnClass("primary")} onClick={() => setOpen(!open)}>Take an advance</button>}
      </TitleBlock>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? take.error ?? adjust.error ?? refunded.error} />
      <div className={TILE_GRID}>
        <Tile label="Held for customers" value={formatPaise(d?.heldPaise ?? 0)} note={`${d?.heldCount ?? 0} open advances`} />
        <Tile label="Adjusted this month" value={formatPaise(d?.adjustedMonthPaise ?? 0)} note="Taken off bills" color="#15803d" />
        <Tile label="Refunded this month" value={formatPaise(d?.refundedMonthPaise ?? 0)} note={lr ? `${lr.customerName}, by ${lr.refundMode}` : "None"} color="#7a4b05" />
      </div>
      {open && act && (
        <FormSection title="Take an advance">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
            <div className="flex flex-col gap-1.5"><label htmlFor="ad-c" className={FIELD_LABEL}>Customer</label><input id="ad-c" value={find} onChange={(e) => { setFind(e.target.value); setCid(""); }} placeholder="Search by name or number" className={FIELD_INPUT} />
              {(cust.data ?? []).slice(0, 4).map((c) => <button key={c.id} type="button" className={`text-left text-sm font-semibold ${cid === c.id ? "text-ok" : ""}`} onClick={() => { setCid(c.id); setFind(c.name); }}>{c.name}</button>)}</div>
            <div className="flex flex-col gap-1.5"><label htmlFor="ad-j" className={FIELD_LABEL}>Job (optional)</label><select id="ad-j" value={jid} onChange={(e) => setJid(e.target.value)} className={FIELD_INPUT}><option value="">No job yet</option>{(jobs.data ?? []).map((j) => <option key={j.id} value={j.id}>J-{j.number} · {j.vehicle?.plate}</option>)}</select></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="ad-a" className={FIELD_LABEL}>Amount (₹)</label><input id="ad-a" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="ad-h" className={FIELD_LABEL}>Paid by</label><select id="ad-h" value={how} onChange={(e) => setHow(e.target.value as "cash" | "upi")} className={FIELD_INPUT}><option value="cash">Cash</option><option value="upi">UPI</option></select></div>
            {how === "upi" && <div className="flex flex-col gap-1.5"><label htmlFor="ad-u" className={FIELD_LABEL}>UTR number</label><input id="ad-u" inputMode="numeric" maxLength={12} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono`} /><span className={HINT}>12 digits. {utr.length} of 12 typed.</span></div>}
          </div>
          <div className="flex gap-2.5"><button type="button" className={btnClass("primary")} disabled={take.isPending || !cid || !(rupeesToPaise(amt) ?? 0) || (how === "upi" && utr.length !== 12)} onClick={() => take.mutate()}>Save advance</button><button type="button" className={btnClass("secondary")} onClick={() => setOpen(false)}>Cancel</button></div>
        </FormSection>
      )}
      {!q.isLoading && rows.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-6 py-12 text-center"><span className="text-base font-semibold">No advances held. Nice and clean.</span><span className="text-sm text-ink-2">When a customer pays a deposit at check-in it will show here until the bill is made.</span></section>
      ) : (
        <TableShell label="Advances" minW={980}>
          <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Customer</span><span role="columnheader">Vehicle</span><span role="columnheader">Job</span><span role="columnheader" className="text-right">Taken</span><span role="columnheader">Adjusted against</span><span role="columnheader">Status</span><span role="columnheader"><span className="sr-only">Action</span></span></div>
          {rows.map((a) => (
            <div role="row" key={a.id} className={`${TABLE_ROW} ${GRID}`}>
              <span role="cell" className="font-semibold">{a.customerName}</span><span role="cell" className="text-sm">{a.plate ?? "—"}</span><span role="cell" className="text-sm">{a.jobNumber ? `J-${a.jobNumber}` : "—"}</span><span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(a.amountPaise)}</span>
              <span role="cell" className="text-sm text-ink-2">{a.status === "held" ? (a.jobId ? "Will adjust on the final bill" : "Not adjusted yet") : a.status === "adjusted" ? a.adjustedNote ?? "Adjusted" : `Refunded by ${a.refundMode}, ${fmtDay(a.refundedAt!.slice(0, 10))}`}</span>
              <span role="cell" className="flex flex-col gap-0.5">{status(a)}<span className="text-xs text-ink-2">Balance {formatPaise(a.status === "held" ? a.amountPaise : 0)}</span></span>
              <span role="cell" className="flex flex-wrap justify-end gap-1.5">{a.status === "held" && act && (refund === a.id
                ? <><button type="button" className={btnClass("small")} onClick={() => refunded.mutate({ id: a.id, mode: "cash" })}>Cash</button><button type="button" className={btnClass("small")} onClick={() => refunded.mutate({ id: a.id, mode: "upi" })}>UPI</button></>
                : <><button type="button" className={btnClass("small")} disabled={adjust.isPending} onClick={() => adjust.mutate(a.id)}>Adjust on bill</button><button type="button" className={btnClass("small")} onClick={() => setRefund(a.id)}>Refund</button></>)}</span>
            </div>
          ))}
        </TableShell>
      )}
      <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-5">
        <h2 className="m-0 font-sans text-[17px] font-[650]">How an advance works</h2>
        <ol className="m-0 flex list-none flex-col gap-1 p-0 text-[15px]"><li>1. Taken at check-in, with its own UTR or cash entry in Payments.</li><li>2. When the bill is made, press Adjust on bill and the amount is taken off what the customer pays.</li><li>3. If the job is cancelled, press Refund and pick cash or UPI.</li></ol>
        <span className="text-sm text-ink-2">An advance is never counted as sales until it is adjusted. Owner, Manager and Accountant can see this page; only Owner and Manager take or refund advances.</span>
        <span className="text-sm"><Link href="/app/payments" className="font-semibold">See all payments</Link> · <Link href="/app/payments/record" className="font-semibold">Record a payment</Link></span>
      </section>
    </Page>
  );
}
