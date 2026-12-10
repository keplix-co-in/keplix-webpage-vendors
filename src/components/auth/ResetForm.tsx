"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/session";
import { AuthShell, BackToLogin, BrandLink, FormError, H1, TextField, btnPrimary, msgOf } from "./parts";

/** Landing page of the reset email link (Supabase puts a recovery session in the URL). Not in the canvas; minimal, same styling. */
export function ResetForm() {
  const router = useRouter();
  const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const c = supabase(); if (!c) throw new Error("Password reset is not configured");
      const { error } = await c.auth.updateUser({ password: pw }); if (error) throw error;
      router.push("/app/today");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  return (
    <AuthShell tagline="Forgot your password? It happens. One email fixes it.">
      <BrandLink />
      <H1 title="Choose a new password" sub="Pick something you have not used before." />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField id="pw" label="New password" type="password" autoComplete="new-password" minLength={8} required help="At least 8 letters or numbers." value={pw} onChange={(e) => setPw(e.target.value)} />
        <FormError message={err} />
        <button type="submit" disabled={busy} className={btnPrimary}>Save password</button>
      </form>
      <BackToLogin />
    </AuthShell>
  );
}
