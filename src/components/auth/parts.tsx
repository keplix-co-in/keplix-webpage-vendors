import Link from "next/link";
import type { InputHTMLAttributes, ReactNode } from "react";
import { dotsNight, ICON, Icon, Logo, Plate } from "@/components/marketing/shared";

export const inputCls = "h-11 w-full box-border rounded-[10px] border border-line-strong bg-white px-3 text-base";
export const btnPrimary = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-accent px-[18px] text-base font-semibold text-white no-underline hover:bg-accent-dark disabled:opacity-60";
export const btnOutline = "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl border border-line-strong bg-white px-[18px] text-base font-semibold text-ink no-underline hover:bg-paper disabled:opacity-60";

export function BrandLink() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 font-heading text-xl font-bold tracking-[-0.02em] text-ink no-underline">
      <Logo />Garage OS
    </Link>
  );
}

/** Left form column (max 440px) + right night panel, as in Login/Signup/ForgotPassword boards. Panel is decorative and hidden on phones. */
export function AuthShell({ children, panel, tagline }: { children: ReactNode; panel?: ReactNode; tagline: string }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-paper text-ink">
      <div className="box-border flex flex-[1_1_440px] justify-center px-6 py-10">
        <div className="flex w-full max-w-[440px] flex-col gap-6">{children}</div>
      </div>
      <div className="hidden min-w-0 flex-[999_1_420px] items-center justify-center px-8 py-14 text-night-text lg:flex" style={dotsNight}>
        <div className="flex w-full max-w-[440px] flex-col gap-7">
          {panel}
          <p className="m-0 text-balance font-heading text-2xl font-semibold leading-[1.25] tracking-[-0.02em]">{tagline}</p>
        </div>
      </div>
    </div>
  );
}

export function H1({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="m-0 text-balance font-heading text-[34px] font-bold leading-[1.1] tracking-[-0.03em]">{title}</h1>
      {sub && <p className="m-0 text-base leading-[1.5] text-ink-2">{sub}</p>}
    </div>
  );
}

export function TextField({ id, label, help, error, labelExtra, optional, ...p }: { id: string; label: string; help?: string; error?: string; labelExtra?: ReactNode; optional?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const msg = error ?? help;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[13px] font-semibold text-ink-2">{label}{optional && <span className="font-medium text-muted"> (optional)</span>}</label>
        {labelExtra}
      </div>
      <input id={id} name={id} aria-invalid={error ? true : undefined} aria-describedby={msg ? `${id}-msg` : undefined} {...p} className={`${inputCls} ${error ? "border-bad" : ""} ${p.className ?? ""}`} />
      {msg && <span id={`${id}-msg`} className={`text-[13px] ${error ? "font-semibold text-bad" : "text-muted"}`}>{msg}</span>}
    </div>
  );
}

export function GoogleButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return <button type="button" onClick={onClick} disabled={disabled} className={btnPrimary}><Icon d={ICON.globe} size={20} stroke={1.8} />Continue with Google</button>;
}
export function OrDivider() {
  return <div className="flex items-center gap-3 text-[13px] text-muted"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div>;
}
export function FormError({ message }: { message: string }) {
  return message ? <p role="alert" className="m-0 rounded-lg bg-[#fde4e1] p-3 text-sm font-semibold text-bad">{message}</p> : null;
}
export function msgOf(e: unknown, fallback = "Something went wrong. Try again."): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

/** Decorative example card for the night panel. Labelled as an example: there is no real garage before login. */
export function ExamplePanel({ rows, footer, left = "Example garage board", right }: { rows: [string, string, string, string][]; footer?: ReactNode; left?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3.5 rounded-[20px] border border-night-line bg-[#221e17] p-[18px]" aria-hidden="true">
      <div className="flex items-center justify-between text-[13px] text-night-muted"><span>{left}</span>{right}</div>
      {rows.map(([plate, label, bg, fg]) => (
        <div key={plate} className="flex items-center justify-between gap-2.5 rounded-xl border border-night-line bg-night p-3">
          <Plate plate={plate} tone="night" size="md" />
          <span className="rounded-full px-2.5 py-[3px] text-xs font-semibold" style={{ background: bg, color: fg }}>{label}</span>
        </div>
      ))}
      {footer}
    </div>
  );
}
export function PanelStat({ label, value, color }: { label: string; value: string; color: string }) {
  return <div className="flex justify-between pt-1 text-[15px]"><span className="text-night-muted">{label}</span><span className="font-semibold tabular-nums" style={{ color }}>{value}</span></div>;
}
export function BackToLogin() {
  return <Link href="/login" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink"><Icon d={ICON.back} size={18} stroke={1.8} />Back to log in</Link>;
}
