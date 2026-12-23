"use client";
import { useT } from "@/lib/i18n";
import { Btn } from "@/components/work";
import { Ico, ICON } from "@/components/steps";
import { MONEY_LINE, canClose, type Split } from "@/lib/jobflow";

/** "Close job" stays locked until paid + udhaar covers the bill (balance ₹0). The server checks it too (409). */
export function CloseJob({ total, split, hasBill, busy, onClose }: { total: number; split: Split; hasBill: boolean; busy?: boolean; onClose: () => void }) {
  const tr = useT();
  const ok = hasBill && canClose(total, split);
  return (
    <>
      <Btn disabled={!ok || busy} aria-disabled={!ok} onClick={onClose}><Ico d={ICON.check} />{tr("Close job")}</Btn>
      {hasBill && <span className="text-sm font-semibold">{MONEY_LINE(split, total)}</span>}
      {!ok && <span role="status" className="text-[13px] font-semibold text-[#7a4b05]">{tr("Close is locked until the bill is paid or marked pay later")}</span>}
    </>
  );
}
