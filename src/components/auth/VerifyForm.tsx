"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/session";
import { VerifyBoard } from "./boards/Verify";
import { VERIFY_EMAIL_KEY } from "./SignupForm";
import { DigitBoxes, OfflineGuard, mmss, msgOf, useCountdown } from "./kit";

/** Verify board: 6-digit code emailed by Supabase (verifyOtp, type "signup"). */
export function VerifyForm() {
  const router = useRouter();
  const [email, setEmail] = useState(""); const [code, setCode] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [left, setLeft] = useCountdown();
  useEffect(() => {
    const e = sessionStorage.getItem(VERIFY_EMAIL_KEY);
    if (!e) { router.replace("/signup"); return; }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEmail(e); setLeft(60);
  }, [router, setLeft]);

  async function submit() {
    if (!/^\d{6}$/.test(code)) return setErr("Type all 6 digits of the code.");
    setBusy(true); setErr("");
    try {
      const c = supabase(); if (!c) throw new Error("Sign-up is not configured");
      const { error } = await c.auth.verifyOtp({ email, token: code, type: "signup" });
      if (error) throw new Error(/expired|invalid/i.test(error.message) ? "That code is not right or has expired. Check it, or send a new one." : error.message);
      sessionStorage.removeItem(VERIFY_EMAIL_KEY);
      router.push("/setup");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  async function resend() {
    setBusy(true); setErr("");
    try {
      const { error } = await supabase()!.auth.resend({ type: "signup", email });
      if (error) throw error;
      setLeft(60);
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  return (
    <OfflineGuard>
      <VerifyBoard v={{ email, busy, submit, resend, err, resendLeft: left, resendClock: mmss(left),
        codeBoxes: <DigitBoxes kind="code" label="6-digit code" value={code} onChange={setCode} /> }} />
    </OfflineGuard>
  );
}
