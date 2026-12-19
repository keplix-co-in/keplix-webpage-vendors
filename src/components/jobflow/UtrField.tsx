"use client";
import { useT } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { FIELD_INPUT, FIELD_LABEL, HINT } from "@/components/work";

export const validUtr = (u: string) => /^\d{12}$/.test(u);

/** The UTR box shown when a UPI amount is entered. `used` is true when the server already has this number. */
export function useUtrUsed(utr: string) {
  return !!useQuery({ queryKey: ["utr-check", utr], queryFn: () => api.utrCheck(utr), enabled: validUtr(utr) }).data?.used;
}
export function UtrField({ value, onChange, used }: { value: string; onChange: (v: string) => void; used: boolean }) {
  const tr = useT();
  return (
    <div className="flex flex-col gap-1.5"><label htmlFor="pay-utr" className={FIELD_LABEL}>{tr("UTR from your bank app")}</label>
      <input id="pay-utr" inputMode="numeric" maxLength={12} placeholder={tr("12 digits")} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono tracking-[.08em]`} />
      {used && <span role="alert" className="text-[13px] font-semibold text-bad">{tr("This UTR was already used on another bill.")}</span>}
      {!validUtr(value) && <span className={HINT}>{tr("Needed for the UPI amount. It has 12 digits.")}</span>}
    </div>
  );
}
