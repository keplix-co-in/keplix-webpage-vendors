"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ApiError, api } from "@/lib/api";
import { setStaffToken } from "@/lib/session";
import { StaffInviteBoard } from "./boards/StaffInvite";
import { ErrInviteExpiredBoard } from "./boards/ErrInviteExpired";
import { DigitBoxes, OfflineGuard, Phone, msgOf, useForm } from "./kit";

/** What each role will see, in plain words (first one is the Mechanic text from the StaffInvite board). */
const CAPS: Record<string, [string, string, string]> = {
  mechanic: ["Your own jobs and tasks", "Add photos, ask for a part", "No prices or customer phone numbers"],
  manager: ["All jobs, customers and appointments", "Bills, payments and daily closing", "Staff and roles are set by the owner"],
  receptionist: ["Customers, vehicles and appointments", "Create job cards and check cars in", "No money reports or salary details"],
  accountant: ["Bills, payments and udhaar", "GST reports and exports", "No job work screens"],
};
const OTHER: [string, string, string] = ["The screens your owner gave you", "Your own work and tasks", "Anything else is hidden from you"];

/** StaffInvite board (phone) + Err-InviteExpired board when the link is old or already used. */
export function JoinForm({ token }: { token: string }) {
  const router = useRouter();
  const info = useQuery({ queryKey: ["invite", token], queryFn: () => api.invite(token), retry: false });
  const { f, set, on } = useForm();
  const [pin, setPin] = useState(""); const [pin2, setPin2] = useState(""); const [lang, setLang] = useState<"en" | "hi">("en");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [note, setNote] = useState("");
  // step 1: prove it is really them (their own phone number + the code the owner told them); step 2: the PIN
  const [phone, setPhone] = useState(""); const [code, setCode] = useState(""); const [proof, setProof] = useState<{ phone: string; code: string } | null>(null);
  const d = info.data;
  const name = f.sname ?? d?.staffName ?? "";

  async function submit() {
    setErr("");
    if (name.trim().length < 2) return setErr("Enter your name.");
    if (!/^\d{6}$/.test(pin)) return setErr("PIN must be 6 digits.");
    if (pin !== pin2) return setErr("The two PINs do not match.");
    setBusy(true);
    try { const { token: t } = await api.acceptInvite(token, pin, proof!, { name: name.trim(), language: lang }); setStaffToken(t); router.push("/app/today"); }
    catch (x) { if (x instanceof ApiError && x.status === 410) void info.refetch(); else if (x instanceof ApiError && x.status === 403) { setProof(null); setCode(""); setErr(msgOf(x)); } else setErr(msgOf(x)); } finally { setBusy(false); }
  }
  async function check() {
    setErr("");
    const p = phone.replace(/\D/g, "").slice(-10);
    if (p.length !== 10) return setErr("Enter your 10-digit mobile number.");
    if (!/^\d{6}$/.test(code)) return setErr("The code is 6 digits. Ask the owner for it.");
    setBusy(true);
    try { await api.verifyInvite(token, { phone: p, code }); setProof({ phone: p, code }); }
    catch (x) { if (x instanceof ApiError && x.status === 410) void info.refetch(); else { setCode(""); setErr(msgOf(x)); } } finally { setBusy(false); }
  }
  async function message() {
    const text = "Namaste, my KEPLIX invite link has expired. Please send me a new one.";
    try { await navigator.clipboard.writeText(text); setNote("Copied. Paste it to your owner on WhatsApp."); } catch { setNote(text); }
  }

  if (info.isLoading) return <Phone><p role="status" style={{ padding: 24, fontSize: 15, color: "#5f594f" }}>Loading your invite…</p></Phone>;
  if (info.error || !d) {
    const net = info.error && !(info.error instanceof ApiError);
    if (net) return <Phone><p role="alert" style={{ padding: 24, fontSize: 15, color: "#b42318" }}>{msgOf(info.error)}</p></Phone>;
    return <OfflineGuard><Phone><ErrInviteExpiredBoard v={{ message, note }} /></Phone></OfflineGuard>;
  }
  // an invite made before join codes existed cannot be used: ask for a new one (same screen as an expired link)
  if (d.old) return <OfflineGuard><Phone><ErrInviteExpiredBoard v={{ message, note }} /></Phone></OfflineGuard>;
  if (!proof) {
    return (
      <OfflineGuard>
        <Phone>
          <main style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18, background: "#faf8f4", minHeight: "100dvh", fontFamily: "'Geist',system-ui,sans-serif", color: "#17140f" }}>
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Confirm it is you</h1>
            <p style={{ fontSize: 15, color: "#5f594f", margin: 0 }}>{d.ownerName ?? "The owner"} added you to {d.garageName} as {d.roleName}. Type your own mobile number and the 6-digit code {d.ownerName ?? "the owner"} told you. The code is not in the message.</p>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 600 }}>Your mobile number
              <input type="tel" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" style={{ minHeight: 48, borderRadius: 12, border: "1px solid #d4cec2", padding: "0 14px", fontSize: 17 }} />
            </label>
            <DigitBoxes kind="code" label="Join code" value={code} onChange={setCode} />
            {err && <p role="alert" style={{ color: "#b42318", fontSize: 14, margin: 0 }}>{err}</p>}
            <button type="button" disabled={busy} onClick={() => void check()} style={{ minHeight: 52, borderRadius: 14, border: 0, background: "#c2410c", color: "#fff", fontSize: 17, fontWeight: 650 }}>{busy ? "Checking…" : "Continue"}</button>
          </main>
        </Phone>
      </OfflineGuard>
    );
  }
  const caps = CAPS[d.roleKey ?? ""] ?? OTHER;
  return (
    <OfflineGuard>
      <Phone>
        <StaffInviteBoard v={{ f: { ...f, sname: name }, on, set, busy, submit, err, lang, setLang, caps, roleName: d.roleName,
          headline: `${d.ownerName ?? "The owner"} added you to ${d.garageName} as ${d.roleName}`,
          pinBoxes: <DigitBoxes kind="pin" secret label="Make a 6-digit PIN" value={pin} onChange={setPin} />,
          pin2Boxes: <DigitBoxes kind="pin" secret label="Type the PIN again" value={pin2} onChange={setPin2} /> }} />
      </Phone>
    </OfflineGuard>
  );
}
