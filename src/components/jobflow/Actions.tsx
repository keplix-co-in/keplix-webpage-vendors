"use client";
import { useT } from "@/lib/i18n";
import { btnClass } from "@/components/work";
import { Ico, ICON } from "@/components/steps";

/** Board "Actions" on the job card. The owner and manager go to the bill; a mechanic only tells the counter. Nobody without bills.create sees a bill link. */
export function WorkDoneActions({ canBill, isMech, busy, onWorkDone, waHref, blocked }: { canBill: boolean; isMech: boolean; busy?: boolean; /** why the work cannot be marked done yet */ blocked?: string; onWorkDone: () => void; waHref?: string }) {
  const tr = useT();
  const why = blocked ? <span className="text-[13px] font-semibold text-[#7a4b05]">{blocked}</span> : null;
  if (isMech) {
    return (
      <>
        <button type="button" disabled={busy || !!blocked} onClick={onWorkDone} className={btnClass("primary", blocked ? "opacity-50" : "")}><Ico d={ICON.check} />{tr("Work done · tell the counter")}</button>
        {why}
      </>
    );
  }
  if (!canBill) {
    return <div className="flex flex-col gap-1 rounded-xl bg-[#f2efe8] p-3"><span className="text-[13px] font-semibold text-muted">{tr("Bill: not in your role")}</span><span className="text-[13px] text-muted">{tr("You can read the amounts and open the bill once it is made.")}</span></div>;
  }
  return (
    <>
      <button type="button" disabled={busy || !!blocked} onClick={onWorkDone} className={btnClass("primary", blocked ? "opacity-50" : "")}><Ico d={ICON.check} />{tr("Work done · go to bill")}</button>
      {why}
      {waHref && <a href={waHref} target="_blank" rel="noreferrer" className={btnClass("secondary")}><Ico d={ICON.send} />{tr("Send updates on WhatsApp")}</a>}
    </>
  );
}
