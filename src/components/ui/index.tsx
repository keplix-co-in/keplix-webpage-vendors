import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { formatPlate } from "@/lib/plate";
import { formatPaise } from "@/lib/money";

export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" | "dark" }) {
  const v = {
    primary: "bg-accent text-white hover:bg-accent-dark",
    ghost: "border border-line bg-card text-ink hover:bg-paper",
    danger: "bg-bad text-white hover:opacity-90",
    dark: "bg-night text-white hover:bg-night-2",
  }[variant];
  return <button {...p} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold disabled:opacity-50 ${v} ${className}`} />;
}

export function LinkButton({ href, children, variant = "primary", className = "" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" | "dark"; className?: string }) {
  const v = { primary: "bg-accent text-white hover:bg-accent-dark", ghost: "border border-line bg-card hover:bg-paper", dark: "bg-night text-white" }[variant];
  return <Link href={href} className={`inline-flex min-h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold ${v} ${className}`}>{children}</Link>;
}

const field = "w-full min-h-10 rounded-lg border border-line bg-white px-3 text-sm";
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-sm"><span className="mb-1 block font-medium text-muted">{label}</span>{children}</label>;
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={`${field} ${p.className ?? ""}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${field} ${p.className ?? ""}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${field} py-2 ${p.className ?? ""}`} />;

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-line bg-card p-4 ${className}`}>{children}</section>;
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h1 className="text-2xl font-bold">{title}</h1><div className="flex flex-wrap gap-2">{children}</div></div>;
}

/** Indian number-plate chip. */
export function PlateChip({ plate }: { plate: string | null | undefined }) {
  return (
    <span className="inline-flex items-center rounded-md border-2 border-night bg-[#f6d84a] px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-night">
      <span className="mr-1.5 h-3 w-1 rounded-sm bg-[#1d4ed8]" aria-hidden />{formatPlate(plate)}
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
export function StatusPill({ status }: { status: string }) {
  const tone = ["ready", "delivered", "confirmed", "paid", "arrived"].includes(status) ? "bg-green-100 text-ok"
    : ["cancelled", "rejected", "no_show"].includes(status) ? "bg-red-100 text-bad"
    : ["pending", "estimate_sent", "qc", "partial", "unpaid"].includes(status) ? "bg-amber-100 text-amber-800" : "bg-orange-100 text-accent-dark";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{STATUS_LABEL[status] ?? status}</span>;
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
  return <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{children}</p>;
}
export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-bad">{error instanceof Error ? error.message : "Something went wrong"}</p>;
}
export function Loading() { return <p className="p-4 text-sm text-muted" aria-live="polite">Loading…</p>; }
