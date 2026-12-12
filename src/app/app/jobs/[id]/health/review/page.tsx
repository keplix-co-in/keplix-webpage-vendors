"use client";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_TEXTAREA, HINT, NoAccess, Page, Plate, carName, btnClass } from "@/components/work";
import { Ico, ICON, LoadGate, StepHeader } from "@/components/steps";
import { steps, waLink, appOrigin, type J } from "@/lib/steps";

const SEG = [["ok", "Good", "#d8f3e1", "#135c32"], ["soon", "Soon", "#fdf0c8", "#7a4b05"], ["urgent", "Now", "#fde0dc", "#9b1c1c"]] as const;

/** Board "HealthBuilder": owner/manager review of one job's health check, with a live preview of what the customer gets. */
export default function HealthReview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const q = useQuery({ queryKey: ["health", id], queryFn: () => steps.health(id) });
  return <Page><LoadGate q={q}>{(d) => (d.can.manage ? <Review id={id} d={d} /> : <NoAccess need="Review and send health reports" />)}</LoadGate></Page>;
}

function Review({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient(); const hc = d.check; const s = d.summary;
  const [note, setNote] = useState<string>(hc?.customerNote ?? ""); const [msg, setMsg] = useState("");
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["health", id] }); };
  const patch = useMutation({ mutationFn: (items: J[]) => steps.healthItems(id, items), onSuccess: refresh });
  const draft = useMutation({ mutationFn: () => steps.healthNote(id, note || null), onSuccess: () => { setMsg("Draft saved."); refresh(); } });
  const send = useMutation({ mutationFn: async () => { await steps.healthNote(id, note || null); if (hc.status !== "done") await steps.finishHealth(id); return steps.shareHealth(id); }, onSuccess: () => { setMsg("Shared. The WhatsApp message is ready."); refresh(); } });
  if (!hc) return <><StepHeader job={d.job} title="Vehicle health check" active="health" /><p>No health check yet.</p></>;
  const items: J[] = hc.items.filter((i: J) => i.kind === "status");
  const sections = [...new Set(items.map((i) => i.section))];
  const att = items.filter((i) => i.result === "soon" || i.result === "urgent").sort((a, b) => (a.result === "urgent" ? 0 : 1) - (b.result === "urgent" ? 0 : 1));
  const link = `${appOrigin()}/h/${hc.shareToken}`;
  const photos: J[] = d.photos;
  return (
    <>
      <StepHeader job={d.job} title="Vehicle health check" active="health" sub="Walk around the car, mark each item, add photos. The customer gets a clear report on WhatsApp."
        actions={<><Btn kind="secondary" onClick={() => draft.mutate()} disabled={draft.isPending}>Save draft</Btn><a className={btnClass("primary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, `Health report for your ${carName(d.job.vehicle)}: ${link}`)} onClick={() => send.mutate()}><Ico d={ICON.send} />Send to customer</a></>} />
      <ErrorNote error={patch.error ?? draft.error ?? send.error} />
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white px-[18px] py-3.5">
        <Plate plate={d.job.vehicle?.plate} size="xl" />
        <div className="flex min-w-[240px] flex-1 flex-col gap-0.5"><span className="text-base font-[650]">{carName(d.job.vehicle)} · Job J-{d.job.number}</span><span className="text-sm text-ink-2">{d.job.customer?.name}{d.job.customer?.phone ? ` · ${d.job.customer.phone}` : ""} · Checked by {hc.doneByName ?? "the mechanic"}</span></div>
        <span className="text-[13px] text-muted">{s.checked} of {s.total} items checked</span>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          {sections.map((n) => (
            <section key={n} className="flex flex-col gap-1 rounded-2xl border border-line bg-white p-[18px]"><h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{n}</h2>
              {items.filter((i) => i.section === n).map((i) => (
                <div key={i.key} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] py-2.5 first:border-t-0">
                  <div className="flex min-w-[200px] flex-1 flex-col gap-0.5"><span className="text-[15px] font-semibold">{i.label}</span><span className="text-[13px] text-muted">{i.note}</span></div>
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2"><Ico d={ICON.camera} s={16} />{photos.filter((p) => p.slot === i.key).length ? `${photos.filter((p) => p.slot === i.key).length} photo` : "No photo"}</span>
                  <div role="group" aria-label={`${i.label} status`} className="inline-flex gap-1 rounded-xl bg-[#f2efe8] p-1">
                    {SEG.map(([k, label, bg, fg]) => <button key={k} type="button" aria-pressed={i.result === k} onClick={() => patch.mutate([{ key: i.key, result: k }])} className="min-h-10 rounded-lg px-3.5 text-[13px] font-[650]" style={i.result === k ? { background: bg, color: fg } : { background: "transparent", color: "#3b362f" }}>{label}</button>)}
                  </div>
                </div>
              ))}
            </section>
          ))}
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-[18px]">
            <label className="flex flex-col gap-2"><span className="text-[17px] font-[650]">Notes for the customer</span><textarea className={FIELD_TEXTAREA} rows={3} value={note} onChange={(e) => setNote(e.target.value)} /><span className={HINT}>Write in simple words. This line appears at the top of the report.</span></label>
          </section>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
          <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">What {d.job.customer?.name?.split(" ")[0]} will see</h2>
          <span className="text-[15px] font-semibold">Health report: {carName(d.job.vehicle)}</span>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[[s.ok, "Good", "#d8f3e1", "#135c32"], [s.soon, "Fix soon", "#fdf0c8", "#7a4b05"], [s.urgent, "Fix now", "#fde0dc", "#9b1c1c"]].map(([n, l, bg, fg]) => <div key={String(l)} className="rounded-xl p-2.5" style={{ background: String(bg), color: String(fg) }}><span className="block text-2xl font-bold">{n}</span><span className="text-xs font-semibold">{l}</span></div>)}
          </div>
          <span className="text-sm font-semibold">Needs attention</span>
          {att.map((a) => <div key={a.key} className="flex items-center justify-between gap-2 text-[15px]">{a.label}<span className="rounded-full px-2.5 py-0.5 text-xs font-[650]" style={a.result === "urgent" ? { background: "#fde0dc", color: "#9b1c1c" } : { background: "#fdf0c8", color: "#7a4b05" }}>{a.result === "urgent" ? "Fix now" : "Fix soon"}</span></div>)}
          {att.length === 0 && <span className="text-sm text-ink-2">Everything is good. Nothing to fix.</span>}
          {hc.sharedAt && <div className="rounded-xl bg-[#e8f7ee] p-3 text-sm font-semibold text-[#135c32]">Sent to {d.job.customer?.name?.split(" ")[0] ?? "the customer"} on WhatsApp at {new Date(hc.sharedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}. <a href={`/h/${hc.shareToken}`} target="_blank" rel="noreferrer" className="underline">Open customer view</a></div>}
          {msg && <span role="status" className="text-sm text-ink-2">{msg}</span>}
        </aside>
      </div>
      <p className={HINT}>Owner and Manager review and send the report. Tread depth below 3 mm is marked Fix now. Photos are taken in the mechanic phone view.</p>
    </>
  );
}
