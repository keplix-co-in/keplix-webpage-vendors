"use client";
import { FIELD_INPUT, FIELD_LABEL, HINT } from "@/components/work";
import { MONEY_LINE, balancePaise, rupees, settled, type Split } from "@/lib/jobflow";
import { rupeesToPaise } from "@/lib/money";

export type SplitText = { [K in keyof Split]: string };
export const toSplit = (t: SplitText): Split => ({ cash: rupeesToPaise(t.cash || "0") ?? 0, upi: rupeesToPaise(t.upi || "0") ?? 0, card: rupeesToPaise(t.card || "0") ?? 0, udhaar: rupeesToPaise(t.udhaar || "0") ?? 0 });

/** Board "Payment": cash, UPI, card and Pay later (Udhaar). Part payment is fine. Udhaar needs a due date. */
export function MoneySplit({ text, onChange, total, dueDate, onDue, customer, upiId, modes, problem, disabled }: { text: SplitText; onChange: (t: SplitText) => void; total: number; dueDate: string; onDue: (d: string) => void; customer?: string; upiId?: string | null; modes?: Record<string, boolean>; problem?: string | null; disabled?: boolean }) {
  const s = toSplit(text);
  const bal = balancePaise(total, s);
  const over = settled(s) > total;
  // Garage profile > Get paid: a way of paying the owner switched off is not offered
  const on = (k: keyof Split) => modes?.[k] !== false;
  const field = (k: keyof Split, label: string, hint: string) => (
    <div className="flex flex-col gap-1.5"><label htmlFor={`pay-${k}`} className={FIELD_LABEL}>{label}</label>
      <input id={`pay-${k}`} inputMode="decimal" placeholder="0" disabled={disabled} className={`${FIELD_INPUT} text-right tabular-nums`} value={text[k]} onChange={(e) => onChange({ ...text, [k]: e.target.value })} /><span className={HINT}>{hint}</span></div>
  );
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(190px,100%),1fr))]">
        {on("cash") && field("cash", "Cash (₹)", "Goes into the cash book for today.")}
        {on("upi") && field("upi", "UPI (₹)", upiId ? `To ${upiId}. Match the UTR later if needed.` : "Match the UTR later if needed.")}
        {on("card") && field("card", "Card (₹)", "Card machine slip number goes on the payment.")}
        {on("udhaar") && field("udhaar", "Pay later (Udhaar) (₹)", "The customer pays this later.")}
      </div>
      <div role="status" className="flex flex-wrap justify-between gap-3 rounded-xl px-4 py-3 text-[15px]" style={{ background: bal === 0 && !over ? "#e8f7ee" : "#fdf0c8" }}>
        <span>{MONEY_LINE(s, total)}</span>
        <b style={{ color: bal === 0 && !over ? "#135c32" : "#7a4b05" }}>{over ? `More than the bill (${rupees(total)})` : bal === 0 ? `= ${rupees(total)}, matches the bill · balance ₹0` : `${rupees(bal)} still to pay`}</b>
      </div>
      {s.udhaar > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-line p-3.5">
          <div className="flex flex-wrap justify-between gap-2"><span className="text-[15px] font-[650]">{rupees(s.udhaar)} goes to Udhaar{customer ? ` for ${customer}` : ""}</span><span className="rounded-full bg-[#fdf0c8] px-2.5 py-[3px] text-xs font-[650] text-[#7a4b05]">Udhaar</span></div>
          <div className="flex max-w-[260px] flex-col gap-1.5"><label htmlFor="pay-due" className={FIELD_LABEL}>Pay by (due date)</label><input id="pay-due" type="date" disabled={disabled} className={FIELD_INPUT} value={dueDate} onChange={(e) => onDue(e.target.value)} aria-invalid={!!problem} /><span className={HINT}>{customer?.split(" ")[0] ?? "The customer"} gets a WhatsApp reminder on this day.</span></div>
          {problem && <span role="alert" className="text-[13px] font-semibold text-bad">{problem}</span>}
          <span className={HINT}>This part is not paid yet. It is saved in the Udhaar ledger with the due date. They can pay later, in parts.</span>
        </div>
      )}
    </div>
  );
}
