"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { OfflineGuard } from "./kit";
import { StaffScene } from "./StaffScene";

const KEY = "h-12 rounded-2xl border border-line-strong bg-white font-mono text-2xl font-semibold shadow-[0_3px_0_#d4cec2] active:translate-y-[3px] active:shadow-none disabled:opacity-50";

const OFF = "Your login is switched off. Ask the garage owner to switch it on.";

/**
 * Staff login: mobile number + 6-digit PIN. Laptop: type and press Enter. Phone: the on-screen keypad
 * (hidden where there is a mouse, see .kx-pad in globals.css). The server counts wrong PINs and locks for 15 minutes.
 */
export function StaffLoginForm({ off = false }: { off?: boolean }) {
  const router = useRouter();
  const [phone, setPhone] = useState(""); const [pin, setPin] = useState("");
  const [msg, setMsg] = useState(off ? OFF : ""); const [busy, setBusy] = useState(false); const [inside, setInside] = useState(false);

  const type = (v: string) => { setPin(v.replace(/\D/g, "").slice(0, 6)); setMsg(""); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return setMsg("Enter your mobile number.");
    if (pin.length !== 6) return setMsg("Enter your 6-digit PIN.");
    setBusy(true); setMsg("");
    try { const { token } = await api.staffLogin({ phone: phone.trim(), pin }); setStaffToken(token); setInside(true); router.push("/app/today"); }
    catch (err) { setMsg(err instanceof ApiError && err.code === "ACCOUNT_DISABLED" ? OFF : err instanceof Error ? err.message : "Could not log in. Try again."); setPin(""); setBusy(false); }
  }

  const go = (cls: string) => <button type="submit" disabled={busy} className={`rounded-2xl bg-[#c2410c] font-bold text-white shadow-[0_3px_0_#8a2d08] active:translate-y-[3px] active:shadow-none disabled:opacity-60 ${cls}`}>{busy ? "Opening…" : "Log in"}</button>;

  return (
    <OfflineGuard>
      <main className="flex min-h-dvh flex-col bg-[#16130e] text-ink lg:grid lg:grid-cols-[1.15fr_1fr]">
        <section className="relative h-[204px] flex-none overflow-hidden text-[#ede8df] lg:h-auto">
          <StaffScene leaving={inside} />
          <div className="relative flex h-full flex-col gap-1 p-5 lg:gap-2 lg:p-12">
            <img src="/keplix-logo-light.png" alt="KEPLIX" className="h-7 w-auto self-start lg:h-10" />
            <h1 className="mt-1 text-2xl font-bold lg:mt-10 lg:text-6xl">KEPLIX staff</h1>
            <p className="text-sm text-[#b3ab9e] lg:text-xl">Mechanic, manager or receptionist</p>
          </div>
        </section>
        <section className="relative -mt-5 flex flex-1 items-start justify-center rounded-t-3xl bg-paper px-5 py-5 lg:mt-0 lg:items-center lg:rounded-none">
          <form onSubmit={submit} noValidate className="flex w-full max-w-sm flex-col gap-3.5 lg:gap-6">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Mobile number
              <input type="tel" autoComplete="username" autoFocus maxLength={15} value={phone} onChange={(e) => { setPhone(e.target.value); setMsg(""); }} className="h-12 w-full rounded-xl border border-line-strong bg-white px-4 text-lg outline-none focus:border-ink" />
            </label>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pin" className="text-sm font-semibold">6-digit PIN</label>
              {/* one real input over six boxes: the keyboard, paste and password managers all work */}
              <div key={msg} className={`relative grid grid-cols-6 gap-2 ${msg ? "kx-shake" : ""}`}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <span key={i} aria-hidden className={`kx-box grid h-12 place-items-center rounded-xl border-2 bg-white ${msg ? "border-[#b42318]" : i === pin.length ? "kx-next border-[#c2410c]" : "border-line-strong"}`}>
                    {pin[i] && <span className="kx-nut h-4 w-4 rounded-full border-[5px] border-ink" />}
                  </span>
                ))}
                <input id="pin" type="password" inputMode="none" autoComplete="current-password" value={pin} onChange={(e) => type(e.target.value)} className="absolute inset-0 h-full w-full cursor-text opacity-0" />
              </div>
              <p role="alert" className="min-h-5 text-center text-sm font-semibold text-bad-ink">{msg}</p>
            </div>
            <div className="kx-pad -mt-2 grid grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" disabled={busy} onClick={() => type(pin + d)} className={KEY}>{d}</button>)}
              <button type="button" aria-label="Delete last digit" disabled={busy} onClick={() => type(pin.slice(0, -1))} className={`${KEY} text-xl`}>⌫</button>
              <button type="button" disabled={busy} onClick={() => type(pin + "0")} className={KEY}>0</button>
              {go("h-12 text-base")}
            </div>
            <div className="kx-mouse">{go("h-13 w-full text-base")}<p className="mt-2 text-center text-xs text-muted">Type your PIN and press Enter</p></div>
            <div className="flex justify-between gap-3 text-sm text-ink-2">
              <span>Forgot PIN? Ask the owner or a manager.</span>
              <Link href="/login" className="flex-none font-semibold text-ink underline">Owner? Sign in</Link>
            </div>
          </form>
        </section>
      </main>
    </OfflineGuard>
  );
}
