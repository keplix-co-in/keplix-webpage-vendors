"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { setStaffToken, supabase } from "@/lib/session";
import { SignupBoard } from "./boards/Signup";
import { OfflineGuard, msgOf, useForm } from "./kit";

/** Draft handed to the setup wizard (/setup) and the verify step. Never contains the password. */
export const DRAFT_KEY = "gos_signup_draft";
export const VERIFY_EMAIL_KEY = "kx-verify-email";
export type Draft = { garageName?: string; phone?: string };

/** Signup board: Google, garage name, email, password, optional mobile, terms. The garage itself is created in /setup. */
export function SignupForm() {
  const router = useRouter();
  const { f, on } = useForm();
  const [taken, setTaken] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => { void supabase()?.auth.getSession().then(({ data }) => { if (data.session) router.replace("/setup"); }); }, [router]);
  const saveDraft = () => localStorage.setItem(DRAFT_KEY, JSON.stringify({ garageName: f.gname ?? "", phone: f.mob ?? "" } satisfies Draft));

  async function submit() {
    setErr(""); setTaken(false);
    if ((f.gname ?? "").trim().length < 2) return setErr("Enter your garage name.");
    if (!/^\S+@\S+\.\S+$/.test((f.semail ?? "").trim())) return setErr("Enter a valid email.");
    if ((f.spw ?? "").length < 8) return setErr("Password needs at least 8 letters or numbers.");
    if (f.terms !== "1") return setErr("Tick the box to agree to the Terms and Privacy Policy.");
    setBusy(true);
    try {
      const c = supabase(); if (!c) throw new Error("Sign-up is not configured");
      setStaffToken(null); saveDraft();
      const email = f.semail.trim();
      const { data, error } = await c.auth.signUp({ email, password: f.spw });
      if (error) { if (/already|registered/i.test(error.message)) { setTaken(true); return; } throw error; }
      if (data.user && data.user.identities?.length === 0) { setTaken(true); return; }
      if (data.session) { router.push("/setup"); return; }
      sessionStorage.setItem(VERIFY_EMAIL_KEY, email);
      router.push("/signup/verify");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  async function google() {
    const c = supabase(); if (!c) return setErr("Sign-up is not configured");
    setStaffToken(null); saveDraft();
    await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/setup` } });
  }
  return (
    <OfflineGuard>
      <SignupBoard v={{ f, on, busy, submit, google, err, showTaken: taken,
        emailVal: f.semail ?? "", emailInvalid: taken ? "true" : "false", emailBorder: taken ? "#b42318" : "#d4cec2",
        emailHelp: taken ? "This email already has a KEPLIX account." : "We send your bills and daily hisab summary here.",
        emailHelpColor: taken ? "#b42318" : "#5f594f", emailHelpW: taken ? "600" : "400" }} />
    </OfflineGuard>
  );
}
