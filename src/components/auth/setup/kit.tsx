"use client";
import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { SetupArt } from "./SetupArt";

export const BOX = "box-border w-full min-h-12 rounded-xl border border-[#d4cec2] bg-white px-3.5 text-base text-[#17140f]";
export const primaryLink = "inline-flex min-h-[50px] cursor-pointer items-center justify-center rounded-[14px] border-0 bg-[#c2410c] px-[22px] text-base font-semibold text-white no-underline disabled:opacity-60";
const PLAIN = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[14px] border border-[#d4cec2] bg-white px-[18px] text-[15px] font-semibold text-[#17140f] disabled:opacity-60";

export function Shell({ title, note, headline, children }: { title: string; note?: string; headline: string; children: ReactNode }) {
  return (
    <>
      <style>{"@media (max-width: 899px){.kx-art{display:none}}"}</style>
      <div className="flex min-h-screen flex-wrap bg-[#faf8f4] text-[#17140f]">
        <main className="box-border flex flex-[1_1_480px] items-center justify-center px-4 py-6">
          <div className="flex w-full max-w-[520px] flex-col gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo */}
            <img src="/keplix-logo.png" alt="KEPLIX" className="block h-[38px] w-auto self-start" />
            <div className="flex flex-col gap-1.5">
              <h1 className="m-0 text-[28px] font-bold leading-[1.15] tracking-[-0.02em]" style={{ fontFamily: "var(--font-bricolage, 'Bricolage Grotesque'), sans-serif" }}>{title}</h1>
              {note && <p className="m-0 text-[15px] leading-normal text-[#3b362f]">{note}</p>}
            </div>
            {children}
          </div>
        </main>
        <SetupArt headline={headline} />
      </div>
    </>
  );
}

export const Btn = ({ plain, className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { plain?: boolean }) =>
  <button type="button" className={`${plain ? PLAIN : primaryLink} ${className}`} {...p} />;

type Wrap = { label: string; hint?: string };
function Labelled({ label, hint, id, children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-[#3b362f]">{label}</label>
      {children}
      {hint && <span id={`${id}-h`} className="text-[13px] leading-snug text-[#5f594f]">{hint}</span>}
    </div>
  );
}
export function TextField({ label, hint, ...p }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return <Labelled label={label} hint={hint} id={id}><input id={id} type="text" aria-describedby={hint ? `${id}-h` : undefined} className={BOX} {...p} /></Labelled>;
}
export function AreaField({ label, hint, ...p }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return <Labelled label={label} hint={hint} id={id}><textarea id={id} rows={3} aria-describedby={hint ? `${id}-h` : undefined} className={`${BOX} py-2.5`} {...p} /></Labelled>;
}
export function SelectField({ label, hint, children, ...p }: Wrap & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return <Labelled label={label} hint={hint} id={id}><select id={id} aria-describedby={hint ? `${id}-h` : undefined} className={BOX} {...p}>{children}</select></Labelled>;
}

export function Choice({ on, onPick, title, note }: { on: boolean; onPick: () => void; title: string; note?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick} className={`flex min-h-12 cursor-pointer flex-col justify-center gap-0.5 rounded-xl px-4 py-2.5 text-left text-[#17140f] ${on ? "border-2 border-[#c2410c] bg-[#fff0e6]" : "border border-[#d4cec2] bg-white"}`}>
      <span className="text-[15px] font-[650]">{title}</span>
      {note && <span className="text-[13px] text-[#3b362f]">{note}</span>}
    </button>
  );
}

/** Error line plus Back and the main button, the same on every step. */
export function Foot({ err, busy, onBack, backLabel, onNext, nextLabel, extra }: { err: string; busy: boolean; onBack: () => void; backLabel: string; onNext: () => void; nextLabel: string; extra?: ReactNode }) {
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      {err && <p role="alert" className="m-0 text-sm font-semibold text-[#b42318]">{err}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Btn plain disabled={busy} onClick={onBack}>{backLabel}</Btn>
        <div className="flex flex-wrap items-center gap-2">{extra}<Btn disabled={busy} onClick={onNext}>{nextLabel}</Btn></div>
      </div>
    </div>
  );
}
