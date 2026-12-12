"use client";
import { use, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, Chip, FIELD_INPUT, FIELD_LABEL, FIELD_TEXTAREA, HINT, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, btnClass, carName } from "@/components/work";
import { StockPicker } from "@/components/StockPicker";
import { Ico, ICON, LoadGate, StepHeader } from "@/components/steps";
import { useCan } from "@/hooks/useMe";
import { appOrigin, inr, steps, toPaise, waLink, type J } from "@/lib/steps";

const grid = "grid-cols-[84px_minmax(0,2fr)_90px_50px_90px_56px_100px_120px]";

export default function EstimatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan();
  const q = useQuery({ queryKey: ["estimate", id], queryFn: () => steps.estimate(id) });
  if (!can(["jobs.prices", "bills.view"])) return <Page><NoAccess need="See estimates and prices" phone="Estimates show prices, so they are for the counter and accounts. Roles are set by the owner in Staff and roles." /></Page>;
  return <Page><LoadGate q={q}>{(d) => <Editor id={id} d={d} />}</LoadGate></Page>;
}

function Editor({ id, d }: { id: string; d: J }) {
  const qc = useQueryClient(); const can = useCan();
  const e = d.estimate; const t = d.totals; const lines: J[] = d.lines;
  const edit = d.can.edit; const manage = d.can.send; const owner = d.discountLimitPct === null;
  const [disc, setDisc] = useState(String((e.discountPaise ?? 0) / 100)); const [pct, setPct] = useState("");
  const [internal, setInternal] = useState<string>(e.internalNote ?? ""); const [cust, setCust] = useState<string>(e.customerNote ?? "");
  const [custom, setCustom] = useState({ kind: "labour", name: "", qty: "1", price: "", gst: "18" }); const [open, setOpen] = useState(false);
  const refresh = () => { for (const k of ["estimate", "job", "job-steps"]) void qc.invalidateQueries({ queryKey: [k, id] }); void qc.invalidateQueries({ queryKey: ["jobs"] }); };
  const m = <T,>(fn: (v: T) => Promise<J>) => useMutation({ mutationFn: fn, onSuccess: refresh }); // eslint-disable-line react-hooks/rules-of-hooks
  const addLine = m((b: J) => steps.addEstLine(id, b));
  const patchLine = m((v: { l: string; b: J }) => steps.patchEstLine(id, v.l, v.b));
  const delLine = m((l: string) => steps.delEstLine(id, l));
  const saveNotes = m(() => steps.patchEstimate(id, { internalNote: internal || null, customerNote: cust || null }));
  const saveDisc = m(() => steps.patchEstimate(id, { discountPaise: toPaise(disc) ?? 0 }));
  const send = m(() => steps.sendEstimate(id));
  const revise = m(() => steps.newVersion(id));
  const answer = m((b: J) => steps.respondEstimate(id, b));
  const err = addLine.error ?? patchLine.error ?? delLine.error ?? saveNotes.error ?? saveDisc.error ?? send.error ?? revise.error ?? answer.error;
  const gross = lines.filter((l) => !l.rejected).reduce((n, l) => n + l.totalPaise, 0);
  const link = `${appOrigin()}/e/${e.shareToken ?? ""}`;
  const limitMsg = owner ? "Owner can give any discount. Above 10% asks for a reason." : `Manager limit: ${d.discountLimitPct}% of ${inr(gross)} = ${inr(Math.floor((gross * d.discountLimitPct) / 100))}. The field refuses more.`;
  const chipTone = e.status === "approved" ? "work" : e.status === "sent" ? "estimate" : "received";
  const chipText = e.status === "approved" ? "Approved" : e.status === "sent" ? "Estimate sent" : e.status === "rejected" ? "Rejected" : "Draft";
  const optionals = lines.filter((l) => l.optional && !l.rejected);
  return (
    <>
      <StepHeader job={d.job} title={`Estimate for ${carName(d.job.vehicle)}`} active="estimate" chip={<Chip tone={chipTone}>{chipText}</Chip>}
        sub={`${d.job.complaint} · ${d.job.customer?.name} · Job J-${d.job.number}. Build the lines, then send the estimate. The customer approves from a link.`}
        actions={<>
          {!manage && <Chip tone="received">View only</Chip>}
          {manage && <button type="button" className={btnClass("secondary")} onClick={() => void navigator.clipboard.writeText(link)}>Copy link</button>}
          {manage && e.status === "draft" && <a className={btnClass("primary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, `Estimate for your ${carName(d.job.vehicle)}: ${link}`)} onClick={() => { if (lines.length) send.mutate(undefined as never); }}><Ico d={ICON.send} />Send on WhatsApp</a>}
          {manage && e.status !== "draft" && <><a className={btnClass("secondary")} target="_blank" rel="noreferrer" href={waLink(d.job.customer?.phone, `Estimate for your ${carName(d.job.vehicle)}: ${link}`)}><Ico d={ICON.send} />Send again on WhatsApp</a><Btn kind="secondary" onClick={() => revise.mutate(undefined as never)}>Make a new version</Btn></>}
        </>} />
      <ErrorNote error={err} />
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
          <Section id="e-lines" title="Lines" aside={<span className="font-normal text-ink-2">{lines.length} lines · {optionals.length} optional · all prices before GST</span>}>
            <TableShell label="Estimate lines" minW={820}>
              <div role="row" className={`${TABLE_HEAD} ${grid}`}>{["Type", "Item and part no.", "Stock", "Qty", "Rate", "GST", "Amount", "Customer sees"].map((h, i) => <span role="columnheader" key={h} className={i >= 4 && i <= 6 ? "text-right" : ""}>{h}</span>)}</div>
              {lines.map((l) => (
                <div role="row" key={l.id} className={`${TABLE_ROW} ${grid} text-[15px]`} style={{ opacity: l.rejected ? 0.5 : 1 }}>
                  <span role="cell"><Chip tone={l.kind === "part" ? "work" : "received"}>{l.kind === "part" ? "Part" : "Labour"}</Chip></span>
                  <span role="cell" className="flex min-w-0 flex-col"><span className="font-semibold" style={{ textDecoration: l.rejected ? "line-through" : "none" }}>{l.name}</span><span className="text-xs text-ink-2">{l.partNo ?? (l.kind === "labour" ? "SAC 9987" : "")}</span></span>
                  <span role="cell">{l.kind === "part" && l.stock !== null ? <Chip tone={l.stock > 0 ? "done" : "bad"}>{l.stock > 0 ? `In stock: ${l.stock}` : "Out · order"}</Chip> : <Chip tone="received">—</Chip>}</span>
                  <span role="cell" className="tabular-nums">{l.qty}</span>
                  <span role="cell" className="text-right tabular-nums">{inr(l.unitPaise)}</span>
                  <span role="cell" className="text-right tabular-nums">{l.gstRate}%</span>
                  <span role="cell" className="text-right font-semibold tabular-nums">{inr(l.totalPaise)}</span>
                  <span role="cell" className="flex items-center gap-1.5">
                    {edit ? <button type="button" aria-label={`${l.name}: ${l.optional ? "optional" : "recommended"}. Press to change`} onClick={() => patchLine.mutate({ l: l.id, b: { optional: !l.optional } })}><Chip tone={l.optional ? "estimate" : "received"}>{l.optional ? "Optional" : "Recommended"}</Chip></button> : <Chip tone={l.rejected ? "bad" : l.approved ? "done" : l.optional ? "estimate" : "received"}>{l.rejected ? "Rejected" : l.approved ? "Approved" : l.optional ? "Optional" : "Recommended"}</Chip>}
                    {edit && <button type="button" aria-label={`Remove ${l.name}`} className="min-h-8 min-w-8 text-bad" onClick={() => { if (window.confirm(`Remove "${l.name}"?`)) delLine.mutate(l.id); }}>×</button>}
                  </span>
                </div>
              ))}
              {lines.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No lines yet. Add one below.</div>}
            </TableShell>
            {edit && (
              <div className="flex flex-col gap-3 rounded-xl bg-[#f2efe8] p-3.5">
                <span className="text-[15px] font-semibold">Add a line</span>
                <div className="flex flex-wrap items-start gap-2.5">
                  {can("stock.view") && <div className="min-w-[240px] flex-1"><StockPicker onPick={(p) => addLine.mutate({ kind: "part", name: p.name, qty: 1, unitPaise: p.sellPaise, gstRate: p.gstRate, partId: p.id, ...(p.partNo ? { partNo: p.partNo } : {}) })} /></div>}
                  <Btn kind="secondary" type="button" onClick={() => { setCustom({ ...custom, kind: "labour" }); setOpen(true); }}>From catalogue</Btn>
                  <Btn kind="secondary" type="button" onClick={() => { setCustom({ ...custom, kind: "part" }); setOpen(true); }}>From stock</Btn>
                  <Btn kind="secondary" type="button" onClick={() => { setCustom({ ...custom, kind: "part" }); setOpen(true); }}>Custom line</Btn>
                </div>
                <span className={HINT}>Parts show how many are in stock. Labour comes from the catalogue. Search the stock list above, or add a custom line.</span>
                {open && (
                  <form className="grid grid-cols-2 gap-2 md:grid-cols-6" onSubmit={(ev) => { ev.preventDefault(); addLine.mutate({ kind: custom.kind, name: custom.name, qty: Number(custom.qty) || 1, unitPaise: toPaise(custom.price) ?? 0, gstRate: Number(custom.gst) || 0 }, { onSuccess: () => { setOpen(false); setCustom({ ...custom, name: "", price: "" }); } }); }}>
                    <select aria-label="Kind" className={FIELD_INPUT} value={custom.kind} onChange={(ev) => setCustom({ ...custom, kind: ev.target.value })}><option value="labour">Labour</option><option value="part">Part</option></select>
                    <input aria-label="Item" required placeholder="Search catalogue or stock" className={`${FIELD_INPUT} md:col-span-2`} value={custom.name} onChange={(ev) => setCustom({ ...custom, name: ev.target.value })} />
                    <input aria-label="Quantity" className={FIELD_INPUT} inputMode="decimal" value={custom.qty} onChange={(ev) => setCustom({ ...custom, qty: ev.target.value })} />
                    <input aria-label="Rate in rupees" required placeholder="₹" className={FIELD_INPUT} inputMode="decimal" value={custom.price} onChange={(ev) => setCustom({ ...custom, price: ev.target.value })} />
                    <input aria-label="GST percent" className={FIELD_INPUT} inputMode="decimal" value={custom.gst} onChange={(ev) => setCustom({ ...custom, gst: ev.target.value })} />
                    <Btn type="submit" className="col-span-2 md:col-span-6" disabled={addLine.isPending}>Add line</Btn>
                  </form>
                )}
              </div>
            )}
            {manage && e.status === "sent" && (
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line p-3">
                <span className="text-[15px] font-semibold">Customer answered on the phone?</span>
                <Btn type="button" onClick={() => answer.mutate({ approvedLineIds: lines.filter((l) => !l.rejected).map((l) => l.id), rejectedLineIds: [] })}>Customer said yes to all</Btn>
                <Btn kind="secondary" type="button" onClick={() => answer.mutate({ approvedLineIds: lines.filter((l) => !l.optional).map((l) => l.id), rejectedLineIds: lines.filter((l) => l.optional).map((l) => l.id) })}>Yes, but skip optional lines</Btn>
              </div>
            )}
          </Section>
          <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))]">
          <Section id="e-notes" title="Notes">
            {manage && <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Internal note (staff only)</span><textarea className={FIELD_TEXTAREA} rows={3} value={internal} disabled={!edit} onChange={(ev) => setInternal(ev.target.value)} onBlur={() => edit && saveNotes.mutate(undefined as never)} /><span className={HINT}>Never shown to the customer.</span></label>}
            <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Note to the customer</span><textarea className={FIELD_TEXTAREA} rows={3} value={cust} disabled={!edit} onChange={(ev) => setCust(ev.target.value)} onBlur={() => edit && saveNotes.mutate(undefined as never)} /><span className={HINT}>Shown at the top of the estimate link.</span></label>
          </Section>
          <Section id="e-disc" title="Discount">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Discount (₹)</span><input className={FIELD_INPUT} inputMode="decimal" value={disc} disabled={!edit} onChange={(ev) => { setDisc(ev.target.value); setPct(""); }} onBlur={() => edit && saveDisc.mutate(undefined as never)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>or percent</span><input className={FIELD_INPUT} inputMode="decimal" placeholder="0%" value={pct} disabled={!edit} onChange={(ev) => { setPct(ev.target.value); const p = Number(ev.target.value.replace("%", "")); if (Number.isFinite(p)) setDisc(String(Math.round(gross * p) / 10000)); }} onBlur={() => edit && saveDisc.mutate(undefined as never)} /></label>
            </div>
            <span className={HINT}>{limitMsg}</span>
          </Section>
          </div>
          <Section id="e-ver" title="Version history">
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {d.versions.length === 0 && <li className="text-sm text-ink-2">Version 1 · draft. Nothing sent yet.</li>}
              {d.versions.map((v: J) => (
                <li key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3" style={{ background: v.version === e.version ? "#fff8ee" : "#fff" }}>
                  <span className="flex min-w-0 flex-col"><span className="text-[15px] font-semibold">Version {v.version} · {v.status}{v.sentAt ? ` · sent ${new Date(v.sentAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : ""}</span><span className="text-sm text-ink-2">{v.openedAt ? "Opened by the customer. " : ""}{v.answeredBy ? `Answered by ${v.answeredBy}.` : ""}</span></span>
                  <span className="flex flex-col items-end"><span className="font-semibold tabular-nums">{inr(v.totalPaise)}</span><Chip tone={v.status === "approved" ? "work" : v.status === "replaced" ? "received" : v.status === "sent" ? "estimate" : v.status === "rejected" ? "bad" : "received"}>{v.status === "sent" ? "Estimate sent" : v.status[0].toUpperCase() + v.status.slice(1)}</Chip></span>
                </li>
              ))}
            </ol>
          </Section>
        </div>
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-5">
          <Section id="e-tot" title="Totals">
            <div className="flex flex-col gap-2 text-[15px]">
              <Row k="Labour" v={inr(t.labourPaise)} /><Row k="Parts" v={inr(t.partsPaise)} /><Row k="Discount" v={`– ${inr(t.discountPaise)}`} />
              <Row k="Taxable value" v={inr(t.taxablePaise)} />
              {t.regular && <><Row k={`CGST (${t.gstSplit.map((g: J) => `${g.rate / 2}% on ${inr(g.taxablePaise)}`).join(" · ")})`} v={inr(t.cgstPaise)} /><Row k="SGST (same split)" v={inr(t.sgstPaise)} /></>}
              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2.5"><span className="text-[17px] font-bold">Estimate total</span><span className="text-[26px] font-bold tabular-nums">{inr(t.totalPaise)}</span></div>
              {optionals.length > 0 && <div className="flex justify-between gap-3 text-sm text-ink-2"><span>If the customer skips the {optionals.length} optional lines</span><b className="tabular-nums">{inr(t.withoutOptionalPaise)}</b></div>}
            </div>
          </Section>
          <section aria-label="What the customer sees" className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-[#f2efe8] p-4">
            <span className="text-sm font-semibold text-ink-2">What {d.job.customer?.name?.split(" ")[0]} sees on his phone</span>
            <div className="flex flex-col gap-2.5 max-w-[340px] w-full rounded-2xl border border-line bg-white p-4">
              <span className="font-semibold">{d.garage}</span><span className="text-sm text-ink-2">Estimate for your {carName(d.job.vehicle)}</span>
              {cust && <span className="text-sm">{cust}</span>}
              <div className="flex justify-between text-[15px]"><span>{lines.filter((l) => !l.optional && !l.rejected).length} lines</span><b>{inr(t.withoutOptionalPaise)}</b></div>
              {optionals.map((l) => <div key={l.id} className="flex justify-between text-sm"><span>{l.name} (optional)</span><span>{inr(l.totalPaise)}</span></div>)}
              <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Total{t.regular ? " with GST" : ""}</span><span>{inr(t.totalPaise)}</span></div>
              <span className="grid min-h-11 place-items-center rounded-xl bg-[#c2410c] text-[15px] font-semibold text-white">Approve estimate</span><span className="grid min-h-11 place-items-center rounded-xl border border-line-strong text-[15px] font-semibold">Ask a question</span>
            </div>
          </section>
          <div className="rounded-2xl border border-line bg-white px-5 py-4 text-sm text-ink-2">{owner ? "You are the owner: you can give any discount. Every discount is saved in the audit log." : manage ? "You can give up to 10% discount on an estimate. For more, ask the owner." : "View only. Accountants can read estimates but not change or send them."}</div>
        </div>
      </div>
    </>
  );
}
const Row = ({ k, v, bold, top }: { k: string; v: string; bold?: boolean; top?: boolean }) => <div className={`flex justify-between gap-3 ${top ? "border-t border-line pt-2.5" : ""} ${bold ? "font-bold" : ""}`}><span>{k}</span><span className="tabular-nums">{v}</span></div>;
