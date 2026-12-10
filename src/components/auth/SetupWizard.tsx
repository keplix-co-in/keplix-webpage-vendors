"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { supabase } from "@/lib/session";
import { BrandLink, FormError, btnOutline, btnPrimary, msgOf } from "./parts";
import { DRAFT_KEY, type Draft } from "./SignupForm";
import { STEP_LABELS, StepDone, StepGarage, StepGst, StepTeam, StepUpi, type Form, type Invite, type StaffRow } from "./SetupSteps";

const UPI_RE = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/;
const digits = (p: string) => { const d = p.replace(/\D/g, ""); return d.length === 10 ? `91${d}` : d; };

/** SetupWizard.dc.html: 4 steps + done. Garage is created on step 1, then GST and UPI are saved with updateGarage. */
export function SetupWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0); const [ready, setReady] = useState(false); const [created, setCreated] = useState(false);
  const [f, setF] = useState<Form>({ ownerName: "", garageName: "", city: "", address: "", phone: "", gstType: "unregistered", gstin: "", upiId: "" });
  const [rows, setRows] = useState<StaffRow[]>([{ name: "", phone: "" }, { name: "", phone: "" }]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const set = (k: keyof Form, v: string) => setF((cur) => ({ ...cur, [k]: v }));

  useEffect(() => {
    const c = supabase();
    if (!c) { router.replace("/signup"); return; }
    void c.auth.getSession().then(async ({ data }) => {
      if (!data.session) { router.replace("/signup"); return; }
      try { await api.me(); router.replace("/app/today"); return; } catch (e) { if (!(e instanceof ApiError) || e.status !== 404) { setErr(msgOf(e)); } }
      let d: Draft = {}; try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as Draft; } catch { /* ignore */ }
      const meta = data.session.user.user_metadata as { name?: string; full_name?: string } | undefined;
      setF((cur) => ({ ...cur, garageName: d.garageName ?? "", phone: d.phone ?? "", ownerName: meta?.full_name ?? meta?.name ?? "" }));
      setReady(true);
    });
  }, [router]);

  async function sendInvites() {
    setBusy(true); setErr("");
    try {
      const { roles } = await api.roles();
      const role = roles.find((r) => r.key === "mechanic") ?? roles.find((r) => r.key !== "owner");
      if (!role) throw new Error("No staff role is available");
      const out: Invite[] = [];
      for (const r of rows.filter((x) => x.name.trim() && x.phone.trim())) {
        const s = await api.addStaff({ name: r.name.trim(), phone: r.phone.trim(), roleId: role.id });
        const inv = await api.inviteStaff(s.id);
        out.push({ name: r.name.trim(), url: inv.url, text: inv.whatsappText, phone: digits(r.phone) });
      }
      setInvites((cur) => [...cur, ...out]); setRows([{ name: "", phone: "" }, { name: "", phone: "" }]);
    } catch (e) { setErr(msgOf(e)); } finally { setBusy(false); }
  }

  async function next() {
    setErr("");
    if (step === 0 && (f.ownerName.trim().length < 2 || f.garageName.trim().length < 2 || f.city.trim().length < 2 || !f.phone.trim())) return setErr("Fill in your name, garage name, city and phone.");
    if (step === 1 && f.gstType === "regular" && f.gstin && !/^[0-9A-Z]{15}$/.test(f.gstin)) return setErr("GSTIN must be 15 letters and numbers.");
    if (step === 2 && f.upiId && !UPI_RE.test(f.upiId)) return setErr("That does not look like a UPI ID, for example name@bank.");
    if (step === 3 && rows.some((r) => r.name.trim() || r.phone.trim())) return setErr("Tap Create invite links first, or clear the names to skip.");
    setBusy(true);
    try {
      if (step === 0) {
        if (created) await api.updateGarage({ name: f.garageName, city: f.city, phone: f.phone, address: f.address.trim() || undefined });
        else { await api.createGarage({ garageName: f.garageName, ownerName: f.ownerName, phone: f.phone, city: f.city, address: f.address.trim() || undefined, gstType: f.gstType }); setCreated(true); localStorage.removeItem(DRAFT_KEY); }
      }
      if (step === 1) await api.updateGarage({ gstType: f.gstType, gstin: f.gstType === "regular" && f.gstin ? f.gstin : null });
      if (step === 2 && f.upiId) await api.updateGarage({ upiId: f.upiId, upiName: f.garageName });
      setStep(step + 1);
    } catch (e) { setErr(msgOf(e)); } finally { setBusy(false); }
  }

  if (!ready) return <p className="p-6 text-sm text-muted" aria-live="polite">{err || "Loading…"}</p>;
  const pct = [0, 25, 50, 75, 100][step];
  return (
    <div className="flex min-h-screen flex-col items-center gap-6 bg-paper px-6 pb-14 pt-8 text-ink">
      <div className="flex w-full max-w-[600px] flex-col gap-5">
        <div><BrandLink /></div>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-[13px] font-semibold text-ink-2"><span>{STEP_LABELS[step]}</span><span>{pct}% done</span></div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Setup progress" className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="flex flex-col gap-7 rounded-[20px] border border-line bg-white p-5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)] sm:p-7">
          {step === 0 && <StepGarage f={f} set={set} />}
          {step === 1 && <StepGst f={f} set={set} />}
          {step === 2 && <StepUpi f={f} set={set} />}
          {step === 3 && <StepTeam rows={rows} setRows={setRows} busy={busy} onSend={() => void sendInvites()} invites={invites} />}
          {step === 4 && <StepDone name={f.garageName} />}
          <FormError message={err} />
          {step < 4 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => setStep(step - 1)} disabled={step === 0 || busy} className={`${btnOutline} disabled:opacity-45`}>Back</button>
              <div className="flex items-center gap-2.5">
                {step === 3 && <button type="button" onClick={() => setStep(4)} className="min-h-12 px-3.5 text-base font-semibold text-ink-2 underline">Skip</button>}
                <button type="button" onClick={() => void next()} disabled={busy} className={`${btnPrimary} px-[22px]`}>{step === 3 ? "Finish setup" : "Next"}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
