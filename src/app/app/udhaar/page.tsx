"use client";
import { useT, tk } from "@/lib/i18n";
import { PhoneSplit } from "@/components/phone";
import { PhUdhaar } from "@/components/phone/PhUdhaar";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type UdhaarCustomer, type UdhaarSettings } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { FILTER_INPUT, FOOT_NOTE, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { downloadCsv, waLink } from "@/lib/moneyUi";

const GRID = "grid-cols-[minmax(0,1.6fr)_60px_minmax(0,.9fr)_minmax(0,.9fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.6fr)]";
const BUCKET_COLOR = ["#d8b97a", "#e08a4a", "#b42318", "#7a1313"];
const agoText = (iso: string | null, tr: (en: string, vars?: Record<string, string | number>) => string) => { if (!iso) return tr("Not yet"); const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000); return d <= 0 ? tr("Today") : d === 1 ? tr("Yesterday") : tr("{a} days ago", { a: d }); };
const SCHED: { k: keyof UdhaarSettings["schedule"]; t: string; d: string }[] = [
  { k: "first", t: tk("First reminder"), d: tk("3 days after the bill") },
  { k: "repeat", t: tk("Then every"), d: tk("7 days, polite WhatsApp in Hindi or English as the customer prefers") },
  { k: "stop", t: tk("Stop after"), d: tk("4 reminders, then it shows red for you to call") },
  { k: "window", t: tk("Send between"), d: tk("10 am and 7 pm only, never on Sunday") },
];

function UdhaarDesk() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("udhaar.view"); const owner = can("roles.manage");
  const q = useQuery({ queryKey: ["udhaar", "page"], queryFn: () => api.udhaarPage(), enabled: allowed });
  const [sent, setSent] = useState<Record<string, boolean>>({});
  const [editSched, setEditSched] = useState(false);
  const [bulk, setBulk] = useState<{ customer: { id: string; name: string; phone?: string | null }; balancePaise: number }[] | null>(null);
  const remind = useMutation({ mutationFn: (id: string) => api.udhaarRemind(id, "whatsapp"), onSuccess: (_r, id) => { setSent((s) => ({ ...s, [id]: true })); void qc.invalidateQueries({ queryKey: ["udhaar"] }); } });
  const save = useMutation({ mutationFn: (b: Partial<UdhaarSettings>) => api.udhaarSettings(b), onSuccess: () => qc.invalidateQueries({ queryKey: ["udhaar"] }) });
  const bulkRemind = useMutation({ mutationFn: () => api.udhaarRemindOver(30), onSuccess: (r) => { setBulk(r.customers); void qc.invalidateQueries({ queryKey: ["udhaar"] }); } });
  if (!allowed) return <Page><NoAccess need={tr("View dues")} phone={tr("Customer dues are for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles.")} role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data;
  const rows = d?.customers ?? [];
  const canManage = can("udhaar.manage");
  const msg = (c: UdhaarCustomer) => `Namaste ${c.customer.name}, a gentle reminder from ${me?.garage.name ?? "the garage"}: ${formatPaise(c.balancePaise)} is pending. Thank you.`;
  const ico = (p: string) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p} /></svg>;
  return (
    <Page>
      <TitleBlock title={tr("Dues")} subtitle={tr("Who owes you money, how old it is, and a one-tap WhatsApp reminder.")}>
        {can("money.view") && <button type="button" className={btnClass("secondary")} disabled={rows.length === 0} onClick={() => downloadCsv("customer-dues.csv", rows.map((c) => ({ Customer: c.customer.name, Phone: c.customer.phone ?? "", Bills: c.billCount, "Owing since (days)": c.ageDays, "Amount (₹)": c.balancePaise / 100, "Credit limit (₹)": c.limitPaise / 100 })))}>{ico("M12 3v12M7 10l5 5 5-5M4 21h16")}{tr("Export list")}</button>}
        {canManage && <button type="button" className={btnClass("secondary")} disabled={bulkRemind.isPending} onClick={() => bulkRemind.mutate()}>{ico("M4 20l1.5-4A8 8 0 1 1 9 19z")}{tr("Remind everyone over 30 days")}</button>}
      </TitleBlock>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? remind.error ?? save.error ?? bulkRemind.error} />
      {bulk && (
        <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]" aria-label={tr("Reminders to send")}>
          <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{bulk.length === 0 ? tr("No one is over 30 days. Nice.") : tr("{a} reminder{b} logged. Open each to send on WhatsApp.", { a: bulk.length, b: bulk.length === 1 ? "" : "s" })}</h2>
          {bulk.map((c) => <a key={c.customer.id} target="_blank" rel="noreferrer" className="text-sm font-semibold" href={waLink(c.customer.phone, `Namaste ${c.customer.name}, a gentle reminder from ${me?.garage.name ?? "the garage"}: ${formatPaise(c.balancePaise)} is pending. Thank you.`)}>{c.customer.name} · {formatPaise(c.balancePaise)}</a>)}
        </section>
      )}
      {d && (
        <>
          <section aria-label={tr("Total outstanding")} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[18px]">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col"><span className="text-[13px] font-semibold text-ink-2">{tr("Total outstanding")}</span><span className="font-heading text-[40px] font-bold leading-none tracking-[-0.02em] tabular-nums text-bad">{formatPaise(d.totalPaise)}</span></div>
              <span className="text-sm text-ink-2">{rows.length === 1 ? tr("{n} customer", { n: 1 }) : tr("{n} customers", { n: rows.length })}{d.oldest ? tr(" · oldest is {a} at {b} days", { a: d.oldest.name, b: d.oldest.ageDays }) : ""}{d.pendingPaise ? tr(" · {a} waiting for check", { a: formatPaise(d.pendingPaise) }) : ""}</span>
            </div>
            <div role="img" aria-label={`${tr("Ageing")}: ${d.buckets.map((b) => `${b.label} ${b.totalPaise ? formatPaise(b.totalPaise) : tr("none")}`).join(", ")}`} className="flex h-3 overflow-hidden rounded-full bg-[#f2efe8]">
              {d.buckets.map((b, i) => b.totalPaise > 0 && <span key={b.key} style={{ width: `${(b.totalPaise / d.totalPaise) * 100}%`, background: BUCKET_COLOR[i] }} />)}
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
              {d.buckets.map((b, i) => <div key={b.key} className="flex flex-col gap-0.5"><span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2"><span className="size-2.5 rounded-sm" style={{ background: BUCKET_COLOR[i] }} />{tr(b.label)}</span><span className="text-lg font-bold tabular-nums">{formatPaise(b.totalPaise)}</span><span className="text-[13px] text-muted">{b.names.length ? b.names.join(", ") : i === 3 ? tr("None. Keep it that way.") : tr("No one")}</span></div>)}
            </div>
          </section>
          <TableShell label={tr("Dues by customer")} minW={980}>
            <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("Bills")}</span><span role="columnheader">{tr("Owing since")}</span><span role="columnheader" className="text-right">{tr("Amount")}</span><span role="columnheader">{tr("Credit limit")}</span><span role="columnheader">{tr("Last reminder")}</span><span role="columnheader"><span className="sr-only">{tr("Actions")}</span></span></div>
            {rows.map((c) => {
              const done = sent[c.customer.id];
              return (
                <div role="row" key={c.customer.id} className={`${TABLE_ROW} ${GRID} text-[15px]`}>
                  <span role="cell" className="flex flex-col"><Link href={`/app/udhaar/${c.customer.id}`} className="kx-name font-semibold">{c.customer.name}</Link><span className="text-[13px] text-muted">{[c.vehicleNote, c.billCount === 1 ? tr("1 bill") : tr("{a} bills", { a: c.billCount })].filter(Boolean).join(" · ")}</span></span>
                  <span role="cell">{c.billCount}</span>
                  <span role="cell" className="font-[650]" style={{ color: c.ageDays > 30 ? "#b42318" : "#3b362f" }}>{tr("{a} days", { a: c.ageDays })}</span>
                  <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(c.balancePaise)}</span>
                  <span role="cell" className="flex flex-col gap-1"><span className="text-[13px] text-ink-2">{tr("{a} limit · {b}%", { a: formatPaise(c.limitPaise), b: c.limitUsedPct })}</span><span className="h-1.5 overflow-hidden rounded-full bg-[#f2efe8]"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, c.limitUsedPct)}%`, background: c.limitUsedPct >= 80 ? "#b42318" : "#135c32" }} /></span></span>
                  <span role="cell" className="text-sm text-ink-2">{done ? tr("Just now") : agoText(c.lastReminderAt, tr)}</span>
                  <span role="cell" className="flex flex-wrap justify-end gap-2">
                    {canManage && <a target="_blank" rel="noreferrer" href={waLink(c.customer.phone, msg(c))} onClick={() => remind.mutate(c.customer.id)} className={`${btnClass("small")} ${done ? "!border-[#d8f3e1] !bg-[#d8f3e1] !text-[#135c32]" : ""}`}>{done ? tr("Reminder sent") : tr("Remind")}</a>}
                    {can("payments.record") && c.bills[0] && <Link href={`/app/bills/${c.bills[0].id}?pay=1`} className={btnClass("small")}>{tr("Record payment")}</Link>}
                  </span>
                </div>
              );
            })}
            {rows.length === 0 && <div className="px-4 py-8 text-center text-[15px] text-ink-2">{tr("No dues. Nice.")}</div>}
          </TableShell>
          <div className="flex flex-wrap items-start gap-5">
            <section aria-labelledby="rs-h" className="flex min-w-[300px] flex-[1_1_420px] flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
              <div className="flex items-center justify-between"><h2 id="rs-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Reminder schedule")}</h2>{owner ? <button type="button" className={btnClass("small")} onClick={() => setEditSched((v) => !v)}>{editSched ? tr("Done") : tr("Edit")}</button> : <span className="text-[13px] font-semibold text-muted">{tr("View only")}</span>}</div>
              {SCHED.map((s) => { const on = d.settings.schedule[s.k]; return (
                <div key={s.k} className="flex items-center justify-between gap-3 border-t border-[#f0ece4] pt-3 first-of-type:border-t-0"><div className="flex flex-col"><span className="text-[15px] font-semibold">{tr(s.t)}</span><span className="text-sm text-ink-2">{tr(s.d)}</span></div>
                  <button type="button" role="switch" aria-checked={on} aria-label={tr(s.t)} disabled={!editSched || save.isPending} onClick={() => save.mutate({ schedule: { [s.k]: !on } as UdhaarSettings["schedule"] })} className={`relative h-6 w-11 flex-none rounded-full border-0 ${on ? "bg-ok-bright" : "bg-line-strong"} ${editSched ? "cursor-pointer" : "cursor-default opacity-90"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} /></button></div>
              ); })}
              <span className={FOOT_NOTE}>{tr("Reminders go from your own WhatsApp number when you tap Remind.")}</span>
            </section>
            <section aria-labelledby="cl-h" className="flex min-w-[300px] flex-[1_1_420px] flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
              <h2 id="cl-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Credit limit")}</h2>
              <span className="text-sm leading-snug text-ink-2">{tr("A limit stops a customer’s dues from growing too big. When a new bill would cross the limit, the counter sees a warning before the car is handed over.")}</span>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {([["defaultLimitPaise", "lim-default", tr("Limit for new customers")], ["fleetLimitPaise", "lim-fleet", tr("Limit for fleets (3 or more vehicles)")]] as const).map(([k, id, label]) => (
                  <div key={k} className="flex flex-col gap-1.5"><label htmlFor={id} className="text-[13px] font-semibold text-ink-2">{label}</label>
                    <input id={id} key={`${k}-${d.settings[k]}`} defaultValue={`₹${d.settings[k] / 100}`} readOnly={!owner} className={FILTER_INPUT} onBlur={(e) => { const p = rupeesToPaise(e.target.value.replace("₹", "")); if (owner && p !== null && p !== d.settings[k]) save.mutate({ [k]: p }); }} /></div>
                ))}
              </div>
              <span className="text-[13px] text-muted">{tr("Change a single customer’s limit from their ledger. Only the owner can change limits.")}</span>
            </section>
          </div>
        </>
      )}
    </Page>
  );
}

export default function Udhaar() { return <PhoneSplit phone={<PhUdhaar />}><UdhaarDesk /></PhoneSplit>; }
