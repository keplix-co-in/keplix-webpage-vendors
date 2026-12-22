"use client";
import { useT } from "@/lib/i18n";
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
export const Stars = ({ n }: { n: number }) => <span role="img" aria-label={`${n}/5`} className="text-[#c2810a]">{"★".repeat(n)}<span className="text-[#d4cec2]">{"★".repeat(5 - n)}</span></span>;

/**
 * Preview and edit before sending. Nothing is sent by KEPLIX: each person opens in the garage's own WhatsApp with the message ready.
 * The text box is editable, and the link is rebuilt from what is in the box when you press the button.
 */
export function SendList({ result, onOpen, onClose }: { result: WaSend; onOpen?: (customerId: string) => void; onClose: () => void }) {
  const tr = useT();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [text, setText] = useState<Record<string, string>>({});
  return (
    <Card title={tr("Check each message, then send on WhatsApp")} aside={<Btn kind="secondary" onClick={onClose}>{tr("Close")}</Btn>}>
      <p className="m-0 text-sm text-ink-2">{tr("Read the message and change anything you like. WhatsApp opens on your phone with your words ready. You press send.")}</p>
      {result.items.map((i) => {
        const k = i.customerId + (i.vehicleId ?? "");
        const body = text[k] ?? i.text;
        const href = i.link ? `${i.link.split("?")[0]}?text=${encodeURIComponent(body)}` : null;
        return (
          <div key={k} className="flex flex-col gap-2 border-t border-[#f0ece4] pt-2.5 text-sm">
            <span className="font-semibold">{i.name}</span>
            <textarea aria-label={tr("Message to {a}", { a: i.name })} rows={3} maxLength={1024} value={body} onChange={(e) => setText({ ...text, [k]: e.target.value })} className="w-full rounded-xl border border-line-strong bg-white p-2.5 text-sm" />
            <div>{href ? <a href={href} target="_blank" rel="noreferrer" onClick={() => { setDone({ ...done, [k]: true }); onOpen?.(i.customerId); }} className="inline-flex min-h-10 items-center rounded-xl bg-[#15803d] px-4 font-semibold text-white no-underline">{done[k] ? tr("Opened") : tr("Open WhatsApp")}</a> : <span className="text-[13px] text-muted">{tr("You cannot see phone numbers")}</span>}</div>
          </div>
        );
      })}
      {result.items.length === 0 && <p className="m-0 text-sm">{tr("Nobody to message.")}</p>}
      {result.skipped.map((s) => <p key={s.name} className="m-0 text-[13px] text-[#7a4b05]">{s.name}: {s.reason}</p>)}
    </Card>
  );
}
