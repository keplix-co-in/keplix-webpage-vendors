"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { PhDenied, PhEmpty, PhTitle } from "./index";

/** Ph-Money: collected today, UTRs to confirm, udhaar due with a Remind button. */
const hm = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase() : "");
export function PhMoney() {
  const [now] = useState(() => Date.now());
  const can = useCan(); const qc = useQueryClient();
  const allowed = can("payments.view");
  const sum = useQuery({ queryKey: ["today", "summary"], queryFn: api.todaySummary, enabled: allowed });
  const pending = useQuery({ queryKey: ["payments", "pending"], queryFn: () => api.payments("pending"), enabled: allowed });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["today"] }); void qc.invalidateQueries({ queryKey: ["bills"] }); };
  const ok = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: refresh });
  const no = useMutation({ mutationFn: (id: string) => api.rejectPayment(id), onSuccess: refresh });
  const remind = useMutation({ mutationFn: (id: string) => api.udhaarRemind(id, "whatsapp"), onSuccess: () => void qc.invalidateQueries({ queryKey: ["today"] }) });
  if (!allowed) return <PhDenied text="Money is for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles." />;
  const m = sum.data?.money; const total = m?.collectedPaise ?? 0; const upiPct = total ? Math.round(((m?.upiPaise ?? 0) / total) * 100) : 0;
  const ud = sum.data?.udhaar; const utrs = pending.data ?? [];
  return (
    <div className="flex flex-col gap-4">
      <PhTitle title="Money today" sub="What came in, what is waiting, who owes." />
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
        <span className="text-[13px] font-semibold text-ink-2">Collected today</span>
        <span className="font-heading text-[38px] font-bold tabular-nums tracking-[-0.02em] text-[#15803d]">{formatPaise(total)}</span>
        <div aria-hidden className="flex h-3 overflow-hidden rounded-full bg-[#efece5]"><span className="bg-accent" style={{ width: `${upiPct}%` }} /><span className="bg-ink" style={{ width: total ? `${100 - upiPct}%` : 0 }} /></div>
        <div className="flex justify-between text-sm tabular-nums"><span><b className="font-[650]">UPI</b> {formatPaise(m?.upiPaise ?? 0)}</span><span><b className="font-[650]">Cash</b> {formatPaise(m?.cashPaise ?? 0)}</span></div>
        <div className="flex justify-between gap-3 text-[13px] text-ink-2"><span>{m?.expensesPaise !== undefined ? `Expenses ${formatPaise(m.expensesPaise)}` : ""}</span><span className="text-right">UPI goes straight to your garage. We take ₹0.</span></div>
      </section>
      {utrs.length > 0 && (
        <section className="flex flex-col gap-2.5"><h2 className="m-0 text-base font-[650]">UTRs to confirm</h2>
          {utrs.map((p) => (
            <article key={p.id} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5">
              <div className="flex items-baseline justify-between gap-2"><span className="text-[15px] font-[650]">{p.bill?.customer?.name ?? "Customer"}</span><span className="text-[17px] font-bold tabular-nums">{formatPaise(p.amountPaise)}</span></div>
              <span className="font-mono text-[13px] text-ink-2">UTR {p.utr ?? "not typed"}</span>
              <span className="text-[13px] text-muted">{p.createdAt ? `Typed at ${hm(p.createdAt)}` : ""}</span>
              {can("payments.confirm") && <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={ok.isPending} onClick={() => ok.mutate(p.id)} className="min-h-12 cursor-pointer rounded-xl border-0 bg-accent text-[15px] font-semibold text-white">Confirm</button>
                <button type="button" disabled={no.isPending} onClick={() => no.mutate(p.id)} className="min-h-12 cursor-pointer rounded-xl border border-[#f0b8b0] bg-white text-[15px] font-semibold text-[#9b1c1c]">Reject</button>
              </div>}
            </article>))}
        </section>)}
      <section className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-3.5">
        <div className="flex items-baseline justify-between pb-1.5"><h2 className="m-0 text-base font-[650]">Udhaar due</h2><span className="text-base font-bold tabular-nums text-[#b42318]">{formatPaise(ud?.totalPaise ?? 0)}</span></div>
        {(ud?.rows ?? []).map((r) => { const days = Math.max(0, Math.floor((now - new Date(r.oldestIssuedAt).getTime()) / 86_400_000)); return (
          <div key={r.customer.id} className="flex min-h-14 items-center justify-between gap-2.5 border-t border-line-soft py-1.5">
            <span className="flex min-w-0 flex-col gap-0.5"><span className="text-[15px] font-semibold">{r.customer.name}</span><span className="text-[13px]" style={{ color: days > 30 ? "#b42318" : days > 7 ? "#7a4b05" : "#3b362f" }}>{days} days</span></span>
            <span className="text-[15px] font-[650] tabular-nums">{formatPaise(r.balancePaise)}</span>
            {can("udhaar.manage") && <button type="button" disabled={remind.isPending} onClick={() => remind.mutate(r.customer.id)} className="min-h-11 cursor-pointer rounded-[10px] border border-[#d4cec2] bg-white px-3.5 text-sm font-semibold">Remind</button>}
          </div>); })}
        {ud && ud.rows.length === 0 && <PhEmpty>Nobody owes the garage.</PhEmpty>}
      </section>
    </div>
  );
}
