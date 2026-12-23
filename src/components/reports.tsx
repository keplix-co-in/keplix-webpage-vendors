"use client";
import { useT } from "@/lib/i18n";
import type { ReactNode } from "react";
import { formatPaise } from "@/lib/money";
import { Button, Crumb, PageHeader } from "@/components/ui";

/** Download rows as a CSV file (opens in Excel). */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `${name}.csv`; a.click(); URL.revokeObjectURL(a.href);
}

const DlIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>;
/** Report page head: "All reports" crumb, title, subtitle and the Download buttons. */
export function ReportHead({ title, subtitle, csv, children }: { title: string; subtitle: ReactNode; csv?: () => void; children?: ReactNode }) {
  const tr = useT();
  return (
    <div className="flex flex-col gap-3.5">
      <Crumb href="/app/reports" label={tr("All reports")} />
      <PageHeader title={title} subtitle={subtitle}>
        {children}
        {csv && <Button variant="ghost" onClick={csv}><DlIcon />{tr("Download Excel")}</Button>}
        <Button variant="ghost" onClick={() => window.print()}><DlIcon />{tr("Download PDF")}</Button>
      </PageHeader>
    </div>
  );
}

/** Report tile: 13px label, 30px number, 13px/600 coloured note. */
export function RTile({ k, v, note, tone }: { k: string; v: ReactNode; note?: string; tone?: "good" | "bad" }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-card px-[18px] py-4">
      <span className="text-[13px] font-semibold text-ink-2">{k}</span>
      <span className="font-heading text-[30px] font-bold leading-tight tracking-[-0.02em] tabular-nums">{v}</span>
      {note && <span className={`text-[13px] font-semibold ${tone === "good" ? "text-money-in" : tone === "bad" ? "text-bad" : "text-ink-2"}`}>{note}</span>}
    </div>
  );
}
export function RTiles({ children }: { children: ReactNode }) {
  return <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))]">{children}</div>;
}
export const RSection = ({ title, children, id }: { title: string; children: ReactNode; id: string }) => (
  <section aria-labelledby={id} className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5 rounded-2xl border border-line bg-card p-4 sm:p-[22px]"><h2 id={id} className="font-sans text-[17px] font-[650]">{title}</h2>{children}</section>
);
/** Single stacked share bar with legend rows. */
export function ShareBar({ parts }: { parts: { label: string; paise: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.paise, 0) || 1;
  return (
    <div className="flex flex-col gap-2.5">
      <div role="img" aria-label={parts.map((p) => `${p.label} ${Math.round((p.paise / total) * 100)}%`).join(", ")} className="flex h-3.5 overflow-hidden rounded-full bg-sunken">
        {parts.map((p) => <span key={p.label} style={{ width: `${(p.paise / total) * 100}%`, background: p.color }} />)}
      </div>
      {parts.map((p) => (
        <div key={p.label} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2"><span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.label} ({(Math.round((p.paise / total) * 1000) / 10).toFixed(1)}%)</span><span className="font-semibold tabular-nums">{formatPaise(p.paise)}</span></div>
      ))}
    </div>
  );
}
export const pct = (a: number, b: number) => (b ? `${(Math.round((a / b) * 1000) / 10).toFixed(1)}%` : "—");
export const change = (cur: number, prev: number) => (prev ? `${cur >= prev ? "+" : "−"}${(Math.round((Math.abs(cur - prev) / prev) * 1000) / 10).toFixed(1)}%` : "—");
export const dur = (days: number, mins: number, tr: ReturnType<typeof useT>) => (days >= 1 ? tr("{a} day{b}", { a: days, b: days === 1 ? "" : "s" }) : mins >= 60 ? tr("{a} h {b} min", { a: Math.floor(mins / 60), b: mins % 60 }) : tr("{a} min", { a: mins }));
