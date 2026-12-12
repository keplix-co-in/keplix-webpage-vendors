"use client";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { StockPicker } from "@/components/StockPicker";
import { Btn, Chip, FIELD_INPUT, FIELD_LABEL, FIELD_TEXTAREA, HINT, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, btnClass, carName } from "@/components/work";
import { Ico, ICON, LoadGate, PhotoPick, StepHeader } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { appOrigin, inr, steps, toPaise, waLink, type J } from "@/lib/steps";

export default function ExtraWorkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const can = useCan();
  const q = useQuery({ queryKey: ["extra", id], queryFn: () => steps.extra(id) });
  if (!can(["jobs.view_all", "jobs.view_own"])) return <Page><NoAccess need="See job extra work" /></Page>;
  return <Page><LoadGate q={q}>{(d) => <Body id={id} d={d} />}</LoadGate></Page>;
}

function Body({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient(); const can = useCan();
  const x = d.extra; const lines: J[] = d.lines; const money = can(["jobs.prices", "bills.view"]); const manage = d.can.manage;
  const [now] = useState(() => Date.now());
  const [title, setTitle] = useState(""); const [found, setFound] = useState("");
  const [reason, setReason] = useState<string>(x?.reason ?? "");
  const [custom, setCustom] = useState({ kind: "part", name: "", qty: "1", price: "" });
  const refresh = () => { for (const k of ["extra", "job", "job-steps", "job-extra"]) void qc.invalidateQueries({ queryKey: [k, id] }); };
  const create = useMutation({ mutationFn: () => steps.createExtra(id, { title, ...(found ? { foundNote: found } : {}) }), onSuccess: () => { setTitle(""); setFound(""); refresh(); } });
  const saveReason = useMutation({ mutationFn: () => steps.patchExtra(id, x.id, { reason }), onSuccess: refresh });
  const add = useMutation({ mutationFn: (b: J) => steps.addExtraLine(id, x.id, b), onSuccess: () => { setCustom({ ...custom, name: "", price: "" }); refresh(); } });
  const del = useMutation({ mutationFn: (l: string) => steps.delExtraLine(id, x.id, l), onSuccess: refresh });
  const setPrice = useMutation({ mutationFn: (v: { l: string; p: number }) => steps.patchExtraLine(id, x.id, v.l, { unitPaise: v.p }), onSuccess: refresh });
  const photo = useMutation({ mutationFn: (dataUrl: string) => steps.addPhoto(id, { area: "extra", slot: x.id, label: "Extra work", dataUrl }), onSuccess: refresh });
  const send = useMutation({ mutationFn: () => steps.sendExtra(id, x.id), onSuccess: refresh });
  const remind = useMutation({ mutationFn: () => steps.remindExtra(id, x.id), onSuccess: refresh });
  const answer = useMutation({ mutationFn: (b: J) => steps.answerExtra(id, x.id, b), onSuccess: refresh });
  const err = create.error ?? saveReason.error ?? add.error ?? del.error ?? setPrice.error ?? photo.error ?? send.error ?? remind.error ?? answer.error;

  if (!x) {
    return (
      <>
        <StepHeader job={d.job} title="Extra work found" active="extra" sub="The customer must say yes to anything new before it is done." />
        <ErrorNote error={err} />
        {d.can.edit && (
          <Section id="x-new" title="Report new work">
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>What did you find?</span><input className={FIELD_INPUT} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Clutch release bearing worn" /></label>
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Details</span><textarea className={FIELD_TEXTAREA} rows={3} value={found} onChange={(e) => setFound(e.target.value)} /></label>
            <Btn className="max-w-xs" disabled={!title.trim() || create.isPending} onClick={() => create.mutate()}>Add extra work</Btn>
          </Section>
        )}
      </>
    );
  }
  const waiting = x.status === "waiting"; const answered = ["approved", "rejected", "partly"].includes(x.status);
  const ok = x.status === "approved";
  const link = `${appOrigin()}/x/${x.shareToken ?? ""}`;
  const extraTotal = lines.filter((l) => !l.rejected).reduce((n, l) => n + Math.round(l.qty * (l.unitPaise ?? 0)), 0);
  const topTone = ok ? "work" : answered ? "bad" : waiting ? "estimate" : "received";
  const topText = ok ? "Approved" : x.status === "partly" ? "Partly approved" : x.status === "rejected" ? "Rejected" : waiting ? "Waiting" : "Draft";
  const ban = ok ? { bg: "#e8f7ee", bd: "#a6dbb9", fg: "#135c32", t: "Approved. Work can go on.", s: `${x.answeredBy ?? "The customer"} answered at ${new Date(x.answeredAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}.` }
    : waiting ? { bg: "#fdf0c8", bd: "#f0d99a", fg: "#7a4b05", t: "This work is paused until the customer approves.", s: "Other bay work is not blocked." } : null;
  const tl: J[] = x.timeline ?? [];
  const dot: Record<string, string> = { found: "#17140f", info: "#17140f", sent: "#1d3f99", ok: "#15803d", wait: "#b45309" };
  const cols = money ? "grid-cols-[80px_minmax(0,2fr)_50px_100px_130px]" : "grid-cols-[80px_minmax(0,2fr)_50px_130px]";
  return (
    <>
      <StepHeader job={d.job} title="Extra work found" active="extra" chip={<Chip tone={topTone}>{topText}</Chip>}
        sub={`${carName(d.job.vehicle)} · ${d.job.customer?.name} · Job J-${d.job.number}${d.job.assignedTo ? ` · mechanic ${d.job.assignedTo.name}` : ""}. The customer must say yes to anything new before it is done.`}
        actions={<>
          {d.can.call && d.job.customer?.phone && !/x/i.test(d.job.customer.phone) && <a className={btnClass("secondary")} href={`tel:${d.job.customer.phone}`}><Ico d={ICON.clock} />Call customer</a>}
          {manage && !answered && <a className={btnClass("primary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, `Extra work found on your ${carName(d.job.vehicle)}: ${x.title}. Please approve: ${link}`)} onClick={() => (waiting ? remind.mutate() : send.mutate())}><Ico d={ICON.send} />{waiting ? "Send approval again" : "Send approval on WhatsApp"}</a>}
          {manage && ok && <a className={btnClass("primary")} href={`/app/jobs/${d.job.id}`}><Ico d={ICON.check} />Resume work</a>}
          {!manage && x.status === "draft" && <Btn onClick={() => send.mutate()} disabled={send.isPending}>Ask {d.askName ?? "the counter"} to send for approval</Btn>}
        </>} />
      {ban && <div role="status" className="flex flex-col gap-0.5 rounded-2xl border px-5 py-3.5" style={{ background: ban.bg, borderColor: ban.bd, color: ban.fg }}><b className="text-base">{ban.t}</b><span className="text-sm">{ban.s}</span></div>}
      <ErrorNote error={err} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Section id="x-found" title="What the mechanic found">
            <div className="flex flex-col"><span className="text-xl font-semibold">{x.title}</span><span className="text-sm text-ink-2">{x.foundBy ? `Found by ${x.foundBy}. ` : ""}{x.foundNote}</span></div>
            <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(min(160px,100%),1fr))]">
              {d.photos.map((p: J) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.id} src={p.dataUrl} alt={p.label ?? "Photo"} className="aspect-[4/3] w-full rounded-xl border border-[#d4cec2] bg-[#e9e5dc] object-cover" />
              ))}
              {d.can.edit && !answered && <PhotoPick label="Add photo" onData={(u) => photo.mutate(u)} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-[#b8b1a3] bg-[#faf8f4] text-[13px] font-semibold text-[#3b362f]"><Ico d={ICON.camera} s={22} />Add photo</PhotoPick>}
            </div>
            {x.voiceSecs ? <div className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-2 text-sm font-semibold"><span className="grid size-11 place-items-center rounded-full bg-[#17140f] text-[#faf8f4]"><Ico d={ICON.mic} /></span>Voice note · {Math.floor(x.voiceSecs / 60)}:{String(x.voiceSecs % 60).padStart(2, "0")}</div> : null}
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Reason shown to the customer</span><textarea className={FIELD_TEXTAREA} rows={3} value={reason} disabled={answered || !d.can.edit} onChange={(e) => setReason(e.target.value)} onBlur={() => reason !== (x.reason ?? "") && saveReason.mutate()} /><span className={HINT}>Short and honest. The customer reads this on WhatsApp.</span></label>
          </Section>
          <Section id="x-lines" title="New lines" aside={<span className="font-normal text-ink-2">{d.originalPaise !== undefined ? `Original estimate ${inr(d.originalPaise)} + ` : ""}{lines.length} new lines{money ? ` ${inr(extraTotal)} before GST` : ""}</span>}>
            <TableShell label="Extra work lines" minW={560}>
              <div role="row" className={`${TABLE_HEAD} ${cols}`}><span role="columnheader">Type</span><span role="columnheader">Item</span><span role="columnheader">Qty</span>{money && <span role="columnheader" className="text-right">Amount</span>}<span role="columnheader">Customer says</span></div>
              {lines.map((l) => (
                <div role="row" key={l.id} className={`${TABLE_ROW} ${cols} text-[15px]`}>
                  <span role="cell">{l.kind === "part" ? "Part" : "Labour"}</span><span role="cell" className="font-semibold">{l.name}</span><span role="cell">{l.qty}</span>
                  {money && <span role="cell" className="text-right tabular-nums">{!answered && manage ? <input aria-label={`Price for ${l.name}`} className="h-9 w-24 rounded-lg border border-line-strong px-2 text-right" defaultValue={l.unitPaise ? l.unitPaise / 100 : ""} placeholder="₹" onBlur={(e) => { const p = toPaise(e.target.value); if (p !== null && p !== l.unitPaise) setPrice.mutate({ l: l.id, p }); }} /> : inr(Math.round(l.qty * l.unitPaise))}</span>}
                  <span role="cell" className="flex items-center gap-1.5"><Chip tone={l.state === "approved" ? "work" : l.state === "rejected" ? "bad" : "estimate"}>{l.state === "approved" ? "Approved" : l.state === "rejected" ? "Rejected" : "Waiting"}</Chip>
                    {!answered && d.can.edit && <button type="button" aria-label={`Remove ${l.name}`} className="min-h-8 min-w-8 text-bad" onClick={() => del.mutate(l.id)}>×</button>}</span>
                </div>
              ))}
              {lines.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No lines yet.</div>}
            </TableShell>
            {!answered && d.can.edit && (
              <div className="-mx-5 -mb-5 flex flex-col gap-2.5 rounded-b-2xl bg-[#faf8f4] px-5 py-3.5">
                <span className="text-sm font-semibold">Add a line</span>
                {can("stock.view") && <StockPicker onPick={(p) => add.mutate({ kind: "part", name: p.name, qty: 1, partId: p.id, gstRate: p.gstRate, ...(money ? { unitPaise: p.sellPaise } : {}) })} />}
                <form className="grid grid-cols-2 gap-2 md:grid-cols-5" onSubmit={(e) => { e.preventDefault(); add.mutate({ kind: custom.kind, name: custom.name, qty: Number(custom.qty) || 1, ...(money && custom.price ? { unitPaise: toPaise(custom.price) ?? 0 } : {}) }); }}>
                  <select aria-label="Kind" className={FIELD_INPUT} value={custom.kind} onChange={(e) => setCustom({ ...custom, kind: e.target.value })}><option value="part">Part</option><option value="labour">Labour</option></select>
                  <input aria-label="Item" required className={`${FIELD_INPUT} md:col-span-2`} placeholder="Item" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
                  <input aria-label="Quantity" className={FIELD_INPUT} value={custom.qty} onChange={(e) => setCustom({ ...custom, qty: e.target.value })} />
                  {money ? <input aria-label="Price in rupees" className={FIELD_INPUT} placeholder="₹" value={custom.price} onChange={(e) => setCustom({ ...custom, price: e.target.value })} /> : <span />}
                  <Btn type="submit" className="col-span-2 md:col-span-5" disabled={add.isPending}>Add line</Btn>
                </form>
                <span className={HINT}>{manage ? "Each line is approved or rejected on its own." : "You can add lines. Prices are filled in at the counter."}</span>
              </div>
            )}
            {manage && waiting && (
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line p-3">
                <span className="text-[15px] font-semibold">Customer answered by phone?</span>
                <Btn type="button" onClick={() => answer.mutate({ approvedLineIds: lines.map((l) => l.id), rejectedLineIds: [] })}>Customer said yes to all</Btn>
                <Btn kind="secondary" type="button" onClick={() => answer.mutate({ approvedLineIds: [], rejectedLineIds: lines.map((l) => l.id) })}>Customer said no</Btn>
              </div>
            )}
          </Section>
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <Section id="x-tl" title="Timeline">
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {tl.map((t, i) => <li key={i} className="flex gap-3 text-[15px]"><span className="mt-1.5 size-2.5 flex-none rounded-full" style={{ background: dot[t.kind] ?? "#17140f" }} /><span className="flex flex-col"><span className="font-mono text-[13px] text-ink-2">{new Date(t.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>{t.text}</span></li>)}
              {waiting && <li className="flex gap-3 text-[15px]"><span className="mt-1.5 size-2.5 flex-none rounded-full" style={{ background: "#b45309" }} /><span className="flex flex-col"><span className="font-mono text-[13px] text-ink-2">Now</span>Waiting for the customer. {Math.max(1, Math.round((now - new Date(x.sentAt ?? now).getTime()) / 60000))} minutes so far.</span></li>}
            </ol>
          </Section>
          <Section id="x-cust" title="Customer">
            <span className="text-lg font-[650]">{d.job.customer?.name}</span>
            {manage && <span className="tabular-nums">{d.job.customer?.phone}</span>}
            <span className="text-sm text-ink-2">{x.openedAt ? `Opened the approval link at ${new Date(x.openedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : "Has not opened the link"}{waiting ? " · has not answered" : ""}</span>
            {manage && waiting && <a className={btnClass("secondary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, `Reminder: please approve the extra work on your ${carName(d.job.vehicle)}: ${link}`)} onClick={() => remind.mutate()}><Ico d={ICON.send} />Send a reminder on WhatsApp</a>}
          </Section>
          <div className="rounded-2xl border border-line bg-white px-5 py-4 text-sm text-ink-2">{!manage ? "You can report what you found, add photos, and ask for approval. Prices and the customer phone number stay with the counter." : "Extra work always needs a fresh yes from the customer. The job card shows it as blocked until then, and the approval is saved in the audit log."}</div>
        </div>
      </div>
    </>
  );
}
