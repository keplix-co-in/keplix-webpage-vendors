"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setStaffToken, supabase } from "@/lib/session";
import { AuthShell, BrandLink, ExamplePanel, PanelStat, FormError, GoogleButton, H1, OrDivider, TextField, btnOutline, msgOf } from "./parts";

/** Draft handed to the setup wizard (/setup). Never contains the password. */
export const DRAFT_KEY = "gos_signup_draft";
export type Draft = { garageName?: string; phone?: string };

/** Signup.dc.html: Google, garage name, email, password, optional mobile, terms. The garage itself is created in /setup. */
export function SignupForm() {
  const router = useRouter();
  const [f, setF] = useState({ garageName: "", email: "", password: "", mobile: "" });
  const [agree, setAgree] = useState(false);
  const [taken, setTaken] = useState(false); const [err, setErr] = useState(""); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    void supabase()?.auth.getSession().then(({ data }) => { if (data.session) router.replace("/setup"); });
  }, [router]);

  const saveDraft = () => localStorage.setItem(DRAFT_KEY, JSON.stringify({ garageName: f.garageName, phone: f.mobile } satisfies Draft));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setNote(""); setTaken(false);
    try {
      const c = supabase(); if (!c) throw new Error("Sign-up is not configured");
      setStaffToken(null); saveDraft();
      const { data, error } = await c.auth.signUp({ email: f.email, password: f.password });
      if (error) { if (/already|registered/i.test(error.message)) { setTaken(true); return; } throw error; }
      if (data.user && data.user.identities?.length === 0) { setTaken(true); return; }
      if (!data.session) { setNote("Check your email to confirm your account, then log in. Your garage name is saved."); return; }
      router.push("/setup");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  async function google() {
    const c = supabase(); if (!c) return setErr("Sign-up is not configured");
    setStaffToken(null); saveDraft();
    await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/setup` } });
  }
  return (
    <AuthShell tagline="UPI payments go straight to your garage. We take ₹0."
      panel={<ExamplePanel rows={[["HR 26 EB 1092", "Approved", "#dde8fd", "#1d3f99"], ["HR 55 AL 6612", "Ready", "#d8f3e1", "#135c32"]]} left="Sharma Auto Works · Today" right={<span className="rounded-full bg-[#d8f3e1] px-2.5 py-[3px] text-xs font-semibold text-ok">Business trial</span>} footer={<PanelStat label="Collected today" value="₹18,240" color="#86efac" />} />}>
      <BrandLink />
      <H1 title="Start your garage on KEPLIX" sub="30-day Business trial. No card. Set up in about 5 minutes." />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <GoogleButton onClick={google} disabled={busy} />
        <OrDivider />
        <TextField id="garage" label="Garage name" autoComplete="organization" required minLength={2} help="This is printed on your bills." value={f.garageName} onChange={set("garageName")} />
        <div className="flex flex-col gap-1.5">
          <TextField id="email" label="Email" type="email" autoComplete="email" required value={f.email} onChange={set("email")}
            error={taken ? "This email already has a KEPLIX account." : undefined} help="We send your bills and daily hisab summary here." />
          {taken && <Link href="/login" className="text-sm font-semibold text-[#9b1c1c]">Log in instead</Link>}
        </div>
        <TextField id="password" label="Password" type="password" autoComplete="new-password" required minLength={8} help="At least 8 letters or numbers." value={f.password} onChange={set("password")} />
        <TextField id="mobile" label="Mobile number" optional type="tel" inputMode="tel" autoComplete="tel" placeholder="98110 22457" help="We use it only to send you WhatsApp help and your daily summary." value={f.mobile} onChange={set("mobile")} />
        <div className="flex items-start gap-3">
          <input id="terms" type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-px size-[22px] flex-none accent-ink" />
          <label htmlFor="terms" className="text-sm leading-[1.5] text-ink-2">I agree to the <a href="https://keplix.co.in/terms" target="_blank" rel="noreferrer" className="font-semibold text-ink">Terms</a> and <a href="https://keplix.co.in/privacy-policy" target="_blank" rel="noreferrer" className="font-semibold text-ink">Privacy Policy</a>.</label>
        </div>
        <FormError message={err} />
        {note && <p role="status" className="m-0 rounded-lg bg-[#d8f3e1] p-3 text-sm font-semibold text-ok">{note}</p>}
        <button type="submit" disabled={busy} className={btnOutline}>Create my account</button>
      </form>
      <p className="m-0 text-[15px] text-ink-2">Already have an account? <Link href="/login" className="font-semibold text-ink">Log in</Link></p>
    </AuthShell>
  );
}
