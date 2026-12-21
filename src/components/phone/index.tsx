"use client";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { NoAccess } from "@/components/work";

/* Phone boards (Ph-*.dc.html, 390px). Each phone screen lives in its own component and a route shows it below md only;
   the desktop page stays as it was. */
export function PhoneSplit({ phone, children }: { phone: ReactNode; children: ReactNode }) {
  return <><div className="md:hidden">{phone}</div><div className="hidden md:block">{children}</div></>;
}
export const PH_CARD = "flex flex-col gap-2 rounded-2xl border border-line bg-white p-3.5 text-ink no-underline";
export const PH_CHIP = {
  grey: ["#efece5", "#4a443b"], amber: ["#fdf0c8", "#7a4b05"], blue: ["#dde8fd", "#1d3f99"], green: ["#d8f3e1", "#135c32"], red: ["#fde0dc", "#9b1c1c"],
} as const;
export function PhTitle({ title, sub, kicker }: { title: string; sub?: string; kicker?: string }) {
  return (
    <div className="flex flex-col gap-1">
      {kicker && <span className="text-[13px] text-muted">{kicker}</span>}
      <h1 className="m-0 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">{title}</h1>
      {sub && <p className="m-0 text-sm text-ink-2">{sub}</p>}
    </div>
  );
}
export function PhChip({ tone, children }: { tone: keyof typeof PH_CHIP; children: ReactNode }) {
  const tr = useT();
  return <span className="whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: PH_CHIP[tone][0], color: PH_CHIP[tone][1] }}>{typeof children === "string" ? tr(children) : children}</span>;
}
export function PhFilters({ options, value, onChange, label }: { options: string[]; value: string; onChange: (v: string) => void; label: string }) {
  const tr = useT();
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto">
      {options.map((o) => <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)} className={`min-h-11 flex-none cursor-pointer rounded-full border px-4 text-sm font-semibold ${value === o ? "border-ink bg-ink text-paper" : "border-[#d4cec2] bg-white text-ink"}`}>{tr(o)}</button>)}
    </div>
  );
}
export function PhSearch({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <div className="relative">
      <label htmlFor="ph-q" className="sr-only">{label}</label>
      <span aria-hidden className="absolute left-3.5 top-[13px] text-muted"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5" /></svg></span>
      <input id="ph-q" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-[46px] w-full rounded-xl border border-[#d4cec2] bg-white pl-[42px] pr-3 text-[15px]" />
    </div>
  );
}
export function PhDenied({ text }: { text: string }) { return <NoAccess need="" phone={text} />; }
export function PhEmpty({ children }: { children: ReactNode }) { return <p className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-2">{children}</p>; }
