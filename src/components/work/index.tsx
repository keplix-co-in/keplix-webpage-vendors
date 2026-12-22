import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatPlate } from "@/lib/plate";
import type { JobStatus } from "@/lib/api";

/** Canvas-exact building blocks shared by the work + money pages (DS-Foundations / DS-Components). */

export const CHIP_TONES = {
  received: ["#efece5", "#4a443b"],
  estimate: ["#fdf0c8", "#7a4b05"],
  work: ["#dde8fd", "#1d3f99"],
  done: ["#d8f3e1", "#135c32"],
  bad: ["#fde0dc", "#9b1c1c"],
} as const;
export type Tone = keyof typeof CHIP_TONES;

const JOB_TONE: Record<string, Tone> = {
  received: "received", inspecting: "received", estimate_sent: "estimate", approved: "work", in_progress: "work", qc: "work",
  ready: "done", delivered: "done", cancelled: "bad",
  issued: "work", unpaid: "estimate", partial: "estimate", paid: "done",
  booked: "work", confirmed: "work", arrived: "done", no_show: "bad", pending: "estimate", rejected: "bad",
};
export const JOB_LABEL: Record<string, string> = {
  received: tk("Received"), inspecting: tk("Inspecting"), estimate_sent: tk("Estimate sent"), approved: tk("Approved"), in_progress: tk("In work"), qc: tk("Quality check"),
  ready: tk("Ready"), delivered: tk("Delivered"), cancelled: tk("Cancelled"), issued: tk("Issued"), unpaid: tk("Unpaid"), partial: tk("Part paid"), paid: tk("Paid"),
  booked: tk("Booked"), confirmed: tk("Confirmed"), arrived: tk("Arrived"), no_show: tk("No show"), pending: tk("Pending"), rejected: tk("Rejected"),
};

export function Chip({ status, tone, children }: { status?: JobStatus | string; tone?: Tone; children?: ReactNode }) {
  const tr = useT();
  const t = tone ?? (status ? JOB_TONE[status] ?? "received" : "received");
  const [bg, fg] = CHIP_TONES[t];
  return <span className="inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: bg, color: fg }}>{typeof children === "string" ? tr(children) : children ?? (status ? tr(JOB_LABEL[status] ?? status) : "")}</span>;
}

/** Number plate: 2px ink border, blue IND strip, mono 600. size "sm" is the board-card variant. */
export function Plate({ plate, size = "md" }: { plate: string | null | undefined; size?: "sm" | "md" | "lg" | "xl" }) {
  const tr = useT();
  const sm = size === "sm";
  return (
    <span className={`inline-flex shrink-0 items-stretch overflow-hidden whitespace-nowrap bg-white font-mono font-semibold text-ink ${sm ? "rounded-[5px] border-[1.5px] border-ink text-xs tracking-[.05em]" : `rounded-md border-2 border-ink ${size === "xl" ? "text-xl" : size === "lg" ? "text-lg" : "text-base"} tracking-[.06em]`}`}>
      <span className={`flex items-end bg-[#1d3f99] text-white ${sm ? "px-0.5 pb-px text-[7px]" : "px-[3px] pb-0.5 text-[8px]"}`}>{tr("IND")}</span>
      <span className={sm ? "px-1.5 py-px" : "px-2 py-0.5"}>{formatPlate(plate)}</span>
    </span>
  );
}

export function TitleBlock({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <h1 className="m-0 font-heading text-[30px] font-bold tracking-[-0.025em]">{title}</h1>
        {subtitle && <p className="m-0 text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold no-underline disabled:opacity-50";
const BTN = {
  primary: `${btn} bg-accent text-white hover:bg-accent-dark`,
  secondary: `${btn} border border-line-strong bg-white text-ink hover:bg-paper`,
  danger: `${btn} bg-bad text-white hover:opacity-90`,
  small: "inline-flex min-h-10 items-center justify-center rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink no-underline hover:bg-paper disabled:opacity-50",
} as const;
export type BtnKind = keyof typeof BTN;
export const btnClass = (k: BtnKind, extra = "") => `${BTN[k]} ${extra}`;
export function ALink({ href, kind = "secondary", children, className = "" }: { href: string; kind?: BtnKind; children: ReactNode; className?: string }) {
  return <Link href={href} className={btnClass(kind, className)}>{children}</Link>;
}
export function Btn({ kind = "primary", className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind }) {
  return <button type="button" {...p} className={btnClass(kind, className)} />;
}

/** Section card: white, 1px #e6e1d7, radius 16, pad 18; 17px/650 heading with optional right-hand action. */
export function Section({ id, title, aside, children, className = "" }: { id: string; title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={`flex min-w-0 flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>
        {aside && <span className="text-sm font-semibold">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** Stat tile: 13px/600 label, 32px heading number, 13px note. */
export function Tile({ label, value, note, href, color = "#17140f" }: { label: string; value: ReactNode; note?: ReactNode; href?: string; color?: string }) {
  const inner = (
    <>
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      <span className="font-heading text-[32px] font-bold tracking-[-0.02em] tabular-nums" style={{ color }}>{value}</span>
      {note && <span className="text-[13px] text-muted">{note}</span>}
    </>
  );
  const cls = "flex flex-col gap-1.5 rounded-2xl border border-line bg-white px-[18px] py-4 text-ink no-underline";
  return href ? <Link href={href} className={`${cls} hover:border-line-strong`}>{inner}</Link> : <div className={cls}>{inner}</div>;
}
export const TILE_GRID = "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(210px,100%),1fr))]";

export function Page({ children }: { children: ReactNode }) {
  return <div className="flex max-w-[1360px] flex-col gap-6">{children}</div>;
}

export const dayAge = (iso: string | null | undefined, now = Date.now()) => (iso ? Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000)) : null);
export const agoText = (days: number | null) => (days === null ? "—" : days === 0 ? "Today" : days === 1 ? "1 day" : `${days} days`);
export const carName = (v?: { make?: string | null; model?: string | null } | null) => [v?.make, v?.model].filter(Boolean).join(" ") || "Car";
export const jobNo = (n: number) => `J-${n}`;

/** AppStates "no access" panel. Shown when the role lacks the permission the page needs. */
export function NoAccess({ need, person, role, phone }: { need: string; person?: string; role?: string; phone?: string }) {
  const tr = useT();
  return (
    <>
    {/* Phone board: a left-aligned card with the page's own sentence. Desktop keeps the centred panel below. */}
    {phone && (
      <div role="status" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-5 md:hidden">
        <span aria-hidden className="grid size-10 place-items-center rounded-[10px] bg-[#efece5]"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
        <span className="text-[17px] font-[650]">{tr("This screen is not for your role")}</span>
        <span className="text-sm leading-normal text-ink-2">{phone}</span>
        <ALink kind="primary" href="/app/today">{tr("Back to Today")}</ALink>
      </div>
    )}
    <section className={`${phone ? "hidden md:flex " : "flex "}flex-col items-center gap-3.5 rounded-[20px] border border-line bg-white px-6 py-14 text-center`}>
      <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-[#f2efe8] text-ink-2">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg>
      </span>
      <h2 className="m-0 font-heading text-2xl font-bold tracking-[-0.02em]">{tr("This page is not part of your role")}</h2>
      <p className="m-0 max-w-[460px] text-[15px] leading-relaxed text-ink-2">{role ? <>{person ?? "You"} {person ? "is" : "are"} {tr("set up as")} <strong>{role}</strong>{tr(". Seeing this needs the “")}{need}{tr("” permission. Only the owner can change roles.")}</> : tr("Your role does not have the “{a}” permission. Only the owner can change roles.", { a: need })}</p>
      <div className="mt-1.5 flex flex-wrap justify-center gap-2.5"><ALink kind="primary" href="/app/today">{tr("Back to Today")}</ALink></div>
    </section>
    </>
  );
}

/** Segmented pill group used for range / view toggles (aria-pressed buttons). */
export function Segmented<T extends string>({ label, value, onChange, options, tab = false }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; tab?: boolean }) {
  return (
    <div role={tab ? "tablist" : "group"} aria-label={label} className="flex flex-wrap gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
      {options.map((o) => (
        <button key={o.value} type="button" role={tab ? "tab" : undefined} {...(tab ? { "aria-selected": value === o.value } : { "aria-pressed": value === o.value })} onClick={() => onChange(o.value)}
          className={`min-h-9 cursor-pointer rounded-full border-0 px-4 text-sm font-[650] ${tab ? "min-h-10" : ""} ${value === o.value ? "bg-ink text-paper" : "bg-transparent text-ink"}`}>{o.label}</button>
      ))}
    </div>
  );
}

/** Table shell (role=table): rounded card, grey header row, hairline rows. Pass a grid-template-columns class per table. */
export const TABLE_HEAD = "grid gap-3 bg-[#f2efe8] px-4 py-2.5 text-xs font-[650] uppercase tracking-[.06em] text-ink-2 items-center";
export const TABLE_ROW = "grid gap-3 border-t border-[#f0ece4] px-4 py-3 items-center text-sm";
export function TableShell({ label, minW, children }: { label: string; minW: number; children: ReactNode }) {
  return <div role="table" aria-label={label} className="overflow-hidden overflow-x-auto rounded-2xl border border-line bg-white"><div style={{ minWidth: minW }}>{children}</div></div>;
}

export const FILTER_INPUT = "h-11 w-full box-border rounded-[10px] border border-line-strong bg-white px-3 text-[15px] text-ink";
export function FilterField({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return <div className="flex flex-col gap-1.5"><label htmlFor={id} className="text-[13px] font-semibold text-ink-2">{label}</label>{children}</div>;
}
export const FOOT_NOTE = "m-0 text-[13px] text-muted";

/** Form section card used by the New job / New appointment / New expense / Record payment boards (pad 20, gap 16). */
export function FormSection({ title, hint, children, className = "" }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-4 rounded-2xl border border-line bg-white p-5 ${className}`}>
      <div className="flex flex-col gap-0.5"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{title}</h2>{hint && <span className="text-[13px] text-muted">{hint}</span>}</div>
      {children}
    </section>
  );
}
export const FIELD_LABEL = "text-[13px] font-semibold text-ink-2";
export const FIELD_INPUT = "h-11 w-full box-border rounded-[10px] border border-line-strong bg-white px-3 text-[15px] text-ink";
export const FIELD_TEXTAREA = "w-full box-border resize-y rounded-[10px] border border-line-strong bg-white px-3 py-2.5 text-[15px] leading-normal text-ink";
export const HINT = "text-[13px] text-muted";
export function LField({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor={id} className={FIELD_LABEL}>{label}</label>{children}{hint && <span className={HINT}>{hint}</span>}</div>;
}
export const FIELD_GRID = "grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))]";
export const FORM_COLS = "flex flex-wrap items-start gap-6";
export const FORM_MAIN = "flex min-w-0 flex-[999_1_560px] flex-col gap-5";
export const FORM_ASIDE = "sticky top-4 flex min-w-0 max-w-full flex-[1_1_300px] flex-col gap-4";
export const ASIDE_CARD = "flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]";
export function CheckRow({ ok, children }: { ok: boolean; children: ReactNode }) {
  const tr = useT();
  return (
    <li className="flex items-center gap-2">
      <span className={ok ? "text-ok" : "text-muted"} aria-hidden>
        {ok ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2" /></svg>}
      </span>
      <span className="sr-only">{ok ? tr("Done: ") : tr("Pending: ")}</span>{children}
    </li>
  );
}
