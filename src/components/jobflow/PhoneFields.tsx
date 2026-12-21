import { useT } from "@/lib/i18n";
import { ApiError } from "@/lib/api";
import { validMobile } from "@/lib/phone";
import { Btn } from "@/components/work";

/** Shown under a phone box once something is typed that the server would refuse. */
export function PhoneError({ value }: { value: string }) {
  const tr = useT();
  if (!value.trim() || validMobile(value)) return null;
  return <span role="alert" className="text-[13px] text-bad">{tr("Enter a 10-digit mobile number.")}</span>;
}

export interface PhoneOwnerDetails { customerId: string; name: string }
export const phoneOwnerOf = (e: unknown) => (e instanceof ApiError && e.code === "PHONE_IN_USE" ? (e.details as unknown as PhoneOwnerDetails) : null);

/** The typed number is saved under another name: the person at the counter says which it is. */
export function PhoneOwner({ owner, onUse, onChange, busy }: { owner: PhoneOwnerDetails; onUse: () => void; onChange: () => void; busy?: boolean }) {
  const tr = useT();
  return (
    <div role="alert" className="flex flex-col gap-2.5 rounded-xl border border-[#e8c26a] bg-[#fff8e6] p-3.5">
      <span className="text-sm font-[650]">{tr("This phone belongs to {a}", { a: owner.name })}</span>
      <div className="flex flex-wrap gap-2.5">
        <Btn type="button" disabled={busy} onClick={onUse}>{tr("Use {a}", { a: owner.name })}</Btn>
        <Btn type="button" kind="secondary" onClick={onChange}>{tr("Change phone")}</Btn>
      </div>
    </div>
  );
}
