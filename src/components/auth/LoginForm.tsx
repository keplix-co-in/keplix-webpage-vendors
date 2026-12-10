"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setStaffToken, supabase } from "@/lib/session";
import { Icon, ICON } from "@/components/marketing/shared";
import { AuthShell, BrandLink, ExamplePanel, PanelStat, FormError, GoogleButton, H1, OrDivider, TextField, btnOutline, msgOf } from "./parts";

/** Login.dc.html: owner/manager, Google + email/password, link to staff PIN login. */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [pwErr, setPwErr] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setPwErr("");
    try {
      const c = supabase(); if (!c) throw new Error("Sign-in is not configured");
      setStaffToken(null);
      const { error } = await c.auth.signInWithPassword({ email, password });
      if (error) {
        if (/invalid login/i.test(error.message)) setPwErr("That password is not right. Try again or reset it."); else throw error;
        return;
      }
      router.push("/app/today");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  async function google() {
    const c = supabase(); if (!c) return setErr("Sign-in is not configured");
    setStaffToken(null);
    await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/app/today` } });
  }
  return (
    <AuthShell tagline="Your garage is where you left it. Log in and carry on."
      panel={<ExamplePanel rows={[["HR 51 BK 7730", "Estimate sent", "#fdf0c8", "#7a4b05"], ["DL 8C AF 4421", "In work", "#dde8fd", "#1d3f99"]]} left="Sharma Auto Works" right={<span>Wednesday, 9 Dec</span>} footer={<PanelStat label="Udhaar due" value="₹26,500" color="#fca5a5" />} />}>
      <BrandLink />
      <H1 title="Log in" sub="Owner or manager. Welcome back." />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <GoogleButton onClick={google} disabled={busy} />
        <OrDivider />
        <TextField id="email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField id="password" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
          error={pwErr || undefined} labelExtra={<Link href="/forgot-password" className="text-sm font-semibold text-ink">Forgot password?</Link>} />
        <FormError message={err} />
        <button type="submit" disabled={busy} className={btnOutline}>Log in</button>
      </form>
      <div className="flex flex-col gap-2.5 rounded-2xl bg-[#f2efe8] p-4">
        <span className="text-[15px] text-ink-2">Mechanic or staff?</span>
        <Link href="/login/staff" className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink">Log in with your PIN <Icon d={ICON.arrow} stroke={1.8} /></Link>
      </div>
      <p className="m-0 text-[15px] text-ink-2">New here? <Link href="/signup" className="font-semibold text-ink">Start your 30-day trial</Link></p>
    </AuthShell>
  );
}
