import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { formatPlate } from "@/lib/plate";
import { formatPaise } from "@/lib/money";

export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "dark" }) {
  const v = {
    primary: "bg-accent text-white hover:bg-accent-dark",
    ghost: "border border-line-strong bg-card text-ink hover:bg-paper",
    danger: "bg-bad text-white hover:opacity-90",
    dark: "bg-night text-white hover:bg-night-2",
  }[variant];
  return <button {...p} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${v} ${className}`} />;
}

export function LinkButton({ href, children, variant = "primary", className = "" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" | "dark"; className?: string }) {
  const v = { primary: "bg-accent text-white hover:bg-accent-dark", ghost: "border border-line-strong bg-card text-ink hover:bg-paper", dark: "bg-night text-white" }[variant];
  return <Link href={href} className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold ${v} ${className}`}>{children}</Link>;
}

const field = "w-full min-h-11 rounded-2xl border border-line-strong bg-white px-3 text-sm";
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium text-muted">{label}</span>{children}</label>;
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${field} ${p.className ?? ""}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${field} ${p.className ?? ""}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${field} py-2 ${p.className ?? ""}`} />;

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-card p-4 ${className}`}>{children}</section>;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h1 className="text-[30px] font-bold leading-tight">{title}</h1><div className="flex flex-wrap gap-2">{children}</div></div>;
}

/** Indian number-plate badge: blue IND strip + mono plate. */
export function PlateChip({ plate }: { plate: string | null | undefined }) {
  return (
    <span className="inline-flex items-stretch overflow-hidden rounded-md border-2 border-ink bg-white align-middle">
      <span className="flex items-center bg-[#1d3f99] px-1 text-[9px] font-bold leading-none text-white" aria-hidden>IND</span>
      <span className="px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-ink">{formatPlate(plate)}</span>
    </span>
  );
}

/** Amount that renders "—" when the server omitted it (RBAC). */
export function Money({ paise, className = "" }: { paise: number | null | undefined; className?: string }) {
  return <span className={`font-mono tabular-nums ${className}`}>{formatPaise(paise)}</span>;
}

/** Phone that may be masked or absent. */
export function Phone({ value }: { value: string | null | undefined }) {
  return <span className="font-mono">{value ? value : "—"}</span>;
}

export const STATUS_LABEL: Record<string, string> = {
  received: "Received", inspecting: "Inspecting", estimate_sent: "Estimate sent", approved: "Approved",
  in_progress: "In progress", qc: "QC", ready: "Ready", delivered: "Delivered", cancelled: "Cancelled",
  issued: "Issued", unpaid: "Unpaid", partial: "Part paid", paid: "Paid", booked: "Booked", arrived: "Arrived", no_show: "No show", pending: "Pending", confirmed: "Confirmed", rejected: "Rejected",
};
const CHIP = {
  received: "bg-[#efece5] text-[#4a443b]",
  estimate: "bg-[#fdf0c8] text-[#7a4b05]",
  work: "bg-[#dde8fd] text-[#1d3f99]",
  done: "bg-[#d8f3e1] text-[#135c32]",
  bad: "bg-[#fde4e1] text-bad",
} as const;
export function statusTone(status: string): keyof typeof CHIP {
  if (["ready", "delivered", "confirmed", "paid", "arrived"].includes(status)) return "done";
  if (["cancelled", "rejected", "no_show"].includes(status)) return "bad";
  if (["pending", "estimate_sent", "partial", "unpaid", "inspecting"].includes(status)) return "estimate";
  if (["approved", "in_progress", "qc", "issued", "booked"].includes(status)) return "work";
  return "received";
}
export function StatusPill({ status }: { status: string }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${CHIP[statusTone(status)]}`}>{STATUS_LABEL[status] ?? status}</span>;
}

/** Stat tile: 13px label, 32px number, 13px note. */
export function StatTile({ label, value, note, href }: { label: string; value: ReactNode; note?: string; href?: string }) {
  const body = (<><div className="text-[13px] text-muted">{label}</div><div className="font-heading text-[32px] font-bold leading-tight">{value}</div>{note && <div className="text-[13px] text-muted">{note}</div>}</>);
  const cls = "block rounded-2xl border border-line bg-card p-4";
  return href ? <Link href={href} className={`${cls} hover:border-line-strong`}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Tax rows for a bill: CGST + SGST when the split is present and non-zero, else a single Tax row. */
export function TaxRows({ taxPaise, cgstPaise, sgstPaise }: { taxPaise?: number | null; cgstPaise?: number | null; sgstPaise?: number | null }) {
  if ((cgstPaise ?? 0) > 0 || (sgstPaise ?? 0) > 0) {
    return (
      <>
        <div className="flex justify-between"><dt>CGST</dt><dd><Money paise={cgstPaise} /></dd></div>
        <div className="flex justify-between"><dt>SGST</dt><dd><Money paise={sgstPaise} /></dd></div>
      </>
    );
  }
  return <div className="flex justify-between"><dt>Tax</dt><dd><Money paise={taxPaise} /></dd></div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</p>;
}
export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-bad">{error instanceof Error ? error.message : "Something went wrong"}</p>;
}
export function Loading() { return <p className="p-4 text-sm text-muted" aria-live="polite">Loading…</p>; }
