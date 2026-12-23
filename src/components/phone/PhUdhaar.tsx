"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { PhDenied } from "./index";

/** Ph-Udhaar: outstanding total, three counts, a card per customer with Remind on WhatsApp / Got payment, Remind all who are late. */
export function PhUdhaar() {
  const tr = useT();
  const can = useCan(); const qc = useQueryClient();
  const allowed = can("udhaar.view");
  const q = useQuery({ queryKey: ["udhaar", "page"], queryFn: () => api.udhaarPage(), enabled: allowed });
  const remind = useMutation({ mutationFn: (id: string) => api.udhaarRemind(id, "whatsapp"), onSuccess: () => void qc.invalidateQueries({ queryKey: ["udhaar"] }) });
  const bulk = useMutation({ mutationFn: () => api.udhaarRemindOver(30), onSuccess: () => void qc.invalidateQueries({ queryKey: ["udhaar"] }) });
  if (!allowed) return <PhDenied text={tr("Customer dues are for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles.")} />;
  const d = q.data; const rows = d?.customers ?? []; const late = rows.filter((r) => r.ageDays > 30);
  const manage = can("udhaar.manage");
  return (
    <div className="flex flex-col gap-4">
      <Link href="/app/bills" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>{tr("Money")}</Link>
      <div className="flex flex-col gap-1"><h1 className="m-0 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">{tr("Customer dues")}</h1><p className="m-0 text-sm text-ink-2">{tr("Who owes the garage, and for how long.")}</p></div>
      {d && rows.length > 0 && (<>
        <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4"><span className="text-[13px] font-semibold text-ink-2">{tr("Outstanding")}</span><span className="font-heading text-4xl font-bold tabular-nums text-[#b42318]">{formatPaise(d.totalPaise)}</span>
          {!!d.pendingPaise && <span className="text-[13px] text-muted">{tr("{a} waiting for check", { a: formatPaise(d.pendingPaise) })}</span>}
          <div aria-hidden className="flex h-3 overflow-hidden rounded-full bg-[#efece5]">{d.buckets.map((b, i) => b.totalPaise > 0 && <span key={b.key} style={{ width: `${(b.totalPaise / d.totalPaise) * 100}%`, background: ["#15803d", "#b7791f", "#c2410c", "#b42318"][i] ?? "#b42318" }} />)}</div>
          <div className="flex justify-between text-[13px] text-ink-2"><span>{tr("{a} customers", { a: rows.length })}</span>{d.oldest && <span>{tr("Oldest: {a} days", { a: d.oldest.ageDays })}</span>}</div></section>
        <div className="flex gap-2 text-[13px] font-semibold"><span className="rounded-full bg-[#efece5] px-3 py-1.5">{tr("All {a}", { a: rows.length })}</span><span className="rounded-full bg-[#fde0dc] px-3 py-1.5 text-[#9b1c1c]">{tr("Over 30 days {a}", { a: late.length })}</span></div>
        <section className="flex flex-col gap-2.5">{rows.map((u) => (
          <div key={u.customer.id} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5">
            <div className="flex items-baseline justify-between gap-2"><span className="flex flex-col"><Link href={`/app/udhaar/${u.customer.id}`} className="kx-name text-base font-[650] text-ink">{u.customer.name}</Link><span className="text-[13px]" style={{ color: u.ageDays > 30 ? "#b42318" : "#3b362f" }}>{tr("{a} days", { a: u.ageDays })}</span></span><span className="text-[17px] font-bold tabular-nums">{formatPaise(u.balancePaise)}</span></div>
            {manage && <div className="grid grid-cols-2 gap-2"><button type="button" disabled={remind.isPending} onClick={() => remind.mutate(u.customer.id)} className="min-h-12 cursor-pointer rounded-xl border border-[#d4cec2] bg-white text-sm font-semibold">{tr("Remind on WhatsApp")}</button><Link href={`/app/udhaar/${u.customer.id}`} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent text-sm font-semibold text-white no-underline">{tr("Got payment")}</Link></div>}
          </div>))}</section>
        {manage && late.length > 0 && <button type="button" disabled={bulk.isPending} onClick={() => bulk.mutate()} className="min-h-12 cursor-pointer rounded-xl border-0 bg-ink text-[15px] font-semibold text-paper">{tr("Remind all who are late ({a})", { a: late.length })}</button>}
        <span className="text-[13px] text-ink-2">{tr("Reminders go from the garage WhatsApp number with a pay link.")}</span></>)}
      {d && rows.length === 0 && <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-5 py-8 text-center"><span className="text-base font-[650]">{tr("No dues. Nice.")}</span><span className="text-sm text-ink-2">{tr("Every customer has paid. New dues show here when you save a part payment.")}</span></section>}
      <Link href="/app/udhaar?desk=1" className="text-center text-sm font-semibold text-ink">{tr("Open ageing and settings on desk")}</Link>
    </div>
  );
}
