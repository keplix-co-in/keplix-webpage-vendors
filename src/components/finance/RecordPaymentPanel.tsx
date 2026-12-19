"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Bill } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, HINT, btnClass } from "@/components/work";
import { MoneySplit, toSplit, type SplitText } from "@/components/jobflow/MoneySplit";
import { udhaarProblem } from "@/lib/jobflow";
import { formatPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";
import { billNo } from "@/lib/moneyUi";

const ZERO: SplitText = { cash: "", upi: "", card: "", udhaar: "" };

/**
 * Finance board "Bill detail": Record payment is a side panel on the bill (cash, UPI, card, udhaar; part payment is fine).
 * Owner, manager and accountant can use it (payments.record). The accountant cannot delete or change a bill: there is no such button here.
 * A customer-typed UTR waiting on this bill shows first with Confirm and Reject.
 */
export function RecordPaymentPanel({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const tr = useT();
  const qc = useQueryClient(); const can = useCan(); const { data: me } = useMe();
  const [text, setText] = useState<SplitText>(ZERO); const [due, setDue] = useState(""); const [utr, setUtr] = useState("");
  const pending = (bill.payments ?? []).filter((p) => p.status === "pending");
  const collectable = bill.balancePaise - pending.reduce((s, p) => s + p.amountPaise, 0);
  const split = toSplit(text);
  const problem = udhaarProblem(split, due, todayIST());
  const utrUsed = useQuery({ queryKey: ["utr-check", utr], queryFn: () => api.utrCheck(utr), enabled: /^\d{12}$/.test(utr) });
  const done = async () => { for (const k of ["bill", "bills", "payments", "udhaar", "today", "cash"]) await qc.invalidateQueries({ queryKey: [k] }); onClose(); };
  const save = useMutation({
    mutationFn: async () => {
      if (split.cash > 0) await api.recordPayment(bill.id, { method: "cash", amountPaise: split.cash });
      if (split.card > 0) { const p = await api.recordPayment(bill.id, { method: "card", amountPaise: split.card }); if (can("payments.confirm")) await api.confirmPayment(p.id); }
      if (split.upi > 0) { const p = await api.recordPayment(bill.id, { method: "upi", amountPaise: split.upi, utr }); if (can("payments.confirm")) await api.confirmPayment(p.id); }
      if (split.udhaar > 0) await api.recordPayment(bill.id, { method: "udhaar", amountPaise: split.udhaar, dueDate: due });
    },
    onSuccess: done,
  });
  const confirm = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: done });
  const reject = useMutation({ mutationFn: (id: string) => api.rejectPayment(id, "Money not received"), onSuccess: done });
  const total = split.cash + split.upi + split.card + split.udhaar;
  const needUtr = split.upi > 0 && !/^\d{12}$/.test(utr);
  const ok = total > 0 && total <= collectable && !problem && !needUtr && !utrUsed.data?.used;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" aria-label={tr("Close panel")} onClick={onClose} className="flex-1 cursor-pointer border-0 bg-[rgba(23,20,15,.35)]" />
      <aside role="dialog" aria-label={tr("Record payment")} className="flex w-[420px] max-w-full flex-col gap-3.5 overflow-y-auto bg-paper p-6 shadow-[-12px_0_32px_-18px_rgba(23,20,15,.4)]">
        <div className="flex items-center justify-between gap-2"><h2 className="m-0 font-heading text-[22px] font-bold">{tr("Record payment")}</h2><button type="button" onClick={onClose} className={btnClass("secondary")}>{tr("Close")}</button></div>
        <span className="text-sm text-ink-2">{tr("Bill")} {billNo(bill.number, bill.issuedAt, bill.invoiceNo)} {tr("· balance")} <b>{formatPaise(bill.balancePaise)}</b></span>
        {pending.map((p) => (
          <div key={p.id} className="flex flex-col gap-2 rounded-xl bg-[#fdf0c8] p-3.5 text-[#7a4b05]">
            <span className="text-sm font-semibold">{bill.customer?.name} {tr("typed UTR")} <span className="font-mono">{p.utr}</span> {tr("for")} {formatPaise(p.amountPaise)}{tr(". Check it in your bank app.")}</span>
            {can("payments.confirm") && <div className="flex flex-wrap gap-2"><button type="button" className={btnClass("primary")} disabled={confirm.isPending} onClick={() => confirm.mutate(p.id)}>{tr("Confirm payment")}</button><button type="button" className={btnClass("secondary")} disabled={reject.isPending} onClick={() => reject.mutate(p.id)}>{tr("Reject, money not received")}</button></div>}
          </div>
        ))}
        {collectable > 0 && <>
          <MoneySplit text={text} onChange={setText} total={collectable} dueDate={due} onDue={setDue} customer={bill.customer?.name} upiId={me?.garage.upiId} modes={me?.garage.payModes} problem={problem} />
          {split.upi > 0 && (
            <div className="flex flex-col gap-1.5"><label htmlFor="rp-utr" className={FIELD_LABEL}>{tr("UTR from your bank app")}</label>
              <input id="rp-utr" inputMode="numeric" maxLength={12} placeholder={tr("12 digits")} value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono tracking-[.08em]`} />
              {utrUsed.data?.used && <span role="alert" className="text-[13px] font-semibold text-bad">{tr("This UTR was already used on another bill.")}</span>}
              <span className={HINT}>{tr("A less-than-balance payment leaves the rest as udhaar.")}</span></div>
          )}
          <ErrorNote error={save.error ?? confirm.error ?? reject.error} />
          <button type="button" className={btnClass("primary")} disabled={!ok || save.isPending} onClick={() => save.mutate()}>{save.isPending ? tr("Saving…") : tr("Confirm payment")}</button>
        </>}
        {collectable <= 0 && pending.length === 0 && <p className="m-0 rounded-xl bg-[#d8f3e1] px-4 py-3 font-semibold text-ok">{tr("Nothing is due on this bill.")}</p>}
      </aside>
    </div>
  );
}
