"use client";
import { useT } from "@/lib/i18n";
import { btnClass } from "@/components/work";
import { Ico, ICON } from "@/components/steps";

/** Board "Actions" on the job card. The owner and manager go to the bill; a mechanic only tells the counter. Nobody without bills.create sees a bill link. */
export function WorkDoneActions({ canBill, isMech, busy, onWorkDone, waHref }: { canBill: boolean; isMech: boolean; busy?: boolean; onWorkDone: () => void; waHref?: string }) {
  const tr = useT();
  if (isMech) {
    return (
      <button type="button" disabled={busy} onClick={onWorkDone} className={btnClass("primary")}><Ico d={ICON.check} />{tr("Work done · tell the counter")}</button>
    );
  }
  if (!canBill) {
    return <div className="flex flex-col gap-1 rounded-xl bg-[#f2efe8] p-3"><span className="text-[13px] font-semibold text-muted">{tr("Bill: not in your role")}</span><span className="text-[13px] text-muted">{tr("You can read the amounts and open the bill once it is made.")}</span></div>;
  }
  return (
    <>
      <button type="button" disabled={busy} onClick={onWorkDone} className={btnClass("primary")}><Ico d={ICON.check} />{tr("Work done · go to bill")}</button>
      {waHref && <a href={waHref} target="_blank" rel="noreferrer" className={btnClass("secondary")}><Ico d={ICON.send} />{tr("Send updates on WhatsApp")}</a>}
    </>
  );
}
