"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { StaffLoginBoard } from "./boards/StaffLogin";
import { OfflineGuard, Phone, useForm } from "./kit";

/** StaffLogin board: mobile number + 6-digit PIN keypad. The server counts wrong PINs and locks for 15 minutes. */
export function StaffLoginForm() {
  const router = useRouter();
  const { f, on } = useForm();
  const [pin, setPin] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const bad = msg !== "";

  async function submit(p: string) {
    if (!(f.sph ?? "").trim()) { setMsg("Enter your mobile number first."); setPin(""); return; }
    setBusy(true); setMsg("");
    try { const { token } = await api.staffLogin({ phone: f.sph, pin: p }); setStaffToken(token); router.push("/app/today"); }
    catch (e) { setMsg(e instanceof Error ? e.message : "Wrong PIN."); setPin(""); }
    finally { setBusy(false); }
  }
  function press(d: string) {
    if (busy || pin.length >= 6) return;
    const next = pin + d; setPin(next); setMsg("");
    if (next.length === 6) void submit(next);
  }
  const c = bad ? "#b42318" : "#17140f";
  const dots = [0, 1, 2, 3, 4, 5].map((i) => ({ bg: bad || i < pin.length ? c : "transparent", bd: c }));
  return (
    <OfflineGuard>
      <Phone><StaffLoginBoard v={{ f, on, dots, msg, busy, press, del: () => setPin((p) => p.slice(0, -1)), hi: "PIN (your password): 6 digits", pinLabel: `${pin.length} of 6 digits entered` }} /></Phone>
    </OfflineGuard>
  );
}
