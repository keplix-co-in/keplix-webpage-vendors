"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";
import type { WaSend } from "@/lib/groupE";
import { Btn } from "@/components/work";

/** Small back link used at the top of the customers-area pages ("Customers", "Service reminders"). */
export function Back({ href, children }: { href: string; children: ReactNode }) {
  return <div><Link href={href} className="text-sm font-semibold text-ink-2 underline">{children}</Link></div>;
}
export const Note = ({ tone = "ok", children }: { tone?: "ok" | "warn" | "bad"; children: ReactNode }) => (
  <div role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${tone === "ok" ? "bg-[#d8f3e1] text-[#135c32]" : tone === "warn" ? "bg-[#fdf0c8] text-[#7a4b05]" : "bg-[#fde0dc] text-[#9b1c1c]"}`}>{children}</div>
);
export const Card = ({ title, aside, children, className = "" }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-white p-[18px] ${className}`}>
    {title && <div className="flex items-center justify-between gap-3"><h2 className="m-0 text-[17px] font-[650]">{title}</h2>{aside}</div>}
    {children}
  </section>
);
export const Bar = ({ pct, color = "#15803d" }: { pct: number; color?: string }) => (
  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#efece5]"><div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: color }} /></div>
);
export const TONE: Record<string, [string, string]> = { grey: ["#efece5", "#4a443b"], amber: ["#fdf0c8", "#7a4b05"], blue: ["#dde8fd", "#1d3f99"], green: ["#d8f3e1", "#135c32"], red: ["#fde0dc", "#9b1c1c"] };
export const FLEET_TONE: Record<string, "green" | "amber" | "blue" | "red"> = { OK: "green", "Due soon": "amber", "In garage": "blue", Overdue: "red" };
export const Pill = ({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) => <span className="whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: TONE[tone]![0], color: TONE[tone]![1] }}>{children}</span>;
export const Stars = ({ n }: { n: number }) => <span aria-label={`${n} of 5`} className="text-[#c2810a]">{"★".repeat(n)}<span className="text-[#d4cec2]">{"★".repeat(5 - n)}</span></span>;

/**
 * Click-to-send list. Nothing is sent by Keplix: each person opens in the garage's own WhatsApp with the message ready.
 * (The paid automatic sending service is off.)
 */
export function SendList({ result, onOpen, onClose }: { result: WaSend; onOpen?: (customerId: string) => void; onClose: () => void }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  return (
    <Card title="Send on WhatsApp" aside={<Btn kind="secondary" onClick={onClose}>Close</Btn>}>
      <p className="m-0 text-sm text-ink-2">Tap each name. WhatsApp opens on your phone with the message ready. You press send.</p>
      {result.items.map((i) => (
        <div key={i.customerId + (i.vehicleId ?? "")} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-2.5 text-sm">
          <span className="flex min-w-0 flex-1 flex-col gap-0.5"><span className="font-semibold">{i.name}</span><span className="text-[13px] text-muted">{i.text}</span></span>
          {i.link ? <a href={i.link} target="_blank" rel="noreferrer" onClick={() => { setDone({ ...done, [i.customerId]: true }); onOpen?.(i.customerId); }} className="inline-flex min-h-10 items-center rounded-xl bg-[#15803d] px-4 font-semibold text-white no-underline">{done[i.customerId] ? "Opened" : "Open WhatsApp"}</a> : <span className="text-[13px] text-muted">You cannot see phone numbers</span>}
        </div>
      ))}
      {result.items.length === 0 && <p className="m-0 text-sm">Nobody to message.</p>}
      {result.skipped.map((s) => <p key={s.name} className="m-0 text-[13px] text-[#7a4b05]">{s.name}: {s.reason}</p>)}
    </Card>
  );
}
