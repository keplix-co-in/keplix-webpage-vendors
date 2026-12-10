"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { ICON, Icon } from "@/components/marketing/shared";

/**
 * StaffLogin.dc.html (390px phone layout): brand row, who you are, PIN dots, 3x4 keypad.
 * Gap: the canvas shows "pick your name" avatars, but the API has no public staff list and
 * staffLogin takes phone + PIN, so the name picker is a phone number field instead.
 */
export function StaffLoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState(""); const [pin, setPin] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const bad = msg !== "";

  async function submit(p: string) {
    if (!phone.trim()) { setMsg("Enter your phone number first."); return; }
    setBusy(true); setMsg("");
    try { const { token } = await api.staffLogin({ phone, pin: p }); setStaffToken(token); router.push("/app/today"); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Wrong PIN."); setPin(""); }
    finally { setBusy(false); }
  }
  function press(d: string) {
    if (busy || pin.length >= 6) return;
    const next = pin + d; setPin(next); setMsg("");
    if (next.length === 6) void submit(next);
  }
  const key = "min-h-[58px] rounded-[14px] border border-line-strong bg-white text-2xl font-semibold text-ink active:bg-paper disabled:opacity-60";
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col bg-paper text-ink">
      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-[10px] bg-night text-night-text"><Icon d={ICON.wrench} stroke={1.8} /></span>
          <div className="flex flex-col"><span className="font-heading text-lg font-bold leading-tight">Garage OS</span><span className="text-[13px] text-muted">Staff login</span></div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="text-[15px] font-semibold">Your phone number</label>
          <input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98110 22457"
            className="h-12 w-full box-border rounded-xl border border-line-strong bg-white px-3 text-lg" />
        </div>
        <div className="flex flex-col items-center gap-2 pt-1">
          <span id="pin-l" className="text-[15px] text-ink-2">Enter your 6-digit PIN</span>
          <div role="img" aria-labelledby="pin-l" aria-label={`${pin.length} of 6 digits entered`} className="flex h-[18px] items-center gap-3.5">
            {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`box-border size-4 rounded-full border-2 ${bad ? "border-bad bg-bad" : `border-ink ${i < pin.length ? "bg-ink" : "bg-transparent"}`}`} />)}
          </div>
          <span role="status" className="min-h-5 text-sm font-semibold text-bad">{msg}</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} type="button" onClick={() => press(d)} disabled={busy} className={key}>{d}</button>)}
          <span />
          <button type="button" onClick={() => press("0")} disabled={busy} className={key}>0</button>
          <button type="button" aria-label="Delete last digit" onClick={() => setPin((p) => p.slice(0, -1))} disabled={busy} className={`${key} grid place-items-center bg-[#f2efe8]`}><Icon d={ICON.back} size={22} stroke={1.8} /></button>
        </div>
      </div>
      <div className="flex flex-col items-center gap-0.5 px-5 pb-5 pt-2.5">
        <span className="text-sm text-ink-2">Forgot PIN? Ask the owner.</span>
        <Link href="/login" className="inline-flex min-h-11 items-center text-sm font-semibold text-ink">Owner or manager? Log in here</Link>
      </div>
    </div>
  );
}
