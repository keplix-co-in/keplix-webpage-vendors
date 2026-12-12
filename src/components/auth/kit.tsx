"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ErrOfflineBoard } from "./boards/ErrOffline";

export function msgOf(e: unknown, fallback = "Something went wrong. Try again."): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

/** Loose text form: one record, one change handler per field id (the boards bind inputs by id). */
export function useForm(initial: Record<string, string> = {}) {
  const [f, setF] = useState<Record<string, string>>(initial);
  const set = (k: string, val: string) => setF((cur) => ({ ...cur, [k]: val }));
  const on = (k: string) => (e: { target: { value: string; type?: string; checked?: boolean } }) =>
    set(k, e.target.type === "checkbox" ? (e.target.checked ? "1" : "") : e.target.value);
  return { f, set, on };
}

/** True while the browser has a network connection. */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    up();
    window.addEventListener("online", up); window.addEventListener("offline", up);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", up); };
  }, []);
  return [online, () => setOnline(navigator.onLine)] as const;
}

/** Shows the "No internet" screen (Err-Offline board) instead of the page while the phone is offline. */
export function OfflineGuard({ children }: { children: ReactNode }) {
  const [online, recheck] = useOnline();
  if (online) return <>{children}</>;
  return <Phone><ErrOfflineBoard v={{ retry: recheck }} /></Phone>;
}

/** Centres a phone-sized board on bigger screens. */
/* On wide screens (>=900px, see globals.css .kx-phone) a dark brand panel fills the left and the
   board sits in a card on the right, so desktop is not one thin column. `bare` skips the panel
   (the Welcome board already has its own two-panel desktop layout). */
export function Phone({ children, bare }: { children: ReactNode; bare?: boolean }) {
  if (bare) return <div style={{ display: "flex", justifyContent: "center", background: "#faf8f4", minHeight: "100dvh" }}>{children}</div>;
  return (
    <div className="kx-phone" style={{ display: "flex", justifyContent: "center", background: "#faf8f4", minHeight: "100dvh" }}>
      <aside className="kx-phone-brand" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/keplix-logo-light.png" alt="" style={{ height: 40, width: "auto", alignSelf: "flex-start" }} />
        <div>
          <p className="kx-phone-brand-h">Run your garage from one screen.</p>
          <p className="kx-phone-brand-p">Jobs, GST bills, UPI, stock and staff — all in KEPLIX.</p>
        </div>
      </aside>
      <div className="kx-phone-board">{children}</div>
    </div>
  );
}

const BOX = {
  code: { h: 60, r: 14, font: "600 26px 'Geist Mono',monospace", gap: 10, bd: "1.5px" },
  pin: { h: 48, r: 12, font: "600 22px 'Geist Mono',monospace", gap: 8, bd: "1px" },
} as const;

/** Six single-digit boxes (code from the email, or a PIN). Auto-advance, backspace goes back, paste fills all. */
export function DigitBoxes({ label, value, onChange, kind, secret }: { label: string; value: string; onChange: (v: string) => void; kind: "code" | "pin"; secret?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const b = BOX[kind];
  const set = (i: number, d: string) => {
    const a = value.padEnd(6, " ").split(""); a[i] = d || " ";
    onChange(a.join("").replace(/ /g, "").slice(0, 6));
    if (d && i < 5) refs.current[i + 1]?.focus();
  };
  return (
    <div role="group" aria-label={label} style={{ display: "grid", gridTemplateColumns: "repeat(6,minmax(0,1fr))", gap: b.gap }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} type={secret ? "password" : "text"} inputMode="numeric" autoComplete={kind === "code" ? "one-time-code" : "off"} maxLength={1}
          aria-label={`${kind === "code" ? "Code" : label} digit ${i + 1}`} value={value[i] ?? ""}
          onChange={(e) => set(i, e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => { if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => { const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 5)]?.focus(); } }}
          style={{ width: "100%", minWidth: 0, height: b.h, border: `${b.bd} solid ${kind === "code" && value[i] ? "#17140f" : "#d4cec2"}`, borderRadius: b.r, textAlign: "center", font: b.font, background: "#ffffff", boxSizing: "border-box" }} />
      ))}
    </div>
  );
}

/** m:ss countdown that ticks once a second. */
export function useCountdown(): [number, (s: number) => void] {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, setLeft];
}
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
