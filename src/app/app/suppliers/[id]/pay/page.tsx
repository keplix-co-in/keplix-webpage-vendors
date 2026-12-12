"use client";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMode } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtDate, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, Crumb, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, Textarea } from "@/components/ui";

const MODES: { v: PayMode; l: string }[] = [{ v: "upi", l: "UPI" }, { v: "bank", l: "Bank transfer" }, { v: "cash", l: "Cash" }, { v: "cheque", l: "Cheque" }];
const REF: Record<PayMode, [string, string]> = {
  upi: ["UTR number", "From the UPI app receipt. 12 digits."], bank: ["Bank reference (UTR / NEFT)", "Reference number is needed to match this payment with your bank statement."],
  cash: ["Reference (not needed for cash)", "Nothing to type for cash."], cheque: ["Cheque number", "Reference number is needed to match this payment with your bank statement."],
};

/**
 * Pay supplier board. Needs suppliers.pay (Owner, Accountant; Manager and Mechanic cannot). Bill amounts are money fields, so the
 * page also needs stock.costs. One payment per ticked bill is posted, oldest first, so each bill's balance stays right.
 * The app never moves money: pay from your own UPI or bank app, then record it here.
 */
export default function PaySupplier({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const ok = can("suppliers.pay") && can("stock.costs");
  const d = useQuery({ queryKey: ["supplier", id], queryFn: () => api.supplier(id), enabled: ok });
  const [sel, setSel] = useState<Record<string, boolean> | null>(null); const [mode, setMode] = useState<PayMode>("upi");
  const [amount, setAmount] = useState<string | null>(null); const [ref, setRef] = useState(""); const [note, setNote] = useState(""); const [done, setDone] = useState("");
  const open = (d.data?.bills ?? []).filter((b) => (b.totalPaise ?? 0) > (b.paidPaise ?? 0)).sort((a, b) => a.billDate.localeCompare(b.billDate));
  const owe = (b: (typeof open)[number]) => (b.totalPaise ?? 0) - (b.paidPaise ?? 0);
  const picked = open.filter((b) => (sel ?? (open[0] ? { [open[0].id]: true } : {}))[b.id]);
  const pickedSum = picked.reduce((s, b) => s + owe(b), 0);
  const paise = amount === null ? pickedSum : rupeesToPaise(amount) ?? 0;
  const [refLabel, refHelp] = REF[mode];
  const needRef = mode !== "cash"; const refBad = needRef && ref.trim().length < 3 && mode !== "upi";
  const pay = useMutation({
    mutationFn: async () => {
      let left = paise;
      for (const b of picked) { if (left <= 0) break; const part = Math.min(left, owe(b)); await api.paySupplier(id, { amountPaise: part, mode, ref: ref.trim() || undefined, purchaseBillId: b.id }); left -= part; }
    },
    onSuccess: () => { setDone(`Saved. Payment of ${formatPaise(paise)} recorded on ${fmtDate(todayIST())}.`); setSel({}); setAmount(null); setRef(""); setNote(""); void qc.invalidateQueries({ queryKey: ["supplier", id] }); void qc.invalidateQueries({ queryKey: ["suppliers"] }); void qc.invalidateQueries({ queryKey: ["supplier-summary"] }); },
  });
  if (!ok) return <NoAccess need="Record supplier payments" person={me.data?.user.name} role={me.data?.role.name} />;
  const name = d.data?.supplier.name ?? "the supplier";
  const total = open.reduce((s, b) => s + owe(b), 0);
  const cant = picked.length === 0 || paise <= 0 || paise > pickedSum || refBad || pay.isPending;
  const toggle = (bid: string) => { setDone(""); setSel({ ...(sel ?? (open[0] ? { [open[0].id]: true } : {})), [bid]: !(sel ?? (open[0] ? { [open[0].id]: true } : {}))[bid] }); setAmount(null); };
  const after = open.map((b) => {
    const before = picked.slice(0, picked.findIndex((p) => p.id === b.id)).reduce((s, x) => s + owe(x), 0);
    const isOn = picked.some((p) => p.id === b.id);
    return { b, part: isOn ? Math.max(0, Math.min(paise - before, owe(b))) : 0 };
  });
  return (
    <div className="flex flex-col gap-6">
      <Crumb href={`/app/suppliers`} label="Suppliers" here={name} />
      <PageHeader title="Pay supplier" subtitle={`Record money you paid to ${name} and match it to their bills.`} />
      {d.isLoading && <Loading />}
      {d.error && <ErrorState what="supplier" error={d.error} onRetry={() => d.refetch()} />}
      {d.data && (
        <div className="flex flex-wrap items-start gap-5">
          <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-5">
            <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="text-lg font-bold">1. Which bills are you paying?</h2>
              {open.length === 0 && <span className="text-sm font-semibold text-ok">Nothing due. All bills are paid.</span>}
              {open.map((b) => { const on = picked.some((p) => p.id === b.id); return (
                <label key={b.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 ${on ? "border-accent bg-[#fff8f2]" : "border-line bg-white"}`}>
                  <input type="checkbox" className="size-5" checked={on} onChange={() => toggle(b.id)} />
                  <span className="flex min-w-0 flex-1 flex-col"><span className="font-semibold">{b.billNo}</span><span className="text-[13px] text-ink-2">Bill of {fmtDate(b.billDate)} · {formatPaise(b.totalPaise)}</span></span>
                  <span className="font-bold tabular-nums">{formatPaise(owe(b))}</span>
                </label>); })}
              <span className="text-[13px] text-muted">Tick one or more bills. The amount below fills in for you.</span>
            </section>
            <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="text-lg font-bold">2. How did you pay?</h2>
              <div role="group" aria-label="Payment mode" className="flex flex-wrap gap-2">
                {MODES.map((m) => <button key={m.v} type="button" aria-pressed={mode === m.v} onClick={() => { setMode(m.v); setDone(""); }} className={`min-h-11 rounded-full border px-4 text-sm font-[650] ${mode === m.v ? "border-ink bg-ink text-[#faf8f4]" : "border-line bg-white"}`}>{m.l}</button>)}
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <Field label="Amount paid (₹)" hint="Pay less than the bills to leave a balance."><Input type="number" min="0" step="0.01" value={amount ?? (pickedSum ? String(pickedSum / 100) : "")} onChange={(e) => { setAmount(e.target.value); setDone(""); }} /></Field>
                <Field label={refLabel} hint={refHelp} error={refBad && ref ? refHelp : null}><Input value={ref} disabled={mode === "cash"} maxLength={60} onChange={(e) => setRef(e.target.value)} /></Field>
                <Field label="Paid on" hint="Saved as today."><Input readOnly value={fmtDate(todayIST())} /></Field>
              </div>
              <Field label="Note (optional)" hint="Kept on this screen only; the ledger shows the reference."><Textarea rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </section>
            <section className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-[22px]">
              <h2 className="text-lg font-bold">3. Ledger after this payment</h2>
              <div className="grid grid-cols-4 gap-2.5 px-1 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2"><span>Bill</span><span className="text-right">Outstanding now</span><span className="text-right">This payment</span><span className="text-right">Left after</span></div>
              {after.map(({ b, part }) => <div key={b.id} className="grid grid-cols-4 gap-2.5 border-t border-line-soft px-1 py-2.5 text-[15px]"><span>{b.billNo}</span><span className="text-right tabular-nums">{formatPaise(owe(b))}</span><span className="text-right tabular-nums">{part ? formatPaise(part) : ""}</span><span className="text-right tabular-nums">{formatPaise(owe(b) - part)}</span></div>)}
              <span className="flex justify-between border-t border-line-soft pt-2 font-bold"><span>You will owe {name}</span><span className={total - paise ? "text-bad" : "text-ok"}>{formatPaise(Math.max(total - Math.min(paise, pickedSum), 0))}</span></span>
            </section>
          </div>
          <aside className="flex min-w-[260px] flex-1 flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
            <h2 className="text-lg font-bold">This payment</h2>
            <span className="flex justify-between text-sm"><span className="text-ink-2">Bills picked</span><span>{picked.length}</span></span>
            <span className="flex justify-between text-sm"><span className="text-ink-2">Paying by</span><span>{MODES.find((m) => m.v === mode)?.l}</span></span>
            <span className="flex justify-between border-t border-line-soft pt-2 font-bold"><span>Amount</span><span className="tabular-nums">{formatPaise(paise)}</span></span>
            <Button disabled={cant} onClick={() => { setDone(""); pay.mutate(); }}>Save payment</Button>
            <span role="status" className="text-sm text-ink-2">{done || (picked.length === 0 ? "Pick at least one bill." : paise > pickedSum ? "Amount is more than the bills picked." : refBad ? "Add the reference number to save." : "Check the details, then save.")}</span>
            <ErrorNote error={pay.error} />
            <span className="text-[13px] text-muted">Pay from your own UPI or bank app first, then record it here. KEPLIX never moves the money. Cash payments also go into today&apos;s cash book.</span>
          </aside>
        </div>
      )}
      <p className="text-[13px] text-muted">Owner and Accountant can record supplier payments. Manager and Mechanic cannot.</p>
    </div>
  );
}
