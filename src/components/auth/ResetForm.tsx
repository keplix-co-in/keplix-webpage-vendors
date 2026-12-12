"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/session";
import { SetNewPasswordBoard } from "./boards/SetNewPassword";
import { RESET_EMAIL_KEY } from "./ForgotForm";
import { DigitBoxes, OfflineGuard, msgOf, useForm } from "./kit";

/** SetNewPassword board: code from the email + new password twice (verifyOtp type "recovery", then updateUser). */
export function ResetForm() {
  const router = useRouter();
  const { f, on } = useForm();
  const [email, setEmail] = useState(""); const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => {
    const e = sessionStorage.getItem(RESET_EMAIL_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!e) router.replace("/forgot-password"); else setEmail(e);
  }, [router]);

  async function submit() {
    if (!/^\d{6}$/.test(code)) return setErr("Type all 6 digits of the code.");
    if ((f.npw ?? "").length < 8) return setErr("Password needs at least 8 letters or numbers.");
    if (f.npw !== f.npw2) return setErr("The two passwords do not match.");
    setBusy(true); setErr("");
    try {
      const c = supabase(); if (!c) throw new Error("Password reset is not configured");
      const v = await c.auth.verifyOtp({ email, token: code, type: "recovery" });
      if (v.error) throw new Error(/expired|invalid/i.test(v.error.message) ? "That code is not right or has expired. Ask for a new one." : v.error.message);
      const u = await c.auth.updateUser({ password: f.npw });
      if (u.error) throw u.error;
      sessionStorage.removeItem(RESET_EMAIL_KEY);
      router.push("/app/today");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  return (
    <OfflineGuard>
      <SetNewPasswordBoard v={{ f, on, busy, submit, err, codeBoxes: <DigitBoxes kind="code" label="6-digit code" value={code} onChange={setCode} /> }} />
    </OfflineGuard>
  );
}
