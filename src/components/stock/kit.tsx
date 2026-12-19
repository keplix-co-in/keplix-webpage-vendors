"use client";
import { useT } from "@/lib/i18n";
import type { ReactNode } from "react";

/** Building blocks of the Stock pages (canvas page 8): the round chip button and the white card, exactly as the boards draw them. */
export function Pill({ on, onClick, children, dashed, disabled, label }: { on?: boolean; onClick: () => void; children: ReactNode; dashed?: boolean; disabled?: boolean; label?: string }) {
  const tone = dashed ? "border-dashed border-[#8a8376] bg-white text-ink" : on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink";
  return <button type="button" onClick={onClick} disabled={disabled} aria-pressed={dashed ? undefined : !!on} aria-label={label} className={`min-h-10 cursor-pointer rounded-full border px-4 text-sm font-[650] disabled:cursor-default disabled:opacity-50 ${tone}`}>{children}</button>;
}
export const CARD = "flex min-w-0 flex-col gap-3.5 rounded-2xl border border-line bg-white p-5";
export const SMALL_BTN = "inline-flex min-h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-white text-[22px] disabled:opacity-50";
/** "View only" grey pill beside a title. */
export function ViewOnlyPill() {
  const tr = useT(); return <span className="rounded-full bg-[#efece5] px-3 py-1 text-xs font-[650] text-[#4a443b]">{tr("View only")}</span>; }
export const dShort = (iso: string | Date) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });
