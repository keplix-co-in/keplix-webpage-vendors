"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/session";
import { ForgotPasswordBoard } from "./boards/ForgotPassword";
import { OfflineGuard, msgOf, useForm } from "./kit";

export const RESET_EMAIL_KEY = "kx-reset-email";

/** ForgotPassword board: sends a 6-digit code by email (Supabase resetPasswordForEmail), then goes to /reset-password. */
export function ForgotForm() {
  const router = useRouter();
  const { f, on } = useForm();
  const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");

  async function send() {
    const email = (f.femail ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Enter the email you signed up with.");
    setBusy(true); setErr("");
    try {
      const c = supabase(); if (!c) throw new Error("Password reset is not configured");
      const { error } = await c.auth.resetPasswordForEmail(email);
      if (error) throw error;
      sessionStorage.setItem(RESET_EMAIL_KEY, email);
      setSent(true);
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  const toCode = () => router.push("/reset-password");
  return (
    <OfflineGuard>
      <ForgotPasswordBoard v={{ f, on, busy, send, toCode, err, showForm: !sent, showSent: sent }} />
    </OfflineGuard>
  );
}
