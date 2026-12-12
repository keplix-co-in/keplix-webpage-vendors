"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { setStaffToken, supabase } from "@/lib/session";
import { LoginBoard } from "./boards/Login";
import { ErrWrongPasswordBoard } from "./boards/ErrWrongPassword";
import { ErrLockedBoard } from "./boards/ErrLocked";
import { OfflineGuard, Phone, msgOf, useForm } from "./kit";

const KEY = "kx-login-fails";
const MAX = 5; // wrong passwords before the 15-minute lock
const LOCK_MS = 15 * 60_000;
type Fails = { n: number; until: number };
const read = (): Fails => { try { return JSON.parse(localStorage.getItem(KEY) ?? "") as Fails; } catch { return { n: 0, until: 0 }; } };

/**
 * Login + Err-WrongPassword + Err-Locked boards. Supabase does the real password check and its own rate limit.
 * The 3-tries / 15-minute lock screens are a browser-side guide on top of that (kept in localStorage), not a security control.
 */
export function LoginForm() {
  const router = useRouter();
  const { f, set, on } = useForm();
  const [fails, setFails] = useState<Fails>({ n: 0, until: 0 });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  // read the saved fail count once on the client (localStorage does not exist while rendering on the server)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { const x = read(); setFails(x.until && x.until < Date.now() ? { n: 0, until: 0 } : x); }, []);

  const locked = fails.until > 0; // expired locks are cleared when read
  async function submit() {
    setErr("");
    const email = (f.email ?? "").trim(); const password = f.epw || f.pw || "";
    if (!email || !password) return setErr("Enter your email and password.");
    setBusy(true);
    try {
      const c = supabase(); if (!c) throw new Error("Sign-in is not configured");
      setStaffToken(null);
      const { error } = await c.auth.signInWithPassword({ email, password });
      if (error) {
        if (/invalid login/i.test(error.message)) {
          const n = fails.n + 1;
          const next = { n, until: n >= MAX ? Date.now() + LOCK_MS : 0 };
          localStorage.setItem(KEY, JSON.stringify(next)); setFails(next); set("pw", ""); set("epw", "");
          return;
        }
        throw error;
      }
      localStorage.removeItem(KEY);
      router.push("/app/today");
    } catch (x) { setErr(msgOf(x)); } finally { setBusy(false); }
  }
  async function google() {
    const c = supabase(); if (!c) return setErr("Sign-in is not configured");
    setStaffToken(null);
    await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/app/today` } });
  }

  if (locked) {
    const until = new Date(fails.until).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
    return <OfflineGuard><Phone><ErrLockedBoard v={{ until }} /></Phone></OfflineGuard>;
  }
  if (fails.n >= 3) {
    return <OfflineGuard><Phone><ErrWrongPasswordBoard v={{ f, on, busy, submit, err, triesLeft: MAX - fails.n }} /></Phone></OfflineGuard>;
  }
  const bad = fails.n > 0;
  return (
    <OfflineGuard>
      <LoginBoard v={{ f, on, busy, submit, google, err, pwInvalid: bad ? "true" : "false", pwBorder: bad ? "#b42318" : "#d4cec2", pwMsg: bad ? "That password is not right. Try again or reset it." : "" }} />
    </OfflineGuard>
  );
}
