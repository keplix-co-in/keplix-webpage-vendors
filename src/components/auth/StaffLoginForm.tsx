"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { OfflineGuard } from "./kit";

const INPUT = "h-13 w-full rounded-xl border border-line-strong bg-white px-4 text-lg outline-none focus:border-ink";

/** Staff login: mobile number + 6-digit PIN. The server counts wrong PINs and locks for 15 minutes. */
export function StaffLoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState(""); const [pin, setPin] = useState(""); const [show, setShow] = useState(false);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!phone.trim()) return setMsg("Enter your mobile number.");
    if (pin.length !== 6) return setMsg("Enter your 6-digit PIN.");
    setBusy(true); setMsg("");
    try { const { token } = await api.staffLogin({ phone: phone.trim(), pin }); setStaffToken(token); router.push("/app/today"); }
    catch (err) { setMsg(err instanceof Error ? err.message : "Could not log in. Try again."); setPin(""); }
    finally { setBusy(false); }
  }

  return (
    <OfflineGuard>
      <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-paper text-ink lg:grid-cols-2 lg:grid-rows-1">
        <section className="flex flex-col gap-3 bg-[#16130e] px-6 py-7 text-[#ede8df] lg:justify-between lg:p-12">
          <img src="/keplix-logo-light.png" alt="KEPLIX" className="h-8 w-auto self-start lg:h-10" />
          <div>
            <h1 className="text-2xl font-bold lg:text-4xl">KEPLIX staff</h1>
            <p className="mt-1 text-sm text-[#b3ab9e] lg:text-lg">Mechanic, manager or receptionist</p>
          </div>
          <span aria-hidden className="hidden lg:block" />
        </section>
        <section className="flex items-start justify-center px-5 py-8 lg:items-center">
          <form onSubmit={submit} noValidate className="flex w-full max-w-sm flex-col gap-5">
            <h2 className="text-xl font-bold">Log in</h2>
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              Mobile number
              <input type="tel" inputMode="numeric" autoComplete="username" maxLength={15} value={phone} onChange={(e) => { setPhone(e.target.value); setMsg(""); }} className={INPUT} />
            </label>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pin" className="text-sm font-semibold">6-digit PIN</label>
              <div className="relative">
                <input id="pin" type={show ? "text" : "password"} inputMode="numeric" autoComplete="current-password" maxLength={6} value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setMsg(""); }} className={`${INPUT} pr-20 tracking-[0.35em]`} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 px-4 text-sm font-semibold underline">{show ? "Hide" : "Show"}</button>
              </div>
            </div>
            {msg && <p role="alert" className="text-sm font-semibold text-bad-ink">{msg}</p>}
            <button type="submit" disabled={busy} className="h-13 rounded-xl bg-[#c2410c] text-base font-bold text-white disabled:opacity-60">{busy ? "Logging in…" : "Log in"}</button>
            <p className="text-sm text-ink-2">Forgot PIN? Ask the owner or a manager.</p>
            <Link href="/login" className="text-sm font-semibold underline">Owner? Sign in here</Link>
          </form>
        </section>
      </main>
    </OfflineGuard>
  );
}
