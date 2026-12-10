"use client";
import { useState } from "react";
import { supabase } from "@/lib/session";
import { ICON, Icon } from "@/components/marketing/shared";
import { AuthShell, BackToLogin, BrandLink, ExamplePanel, FormError, H1, TextField, btnOutline, btnPrimary, msgOf } from "./parts";

/** ForgotPassword.dc.html. Uses Supabase resetPasswordForEmail; the link returns to /login. */
export function ForgotForm() {
  const [email, setEmail] = useState(""); const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");

  async function send(e?: React.FormEvent) {
    e?.preventDefault(); setBusy(true); setErr("");
    try {
      const c = supabase(); if (!c) throw new Error("Password reset is not configured");
      const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/reset-password` });
      if (error) throw error;
      setSent(true);
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  return (
    <AuthShell tagline="Forgot your password? It happens. One email fixes it."
      panel={
        <div className="flex flex-col gap-3.5 rounded-[20px] border border-night-line bg-[#221e17] p-[18px]">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-[10px] bg-night-line text-night-text"><Icon d={ICON.lock} size={20} stroke={1.8} /></span>
            <span className="text-[15px]">Your garage data stays locked until you log in.</span>
          </div>
          <div className="flex flex-col gap-2 text-sm text-night-muted"><span>Bills, customers and udhaar are backed up every day.</span><span>Only people you invite can see them.</span></div>
        </div>
      }>
      <BrandLink />
      {sent ? (
        <div role="status" className="flex flex-col gap-5">
          <span className="grid size-[52px] place-items-center rounded-[14px] bg-[#d8f3e1] text-ok"><Icon d={ICON.check} size={26} stroke={1.8} /></span>
          <H1 title="Check your email" sub={`We sent a reset link to ${email}. The link works for a limited time.`} />
          <p className="m-0 text-sm text-muted">Nothing there? Look in Spam, or ask for a new link.</p>
          <button type="button" onClick={() => void send()} disabled={busy} className={`${btnOutline} self-start`}>Send again</button>
          <FormError message={err} />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <H1 title="Reset your password" sub="Enter your email. We will send you a link." />
          <form onSubmit={send} className="flex flex-col gap-4">
            <TextField id="email" label="Email" type="email" autoComplete="email" required placeholder="you@example.com" help="Use the email you signed up with." value={email} onChange={(e) => setEmail(e.target.value)} />
            <FormError message={err} />
            <button type="submit" disabled={busy} className={btnPrimary}>Send reset link</button>
          </form>
        </div>
      )}
      <BackToLogin />
    </AuthShell>
  );
}
