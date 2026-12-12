"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { supabase } from "@/lib/session";
import { SetupWizardBoard } from "./boards/SetupWizard";
import { SetupAddressBoard } from "./boards/SetupAddress";
import { SetupUpiBoard } from "./boards/SetupUpi";
import { SetupHoursBoard } from "./boards/SetupHours";
import { SetupStaffBoard } from "./boards/SetupStaff";
import { SetupDoneBoard } from "./boards/SetupDone";
import { DRAFT_KEY, type Draft } from "./SignupForm";
import { OfflineGuard, msgOf, useForm } from "./kit";

const UPI_RE = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/;
const IFSC_RE = /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/;
const PHONE_RE = /^(\+?91)?[6-9]\d{9}$/;
const digits = (p: string) => p.replace(/[\s-]/g, "");

const VEHICLES = [["car", "Cars", "Four-wheelers"], ["bike", "Bikes", "Two-wheelers"], ["both", "Both", "Cars and bikes"]] as const;
const GST = [
  ["regular", "Regular", "You collect GST and file returns. Bills show CGST and SGST."],
  ["composition", "Composition", 'Flat tax scheme. Bills say "Bill of supply", no GST shown.'],
  ["unregistered", "Unregistered", "No GSTIN yet. Simple bills without tax."],
] as const;
const DAYS = [["mon", "Monday"], ["tue", "Tuesday"], ["wed", "Wednesday"], ["thu", "Thursday"], ["fri", "Friday"], ["sat", "Saturday"], ["sun", "Sunday"]] as const;
const DEFAULT_DAYS: Record<string, { open: boolean; from: string; to: string }> = Object.fromEntries(
  DAYS.map(([k]) => [k, { open: k !== "sun", from: "09:00", to: k === "sat" ? "17:00" : "19:00" }]));
const LANGS = [["en", "English", "inherit"], ["hi", "हिंदी", "'Mukta','Geist',sans-serif"], ["pa", "ਪੰਜਾਬੀ", "inherit"], ["mr", "मराठी", "'Mukta','Geist',sans-serif"]] as const;
const ROLES = new Set(["mechanic", "manager", "receptionist"]);
type Row = { name: string; phone: string; role: string };
type Invite = { name: string; url: string; text: string; phone: string };
const ampm = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };

/** Setup boards 9a to 9f: garage, address and GST, UPI and bank, hours and languages, staff, done. Each step saves to the server. */
export function SetupWizard() {
  const router = useRouter();
  const { f, set, on } = useForm();
  const [step, setStep] = useState(0); const [ready, setReady] = useState(false); const [created, setCreated] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [vehicle, setVehicle] = useState<"car" | "bike" | "both">("car");
  const [gst, setGst] = useState<"regular" | "composition" | "unregistered">("regular");
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [langs, setLangs] = useState<string[]>(["en", "hi"]);
  const [rows, setRows] = useState<Row[]>([{ name: "", phone: "", role: "mechanic" }, { name: "", phone: "", role: "mechanic" }]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [upiNote, setUpiNote] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = supabase();
    if (!c) { router.replace("/signup"); return; }
    void c.auth.getSession().then(async ({ data }) => {
      if (!data.session) { router.replace("/signup"); return; }
      try { await api.me(); router.replace("/app/today"); return; } catch (e) { if (!(e instanceof ApiError) || e.status !== 404) setErr(msgOf(e)); }
      let d: Draft = {}; try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as Draft; } catch { /* ignore */ }
      const u = data.session.user; const meta = u.user_metadata as { name?: string; full_name?: string } | undefined;
      // The boards have no "your name" field, so the owner name comes from the account (Google name, or the start of the email).
      setOwnerName(meta?.full_name ?? meta?.name ?? (u.email ?? "Owner").split("@")[0]!);
      set("gname", d.garageName ?? ""); set("gmob", d.phone ?? "");
      setReady(true);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once
  }, [router]);

  const fail = (m: string) => { setErr(m); return false; };
  async function save(fn: () => Promise<unknown>) {
    setBusy(true); setErr("");
    try { await fn(); return true; } catch (e) { setErr(msgOf(e)); return false; } finally { setBusy(false); }
  }

  async function next() {
    setErr("");
    if (step === 0) {
      const name = (f.gname ?? "").trim(); const city = (f.city ?? "").trim(); const phone = digits(f.gmob ?? "");
      if (name.length < 2) return fail("Enter your garage name.");
      if (city.length < 2) return fail("Enter your city.");
      if (!PHONE_RE.test(phone)) return fail("Enter a 10-digit mobile number.");
      const ok = await save(async () => {
        if (created) await api.updateGarage({ name, city, phone, vehicleType: vehicle });
        else { await api.createGarage({ garageName: name, ownerName: ownerName.length >= 2 ? ownerName : "Owner", phone, city, vehicleType: vehicle, gstType: "unregistered" }); setCreated(true); localStorage.removeItem(DRAFT_KEY); }
      });
      if (ok) setStep(1);
    } else if (step === 1) {
      const gstin = (f.gstin ?? "").trim().toUpperCase();
      if (gst === "regular" && gstin && !/^[0-9A-Z]{15}$/.test(gstin)) return fail("GSTIN must be 15 letters and numbers.");
      const ok = await save(() => api.updateGarage({ address: (f.addr ?? "").trim() || null, gstType: gst, gstin: gst === "regular" && gstin ? gstin : null, placeOfSupply: gst === "regular" && (f.pos ?? "").trim() ? f.pos.trim() : null }));
      if (ok) setStep(2);
    } else if (step === 2) {
      const upi = (f.upi ?? "").trim(); const acc = (f.acc ?? "").trim(); const ifsc = (f.ifsc ?? "").trim().toUpperCase();
      if (upi && !UPI_RE.test(upi)) return fail("That does not look like a UPI ID, for example name@bank.");
      if (acc && !/^\d{6,20}$/.test(acc)) return fail("Account number is 6 to 20 digits.");
      if (ifsc && !IFSC_RE.test(ifsc)) return fail("IFSC looks like HDFC0001234.");
      if (acc && !ifsc) return fail("Add the IFSC for this account, or clear the account number.");
      const ok = await save(() => api.updateGarage({ upiId: upi || null, upiName: upi ? (f.gname ?? "").trim() : null, bankAccountNo: acc || null, bankIfsc: ifsc || null }));
      if (ok) setStep(3);
    } else if (step === 3) {
      if (langs.length === 0) return fail("Pick at least one language.");
      const ok = await save(() => api.updateGarage({ openDays: days, languages: langs }));
      if (ok) setStep(4);
    }
  }
  const back = () => { setErr(""); setStep((s) => Math.max(0, s - 1)); };

  async function finish() {
    const filled = rows.filter((r) => r.name.trim() || r.phone.trim());
    for (const r of filled) {
      if (r.name.trim().length < 2) return fail("Enter each person's name.");
      if (!PHONE_RE.test(digits(r.phone))) return fail(`Enter a 10-digit WhatsApp number for ${r.name.trim() || "each person"}.`);
    }
    if (filled.length === 0) { setStep(5); return; }
    const ok = await save(async () => {
      const { roles } = await api.roles();
      const out: Invite[] = [];
      for (const r of filled) {
        const role = roles.find((x) => x.key === (ROLES.has(r.role) ? r.role : "mechanic"));
        if (!role) throw new Error(`The ${r.role} role is not available`);
        const s = await api.addStaff({ name: r.name.trim(), phone: digits(r.phone), roleId: role.id });
        const inv = await api.inviteStaff(s.id);
        out.push({ name: r.name.trim(), url: inv.url, text: inv.whatsappText, phone: digits(r.phone) });
      }
      setInvites(out);
    });
    if (ok) setStep(5);
  }
  const verify = () => {
    const upi = (f.upi ?? "").trim();
    setUpiNote(UPI_RE.test(upi) ? "Looks right. Pay yourself ₹1 from your own phone to test it." : "");
    if (!UPI_RE.test(upi)) setErr("That does not look like a UPI ID, for example name@bank.");
  };

  if (!ready) return <p role="status" style={{ padding: 24, fontSize: 14, color: err ? "#b42318" : "#5f594f" }}>{err || "Loading…"}</p>;
  const base = { f, on, busy, err, next, back };
  const garage = (f.gname ?? "").trim() || "Your garage";
  return (
    <OfflineGuard>
      {step === 0 && <SetupWizardBoard v={{ ...base, types: VEHICLES.map(([k, label, note]) => ({ label, note, on: vehicle === k ? "true" : "false", bg: vehicle === k ? "#fff0e6" : "#ffffff", border: vehicle === k ? "2px solid #c2410c" : "1px solid #d4cec2", pick: () => setVehicle(k) })) }} />}
      {step === 1 && <SetupAddressBoard v={{ ...base, showGstin: gst === "regular", gstOptions: GST.map(([k, title, note]) => ({ title, note, on: gst === k ? "true" : "false", bg: gst === k ? "#fff0e6" : "#ffffff", border: gst === k ? "2px solid #c2410c" : "1px solid #d4cec2", pick: () => setGst(k) })) }} />}
      {step === 2 && <SetupUpiBoard v={{ ...base, verify, upiNote }} />}
      {step === 3 && <SetupHoursBoard v={{ ...base,
        days: DAYS.map(([key, label]) => ({ key, label, open: days[key]!.open, hours: `${ampm(days[key]!.from)} to ${ampm(days[key]!.to)}` })),
        toggleDay: (k: string) => setDays((d) => ({ ...d, [k]: { ...d[k]!, open: !d[k]!.open } })),
        langs: LANGS.map(([key, label, font]) => ({ key, label, font, on: langs.includes(key) ? "true" : "false" })),
        toggleLang: (k: string) => setLangs((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k])) }} />}
      {step === 4 && <SetupStaffBoard v={{ f, busy, err, back, rows,
        setRow: (i: number, k: keyof Row, val: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: val } : x))),
        addRow: () => setRows((r) => [...r, { name: "", phone: "", role: "mechanic" }]),
        skip: () => setStep(5), finish: () => void finish() }} />}
      {step === 5 && (
        <>
          <SetupDoneBoard v={{ garage }} />
          {invites.length > 0 && (
            <section aria-label="Staff invite links" style={{ maxWidth: 520, margin: "0 auto", padding: "0 24px 40px", fontFamily: "'Geist',system-ui,sans-serif", color: "#17140f" }}>
              <h2 style={{ fontSize: 18, margin: "0 0 8px" }}>Send these invite links on WhatsApp</h2>
              {invites.map((i) => (
                <p key={i.url} style={{ margin: "0 0 10px", fontSize: 15 }}>
                  {i.name}: <a href={`https://wa.me/${i.phone.length === 10 ? `91${i.phone}` : i.phone.replace(/^\+/, "")}?text=${encodeURIComponent(i.text)}`} target="_blank" rel="noreferrer" style={{ fontWeight: 600, color: "#17140f" }}>Open WhatsApp</a>
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </OfflineGuard>
  );
}
