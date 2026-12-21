import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { showPhone } from "@/lib/phone";
import { ApiError } from "@/lib/api";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { formatPlate } from "@/lib/plate";
import { formatPaise } from "@/lib/money";
import { AskAccess } from "./AskAccess";
export { OfflineBanner, SlowSyncBanner } from "./SyncBanners";

type BtnVariant = "primary" | "ghost" | "danger" | "dark" | "quiet";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-accent text-white hover:bg-accent-dark",
  ghost: "border border-line-strong bg-card text-ink hover:bg-paper",
  danger: "border border-[#f0b8b0] bg-card text-bad-ink hover:bg-bad-soft",
  dark: "bg-night text-paper hover:bg-night-2",
  quiet: "bg-transparent text-ink hover:bg-sunken",
};
const BTN_BASE = "inline-flex items-center justify-center gap-2 rounded-xl text-[15px] font-semibold disabled:cursor-not-allowed disabled:border-0 disabled:bg-chip disabled:text-muted";
const BTN_SIZE = { md: "min-h-11 px-[18px]", sm: "min-h-9 px-3 text-sm" };

/** Canvas button: 44px min height, radius 12. Small = 36px. */
export function Button({ variant = "primary", size = "md", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "md" | "sm" }) {
  return <button type="button" {...p} className={`${BTN_BASE} ${BTN_SIZE[size]} ${BTN[variant]} ${className}`} />;
}

export function LinkButton({ href, children, variant = "primary", size = "md", className = "" }: { href: string; children: ReactNode; variant?: BtnVariant; size?: "md" | "sm"; className?: string }) {
  return <Link href={href} className={`${BTN_BASE} ${BTN_SIZE[size]} ${BTN[variant]} ${className}`}>{children}</Link>;
}

const field = "w-full min-h-11 rounded-[10px] border border-line-strong bg-white px-3 text-[15px] text-ink placeholder:text-muted";
const fieldErr = "border-bad shadow-[0_0_0_3px_#fde0dc]";
/** Label above (13px/600), hint 13px muted, error 13px red. */
export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: ReactNode; error?: string | null }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      {children}
      {error ? <span role="alert" className="text-[13px] text-bad-ink">{error}</span> : hint ? <span className="text-[13px] text-muted">{hint}</span> : null}
    </label>
  );
}
export const Input = ({ invalid, ...p }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) => <input {...p} aria-invalid={invalid || undefined} className={`${field} ${invalid ? fieldErr : ""} ${p.className ?? ""}`} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={`${field} ${p.className ?? ""}`} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={`${field} py-2 ${p.className ?? ""}`} />;

/** Card: white, 1px line, radius 16, padding 22 (canvas section panels). */
export function Card({ children, className = "", raised = false }: { children: ReactNode; className?: string; raised?: boolean }) {
  return <section className={`rounded-2xl border border-line bg-card p-[18px] md:p-[22px] ${raised ? "shadow-raised" : ""} ${className}`}>{children}</section>;
}
/** Section title inside a card: 17px/650, optional 13px helper. */
export function SectionTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return <div className="mb-3.5"><h2 className="font-sans text-[17px] font-[650]">{children}</h2>{note && <p className="mt-1 text-[13px] leading-normal text-ink-2">{note}</p>}</div>;
}

/** Page title: 28px/700 Bricolage, 15px subtitle, actions on the right. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em]">{title}</h1>
        {subtitle && <p className="text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

/** Pill shown next to a title when the role can read but not change. */
export function ViewOnly() {
  const tr = useT();
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-chip px-3 py-1 text-xs font-[650] text-[#4a443b]">{tr("View only")}</span>;
}

/** Segmented control (pill group on a sunken track). */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="inline-flex gap-0.5 rounded-xl bg-sunken p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-xl px-[18px] text-[15px] font-semibold ${value === o.value ? "bg-white text-ink shadow-[0_1px_2px_rgba(23,20,15,.1)]" : "text-ink-2"}`}>{o.label}</button>
      ))}
    </div>
  );
}

/** Round initials avatar on night. */
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const parts = (name || "?").trim().split(/\s+/);
  const ini = ((parts[0]?.[0] ?? "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  return <span aria-hidden style={{ width: size, height: size }} className="inline-grid shrink-0 place-items-center rounded-full bg-night-line text-[13px] font-[650] text-night-text">{ini}</span>;
}

/** Table header cell style (12px/650 uppercase on sunken) and row style, for grid tables. */
export const TH = "text-xs font-[650] uppercase tracking-[0.06em] text-ink-2";
export const TABLE = "overflow-x-auto rounded-2xl border border-line bg-card";
export const TR = "grid items-center gap-2.5 border-t border-line-soft px-4 py-2.5 text-[15px]";

/** Indian number-plate badge: blue IND strip + mono plate. */
export function PlateChip({ plate, size = "list" }: { plate: string | null | undefined; size?: "list" | "header" | "big" }) {
  const tr = useT();
  const fs = { list: "text-sm", header: "text-xl", big: "text-[28px]" }[size];
  return (
    <span className={`inline-flex items-stretch overflow-hidden whitespace-nowrap rounded-md border-2 border-ink bg-white align-middle font-mono font-semibold tracking-[0.06em] ${fs}`}>
      <span className="flex items-end bg-[#1d3f99] px-[3px] pb-0.5 font-sans text-[8px] leading-none text-white" aria-hidden>{tr("IND")}</span>
      <span className="px-2 py-0.5">{formatPlate(plate)}</span>
    </span>
  );
}

/** Amount that renders "—" when the server omitted it (RBAC). */
export function Money({ paise, className = "" }: { paise: number | null | undefined; className?: string }) {
  return <span className={`font-mono tabular-nums ${className}`}>{formatPaise(paise)}</span>;
}

/** Phone that may be masked or absent. */
export function Phone({ value }: { value: string | null | undefined }) {
  const tr = useT();
  return <span className="font-mono">{showPhone(value, tr("No phone"))}</span>;
}

export const STATUS_LABEL: Record<string, string> = {
  received: tk("Received"), inspecting: tk("Inspecting"), estimate_sent: tk("Estimate sent"), approved: tk("Approved"),
  in_progress: tk("In progress"), qc: tk("Quality check"), ready: tk("Ready"), delivered: tk("Delivered"), cancelled: tk("Cancelled"),
  issued: tk("Issued"), unpaid: tk("Unpaid"), partial: tk("Part paid"), paid: tk("Paid"), booked: tk("Booked"), arrived: tk("Arrived"), no_show: tk("No show"), pending: tk("Pending"), confirmed: tk("Confirmed"), rejected: tk("Rejected"),
};
const CHIP = {
  received: "bg-[#efece5] text-[#4a443b]",
  estimate: "bg-[#fdf0c8] text-[#7a4b05]",
  work: "bg-[#dde8fd] text-[#1d3f99]",
  done: "bg-[#d8f3e1] text-[#135c32]",
  bad: "bg-bad-soft text-bad-ink",
} as const;
export function statusTone(status: string): keyof typeof CHIP {
  if (["ready", "delivered", "confirmed", "paid", "arrived"].includes(status)) return "done";
  if (["cancelled", "rejected", "no_show"].includes(status)) return "bad";
  if (["pending", "estimate_sent", "partial", "unpaid", "inspecting"].includes(status)) return "estimate";
  if (["approved", "in_progress", "qc", "issued", "booked"].includes(status)) return "work";
  return "received";
}
export function StatusPill({ status }: { status: string }) {
  const tr = useT();
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650] ${CHIP[statusTone(status)]}`}>{tr(STATUS_LABEL[status] ?? status)}</span>;
}

/** KPI tile: 13px/600 label, 32px/700 tabular number, 13px muted note. tone colours the number. */
export function StatTile({ label, value, note, href, tone }: { label: string; value: ReactNode; note?: string; href?: string; tone?: "in" | "owed" }) {
  const col = tone === "in" ? "text-money-in" : tone === "owed" ? "text-bad" : "";
  const body = (<><div className="text-[13px] font-semibold text-ink-2">{label}</div><div className={`font-heading text-[32px] font-bold leading-tight tracking-[-0.025em] tabular-nums ${col}`}>{value}</div>{note && <div className="text-[13px] text-muted">{note}</div>}</>);
  const cls = "flex flex-col gap-1.5 rounded-2xl border border-line bg-card px-[18px] py-4";
  return href ? <Link href={href} className={`${cls} hover:border-line-strong`}>{body}</Link> : <div className={cls}>{body}</div>;
}
/** Responsive tile row: auto-fit, min 210px, gap 14. */
export function TileGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr))]">{children}</div>;
}

/** Tax rows for a bill: CGST + SGST when the split is present and non-zero, else a single Tax row. */
export function TaxRows({ taxPaise, cgstPaise, sgstPaise }: { taxPaise?: number | null; cgstPaise?: number | null; sgstPaise?: number | null }) {
  const tr = useT();
  if ((cgstPaise ?? 0) > 0 || (sgstPaise ?? 0) > 0) {
    return (
      <>
        <div className="flex justify-between"><dt>{tr("CGST")}</dt><dd><Money paise={cgstPaise} /></dd></div>
        <div className="flex justify-between"><dt>{tr("SGST")}</dt><dd><Money paise={sgstPaise} /></dd></div>
      </>
    );
  }
  return <div className="flex justify-between"><dt>{tr("Tax")}</dt><dd><Money paise={taxPaise} /></dd></div>;
}

/** Quiet empty line (kept for pages that only have a sentence). */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line-strong bg-paper p-6 text-center text-sm text-ink-2">{children}</p>;
}
const STATE_ICON = "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10";
function StateIcon({ d }: { d: string }) {
  return <span aria-hidden className="grid h-14 w-14 place-items-center rounded-full bg-sunken text-ink-2"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></span>;
}
/** Canvas empty state: round icon, 17px/650 title, 14px body (max 300px), action(s). */
export function EmptyState({ title, body, children, icon = STATE_ICON }: { title: string; body?: string; children?: ReactNode; icon?: string }) {
  return (
    <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-dashed border-line-strong bg-paper p-6 text-center">
      <StateIcon d={icon} />
      <p className="text-[17px] font-[650]">{title}</p>
      {body && <p className="max-w-[300px] text-sm leading-normal text-ink-2">{body}</p>}
      {children && <div className="flex flex-wrap justify-center gap-2.5">{children}</div>}
    </div>
  );
}
/** Short stable reference for support, from the error text. */
const refOf = (e: unknown) => { const t = e instanceof Error ? e.message : "error"; let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 9000; return String(1000 + h); };
/** Canvas error state: says what happened, that data is safe, retry. */
export function ErrorState({ what, error, onRetry }: { what: string; error?: unknown; onRetry?: () => void }) {
  const tr = useT();
  return (
    <div role="alert" className="flex flex-col items-center gap-2.5 rounded-2xl border border-line bg-card p-6 text-center">
      <StateIcon d="M12 8v5M12 17h.01M12 3l10 18H2z" />
      <p className="text-[17px] font-[650]">{tr("Could not load {a}", { a: tr(what) })}</p>
      <p className="max-w-[300px] text-sm leading-normal text-ink-2">{tr("Something went wrong on our side. Your data is safe. Try again in a moment.")}</p>
      {error instanceof Error && <p className="text-xs text-ink-2">{error.message}</p>}
      <div className="flex flex-wrap justify-center gap-2.5">{onRetry && <Button onClick={onRetry}>{tr("Try again")}</Button>}<LinkButton href="/app/help" variant="ghost">{tr("Get help")}</LinkButton></div>
      <span className="text-xs text-muted">{tr("Ref E-{a}", { a: refOf(error) })}</span>
    </div>
  );
}
/** Role cannot open this page: the only thing the page renders. */
export function NoAccess({ need, person, role, owner = "the owner", phone }: { need: string; person?: string; role?: string; owner?: string; phone?: string }) {
  const tr = useT();
  return (
    <>
    {/* Phone boards: left-aligned card with the page's own sentence. md and up keep the centred panel. */}
    {phone && (
      <div role="status" className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-5 md:hidden">
        <span aria-hidden className="grid size-10 place-items-center rounded-[10px] bg-sunken"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
        <span className="text-[17px] font-[650]">{tr("This screen is not for your role")}</span>
        <span className="text-sm leading-normal text-ink-2">{phone}</span>
        <LinkButton href="/app/today">{tr("Back to Today")}</LinkButton>
      </div>
    )}
    <section className={`${phone ? "hidden md:flex " : "flex "}flex-col items-center gap-3.5 rounded-[20px] border border-line bg-card px-6 py-14 text-center`}>
      <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl bg-sunken text-ink-2"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
      <h2 className="text-2xl font-bold tracking-[-0.02em]">{tr("This page is not part of your role")}</h2>
      <p className="max-w-[460px] text-[15px] leading-relaxed text-ink-2">{person && role ? <>{person} {tr("is set up as")} <strong>{role}</strong>. </> : null}{tr("Seeing this needs the “")}{need}{tr("” permission. Only the owner can change roles.")}</p>
      <div className="mt-1.5 flex flex-wrap justify-center gap-2.5"><LinkButton href="/app/today">{tr("Back to Today")}</LinkButton><AskAccess owner={owner} need={need} /></div>
    </section>
    </>
  );
}
/** A 403 reads as an access message, not a raw server sentence (the role may have just changed). */
const GENERIC_403 = /^(forbidden|permission|you do not have permission|not allowed)/i;
const friendly = (e: unknown) => (e instanceof ApiError && e.status === 403 && (!e.message || GENERIC_403.test(e.message)) ? "Your role does not allow this. Ask the owner if you need it." : e instanceof Error ? e.message : "Something went wrong");
export function ErrorNote({ error }: { error: unknown }) {
  const tr = useT();
  if (!error) return null;
  return <p role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad-ink">{tr(friendly(error))}</p>;
}
/** Skeleton while a page loads (canvas "Loading" state). */
export function Loading() {
  const tr = useT();
  return (
    <div className="flex flex-col gap-2.5 p-1" aria-live="polite" aria-busy="true">
      <span className="sr-only">{tr("Loading…")}</span>
      <span className="gos-skel block h-5 w-[45%]" />
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-2.5 rounded-xl border border-line bg-card p-3.5">
          <span className="gos-skel block h-3.5 w-[40%]" /><span className="gos-skel block h-[18px] w-[80%]" /><span className="gos-skel block h-3.5 w-[55%]" />
        </div>
      ))}
    </div>
  );
}

export interface Col<R> { header: string; cell: (r: R) => ReactNode; right?: boolean; w?: string }
/** Canvas grid table: sunken header (12px/650), 10px cell padding, rows split by #efece5, scrolls sideways on phones. */
export function DataTable<R>({ label, cols, rows, rowKey, min = 560, empty }: { label: string; cols: Col<R>[]; rows: R[]; rowKey: (r: R) => string; min?: number; empty?: ReactNode }) {
  const tr = useT();
  const tpl = cols.map((c) => c.w ?? "minmax(0,1fr)").join(" ");
  return (
    <div className="overflow-x-auto rounded-xl border border-line text-sm">
      <div role="table" aria-label={label} style={{ minWidth: min }}>
        <div role="row" style={{ gridTemplateColumns: tpl }} className="grid bg-sunken text-xs font-[650] text-ink-2">
          {cols.map((c) => <div key={c.header} role="columnheader" className={`px-2.5 py-2 ${c.right ? "text-right" : ""}`}>{tr(c.header)}</div>)}
        </div>
        {rows.map((r) => (
          <div key={rowKey(r)} role="row" style={{ gridTemplateColumns: tpl }} className="grid items-center border-t border-line-soft">
            {cols.map((c) => <div key={c.header} role="cell" className={`min-w-0 px-2.5 py-2.5 ${c.right ? "text-right tabular-nums" : ""}`}>{c.cell(r)}</div>)}
          </div>
        ))}
        {rows.length === 0 && <div className="border-t border-line-soft px-2.5 py-5 text-center text-ink-2">{empty ?? tr("Nothing here yet.")}</div>}
      </div>
    </div>
  );
}
/** Breadcrumb link above a detail page title. */
export function Crumb({ href, label, here }: { href: string; label: string; here?: string }) {
  const tr = useT();
  return <nav aria-label={tr("Breadcrumb")} className="flex items-center gap-2 text-sm text-ink-2"><Link href={href} className="font-semibold">{label}</Link>{here && <><span aria-hidden>/</span><span className="truncate">{here}</span></>}</nav>;
}
/** Small pill chip with explicit tone. */
export function Chip({ tone, children }: { tone: "received" | "estimate" | "work" | "done" | "bad"; children: ReactNode }) {
  const tr = useT();
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650] ${CHIP[tone]}`}>{typeof children === "string" ? tr(children) : children}</span>;
}
