import { english } from "@/lib/i18n";
/* eslint-disable @next/next/no-img-element */
import type { Garage } from "@/lib/api";

/**
 * The garage's letterhead for anything printed or shown to a customer: logo, name, address, phone and (when registered) GSTIN.
 * Everything comes from Settings > Garage profile, so a printout never needs its own copy of these details.
 */
export function GarageHead({ g, title, className = "" }: { g?: Garage | null; title?: string; className?: string }) {
  const tr = english; // shown on customer paper: always English
  if (!g) return null;
  const place = [g.address, g.city].filter(Boolean).join(", ");
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      {g.logoDataUrl && <img src={g.logoDataUrl} alt="" className="h-14 w-14 object-contain" />}
      <div className="flex flex-col gap-0.5">
        <h1 className="m-0 font-heading text-2xl font-bold">{g.name}</h1>
        {place && <span className="text-sm text-ink-2">{place}</span>}
        <span className="text-sm text-ink-2">{g.phone ? tr("Phone {a}", { a: g.phone }) : ""}{g.gstType === "regular" && g.gstin ? tr(" · GSTIN {a}", { a: g.gstin }) : ""}</span>
        {title && <p className="m-0 mt-1 text-sm font-semibold">{title}</p>}
      </div>
    </div>
  );
}
