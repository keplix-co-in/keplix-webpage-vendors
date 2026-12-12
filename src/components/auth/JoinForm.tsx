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
  mechanic: ["Your own jobs and tasks", "Add photos, voice notes, ask for a part", "No prices or customer phone numbers"],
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
  const d = info.data;
  const name = f.sname ?? d?.staffName ?? "";

  async function submit() {
    setErr("");
    if (name.trim().length < 2) return setErr("Enter your name.");
    if (!/^\d{6}$/.test(pin)) return setErr("PIN must be 6 digits.");
    if (pin !== pin2) return setErr("The two PINs do not match.");
    setBusy(true);
    try { const { token: t } = await api.acceptInvite(token, pin, { name: name.trim(), language: lang }); setStaffToken(t); router.push("/app/today"); }
    catch (x) { if (x instanceof ApiError && x.status === 410) void info.refetch(); else setErr(msgOf(x)); } finally { setBusy(false); }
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
