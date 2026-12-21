"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, api, request } from "@/lib/api";
import { supabase } from "@/lib/session";
import { teamApi } from "@/lib/team";
import { team2 } from "@/lib/team2";
import { setLang, tk, useT } from "@/lib/i18n";
import { DRAFT_KEY, type Draft } from "./SignupForm";
import { OfflineGuard, msgOf } from "./kit";
import { Btn, Shell, primaryLink } from "./setup/kit";
import { GarageStep } from "./setup/GarageStep";
import { BillingStep } from "./setup/BillingStep";
import { TimingsStep } from "./setup/TimingsStep";
import { ServicesStep } from "./setup/ServicesStep";
import { TeamStep } from "./setup/TeamStep";
import type { Invite, Saved, Values } from "./setup/types";

const STEPS = [tk("Garage and owner"), tk("GST and billing"), tk("Timings and language"), tk("Services and team")] as const;
type View = "home" | 1 | 2 | 3 | "services" | "team" | "done";

/**
 * New-garage setup: a list of 4 steps, one screen per step, then a finish screen. Each step saves to the server.
 * The number of finished steps is kept on the server (settings "onboarding"), so a reload comes back here.
 * Garages made before this have no such record and are never sent here.
 */
export function SetupWizard() {
  const router = useRouter();
  const tr = useT();
  const [ready, setReady] = useState(false);
  const [g, setG] = useState<Saved>({});
  const [ownerName, setOwnerName] = useState("");
  const [ownerDob, setDob] = useState("");
  const [done, setDone] = useState(0);
  const [view, setView] = useState<View>("home");
  const [invites, setInvites] = useState<Invite[]>([]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = supabase();
    if (!c) { router.replace("/signup"); return; }
    void c.auth.getSession().then(async ({ data }) => {
      if (!data.session) { router.replace("/signup"); return; }
      // "no account yet" is only the 404 from /me; any other failure is shown, never taken as a new garage
      let me: Awaited<ReturnType<typeof api.me>> | null = null;
      try { me = await api.me(); } catch (e) { if (!(e instanceof ApiError) || e.status !== 404) { setErr(msgOf(e)); return; } }
      if (me) {
        if (me.role.key !== "owner" || !me.garage.setupPending) { router.replace("/app/today"); return; }
        try {
          const [garage, progress] = await Promise.all([teamApi.garage(), team2.section<{ step: number; ownerDob?: string }>("onboarding")]);
          const finished = Math.min(3, Math.max(1, progress.values.step));
          if (garage.languages?.[0] === "hi") setLang("hi");
          setG({ ...(garage as Saved), billed: finished >= 2 }); setOwnerName(me.user.name); setDob(progress.values.ownerDob ?? ""); setDone(finished);
        } catch (e) { setErr(msgOf(e)); return; }
      } else {
        let d: Draft = {}; try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") as Draft; } catch { /* ignore */ }
        const meta = data.session.user.user_metadata as { name?: string; full_name?: string } | undefined;
        setOwnerName(meta?.full_name ?? meta?.name ?? "");
        setG({ name: d.garageName ?? "", phone: d.phone ?? "" });
      }
      setReady(true);
    });
  }, [router]);

  const go = (v: View) => { setErr(""); setView(v); document.documentElement.scrollTop = 0; };

  async function save(step: 1 | 2 | 3, v: Values) {
    setBusy(true); setErr("");
    try {
      const { ownerName: owner, ownerDob: dob, ...body } = v;
      if (step === 1 && !g.id) {
        try {
          const made = await api.createGarage({ garageName: body.name!, ownerName: owner!, phone: body.phone!, city: body.city!, address: body.address ?? undefined, vehicleType: body.vehicleType, gstType: "unregistered" });
          setG((x) => ({ ...x, id: made.id }));
        } catch (e) { if (!(e instanceof ApiError) || e.code !== "GARAGE_EXISTS") throw e; }
        localStorage.removeItem(DRAFT_KEY);
      }
      await api.updateGarage(body as Parameters<typeof api.updateGarage>[0]);
      if (step === 1) {
        // the account may already carry another name (Google sign-in, or an earlier try)
        await request("/me", { method: "PATCH", body: JSON.stringify({ name: owner }) });
        setOwnerName(owner!);
        setDob(dob!);
      }
      setG((x) => ({ ...x, ...body, ...(step === 2 ? { billed: true } : {}) }));
      const next = Math.max(done, step);
      setDone(next);
      // the step is already saved; losing only the progress mark must not block the owner
      try { await team2.saveSection("onboarding", { done: false, step: next, ...(dob ? { ownerDob: dob } : {}) }); }
      // a lost progress mark must not block the owner, but a date of birth must not be dropped silently (404: older server)
      catch (e) { if (dob && !(e instanceof ApiError && e.status === 404)) throw e; }
      go("home");
    } catch (e) { setErr(msgOf(e)); } finally { setBusy(false); }
  }

  async function finish() {
    setErr("");
    try { await team2.saveSection("onboarding", { done: true, step: 4 }); }
    catch (e) {
      // 404: a server without the onboarding record has nothing to mark
      if (!(e instanceof ApiError) || e.status !== 404) { setView("home"); setErr(msgOf(e)); return; }
    }
    setDone(4); go("done");
  }

  if (!ready) return <p role="status" style={{ padding: 24, fontSize: 14, color: err ? "#b42318" : "#5f594f" }}>{err || tr("Loading…")}</p>;

  const step = { g, ownerName, ownerDob, busy, err, setErr, back: () => go("home") };
  const wa = (i: Invite) => `https://wa.me/91${i.phone}?text=${encodeURIComponent(i.text)}`;
  return (
    <OfflineGuard>
      {view === 1 && <GarageStep {...step} save={(v) => void save(1, v)} />}
      {view === 2 && <BillingStep {...step} save={(v) => void save(2, v)} />}
      {view === 3 && <TimingsStep {...step} save={(v) => void save(3, v)} />}
      {view === "services" && <ServicesStep back={() => go("home")} done={() => go("team")} />}
      {view === "team" && <TeamStep back={() => go("services")} done={() => void finish()} onInvite={(i) => setInvites((x) => [...x, i])} />}
      {view === "home" && (
        <Shell title={tr("Set up your garage")} note={tr("{n} of 4 steps done", { n: done })} headline={tr("Set up your garage.")}>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {STEPS.map((title, i) => {
              const finished = i < done; const current = i === done;
              const open = () => go(i === 3 ? "services" : ((i + 1) as 1 | 2 | 3));
              return (
                <li key={title} aria-current={current ? "step" : undefined} className={`flex min-h-[68px] items-center gap-3 rounded-2xl bg-white px-4 py-2.5 ${current ? "border-2 border-[#c2410c]" : "border border-[#e6e1d7]"}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold ${finished ? "bg-[#d8f3e1] text-[#135c32]" : current ? "bg-[#c2410c] text-white" : "bg-[#efece5] text-[#5f594f]"}`}>{finished ? <span role="img" aria-label={tr("Done")}>✓</span> : i + 1}</span>
                  <span className={`min-w-0 flex-1 text-[15px] font-[650] ${finished || current ? "" : "text-[#5f594f]"}`}>{tr(title)}</span>
                  {finished && <Btn plain aria-label={tr("Edit {a}", { a: tr(title) })} onClick={open}>{tr("Edit")}</Btn>}
                  {current && <Btn aria-label={tr("Proceed with {a}", { a: tr(title) })} onClick={open}>{tr("Proceed")}</Btn>}
                </li>
              );
            })}
          </ol>
          {err && <p role="alert" className="m-0 text-sm font-semibold text-[#b42318]">{err}</p>}
        </Shell>
      )}
      {view === "done" && (
        <Shell title={tr("Your garage is ready")} note={tr("{a} is set up. Pick what to do first.", { a: g.name ?? "" })} headline={tr("Ready for the first car.")}>
          {/* full page loads on purpose: the app must read the finished setup afresh */}
          <a href="/app/today" className={primaryLink}>{tr("Open Today")}</a>
          {([["/app/jobs/new", tk("Create your first job card")], ["/app/catalogue", tk("Add your price list")], ["/app/more", tk("More settings")]] as const).map(([href, label]) => (
            <a key={href} href={href} className="flex min-h-12 items-center rounded-xl border border-[#d4cec2] bg-white px-4 text-[15px] font-[650] text-[#17140f] no-underline">{tr(label)}</a>
          ))}
          {invites.length > 0 && (
            <section aria-label={tr("Staff invite links")} className="flex flex-col gap-2">
              <h2 className="m-0 text-lg font-bold">{tr("Send these invite links on WhatsApp")}</h2>
              {invites.map((i) => (
                <p key={i.url} className="m-0 flex min-h-11 flex-wrap items-center gap-x-3 text-[15px]">
                  <b>{i.name}</b>
                  <a href={wa(i)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">{tr("Open WhatsApp")}</a>
                  {i.code && <span>{tr("Code to tell them: {a}", { a: i.code })}</span>}
                </p>
              ))}
            </section>
          )}
        </Shell>
      )}
    </OfflineGuard>
  );
}
