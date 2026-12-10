"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { Icon, ICON, Logo } from "@/components/marketing/shared";
import { FormError, msgOf } from "./parts";

/** Six single-digit boxes (StaffInvite.dc.html). Auto-advances, backspace goes back, paste fills all. */
function PinBoxes({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const set = (i: number, d: string) => {
    const a = value.padEnd(6, " ").split(""); a[i] = d || " ";
    onChange(a.join("").replace(/ +$/, "").replace(/ /g, ""));
    if (d && i < 5) refs.current[i + 1]?.focus();
  };
  return (
    <div role="group" aria-label={label} className="grid grid-cols-6 gap-2">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} type="password" inputMode="numeric" autoComplete="off" maxLength={1} aria-label={`PIN digit ${i + 1}`}
          value={value[i] ?? ""} onChange={(e) => set(i, e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => { if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => { const t = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6); if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 5)]?.focus(); } }}
          className="box-border h-14 w-full min-w-0 rounded-xl border border-line-strong bg-white text-center font-mono text-2xl font-semibold" />
      ))}
    </div>
  );
}

/** StaffInvite.dc.html (phone layout). Gaps: the invite API returns no inviter name or role permissions, and the app has no Hindi, so those canvas parts are not shown. */
export function JoinForm({ token }: { token: string }) {
  const router = useRouter();
  const info = useQuery({ queryKey: ["invite", token], queryFn: () => api.invite(token), retry: false });
  const [pin, setPin] = useState(""); const [pin2, setPin2] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!/^\d{6}$/.test(pin)) return setErr("PIN must be 6 digits");
    if (pin !== pin2) return setErr("The two PINs do not match");
    setBusy(true);
    try { const { token: t } = await api.acceptInvite(token, pin); setStaffToken(t); router.push("/app/today"); }
    catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  const d = info.data;
  return (
    <form onSubmit={submit} className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col bg-paper text-ink">
      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-5">
        <div className="flex items-center gap-2.5 font-heading text-lg font-bold"><Logo size={30} />Garage OS</div>
        {info.isLoading && <p className="text-sm text-muted" aria-live="polite">Loading your invite…</p>}
        {info.error && (
          <div role="alert" className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4">
            <h1 className="m-0 font-heading text-[25px] font-bold leading-[1.15]">This invite is not valid</h1>
            <p className="m-0 text-[15px] text-ink-2">{msgOf(info.error)} It may have expired. Ask your owner for a new one.</p>
          </div>
        )}
        {d && <>
          <h1 className="m-0 text-balance font-heading text-[25px] font-bold leading-[1.15] tracking-[-0.025em]">You have been added to {d.garageName} as {d.roleName}</h1>
          <p className="m-0 text-[15px] text-ink-2">Hi {d.staffName}. Make a PIN to log in on your own phone.</p>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink-2">Make a 6-digit PIN</span>
            <PinBoxes label="Make a 6-digit PIN" value={pin} onChange={setPin} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-ink-2">Type the same PIN again</span>
            <PinBoxes label="Type the PIN again" value={pin2} onChange={setPin2} />
            <span className="text-[13px] text-muted">Do not share your PIN. The owner can reset it any time.</span>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-3.5">
            <span className="text-[15px] font-semibold">What you will see as {d.roleName}</span>
            <p className="m-0 flex items-center gap-2 text-sm text-ink-2"><Icon d={ICON.check} size={16} stroke={1.8} className="text-ok" />The owner decides what you can see and do.</p>
          </div>
          <FormError message={err} />
        </>}
      </div>
      {d && <div className="px-5 pb-5 pt-3"><button type="submit" disabled={busy} className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-accent text-base font-semibold text-white hover:bg-accent-dark disabled:opacity-60">Save PIN and start</button></div>}
    </form>
  );
}
