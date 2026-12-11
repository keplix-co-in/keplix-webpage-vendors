"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { request, body } from "@/lib/api";
import { formatPaise } from "@/lib/money";

/* Customer pages opened from a WhatsApp link. No login. 390px phone layout like C-Bill. */
const card = "flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4";
const btn = "inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-ink px-4 text-[15px] font-semibold text-white disabled:opacity-50";
const btn2 = "inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink";
type D = any;
const pub = (path: string) => request<D>(path, { auth: false });

function Shell({ q, children }: { q: { isLoading: boolean; error: unknown; data?: D }; children: (d: D) => React.ReactNode }) {
  if (q.isLoading) return <p className="p-4 text-sm text-muted" aria-live="polite">Loading…</p>;
  if (q.error || !q.data) return <p role="alert" className="m-4 rounded-lg bg-[#fde4e1] p-3 text-sm font-semibold text-bad">This link is not valid any more. Please ask the garage to send it again.</p>;
  return <main className="mx-auto flex w-full max-w-[390px] flex-col gap-3 p-4">{children(q.data)}</main>;
}
const Head = ({ d, sub }: { d: D; sub: string }) => (
  <header className="flex flex-col gap-0.5"><span className="text-sm font-semibold text-ink-2">{d.garage}</span><h1 className="m-0 text-xl font-bold">{sub} {[d.vehicle?.make, d.vehicle?.model].filter(Boolean).join(" ")}</h1>{d.vehicle?.plate && <span className="font-mono text-sm text-ink-2">{d.vehicle.plate}</span>}</header>
);
const Row = ({ l, right }: { l: D; right?: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3 py-1.5 text-[15px]"><span>{l.name}{l.qty > 1 ? ` x${l.qty}` : ""}</span><span className="flex items-center gap-2 tabular-nums">{right}{formatPaise(Math.round(l.qty * l.unitPaise))}</span></div>
);

export function PublicEstimate({ token }: { token: string }) {
  const q = useQuery({ queryKey: ["pub-est", token], queryFn: () => pub(`/public/estimate/${token}`), retry: false });
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const send = useMutation({ mutationFn: (a: { approvedLineIds: string[]; rejectedLineIds: string[] }) => request(`/public/estimate/${token}/respond`, { method: "POST", auth: false, body: body(a) }), onSuccess: () => q.refetch() });
  return (
    <Shell q={q}>{(d) => {
      const open = d.status === "sent";
      const lines: D[] = d.lines.filter((l: D) => !l.rejected || !open);
      const ids = (xs: D[]) => xs.map((l) => l.id as string);
      const t = d.totals;
      return (<>
        <Head d={d} sub="Estimate for your" />
        {d.customerNote && <section className={card}><span className="text-xs font-bold uppercase text-ink-2">Note from the garage</span><p className="m-0 text-[15px]">{d.customerNote}</p></section>}
        <section className={card}>
          {lines.map((l) => <Row key={l.id} l={l} right={l.optional && open ? <button type="button" className="rounded-full border border-line-strong px-2.5 py-1 text-xs font-semibold" onClick={() => setSkip((s) => { const n = new Set(s); if (n.has(l.id)) n.delete(l.id); else n.add(l.id); return n; })}>{skip.has(l.id) ? "Add back" : "Skip"}</button> : null} />)}
          <hr className="border-line" />
          {t.discountPaise > 0 && <div className="flex justify-between text-[15px]"><span>Discount</span><span>-{formatPaise(t.discountPaise)}</span></div>}
          {t.regular && <div className="flex justify-between text-[15px]"><span>GST</span><span>{formatPaise(t.taxPaise)}</span></div>}
          <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatPaise(t.totalPaise)}</span></div>
        </section>
        {open ? <>
          <button className={btn} disabled={send.isPending} onClick={() => send.mutate({ approvedLineIds: ids(lines.filter((l) => !skip.has(l.id))), rejectedLineIds: [...skip] })}>Approve estimate</button>
          <a className={btn2} href="tel:" onClick={(e) => { e.preventDefault(); window.alert("Please call the garage to ask a question."); }}>Ask a question</a>
          {send.error && <p role="alert" className="text-sm font-semibold text-bad">Could not send. Try again.</p>}
        </> : <p className="rounded-xl bg-[#e4f4ea] p-3 text-[15px] font-semibold text-[#135c32]">{d.status === "approved" ? "You approved this estimate. Thank you." : "You answered this estimate."}</p>}
      </>);
    }}</Shell>
  );
}

export function PublicExtra({ token }: { token: string }) {
  const q = useQuery({ queryKey: ["pub-x", token], queryFn: () => pub(`/public/extra/${token}`), retry: false });
  const [no, setNo] = useState<Set<string>>(new Set());
  const send = useMutation({ mutationFn: (a: { approvedLineIds: string[]; rejectedLineIds: string[] }) => request(`/public/extra/${token}/respond`, { method: "POST", auth: false, body: body(a) }), onSuccess: () => q.refetch() });
  return (
    <Shell q={q}>{(d) => {
      const open = d.status === "waiting";
      const lines: D[] = d.lines;
      const total = lines.filter((l) => !no.has(l.id)).reduce((s, l) => s + Math.round(l.qty * l.unitPaise), 0);
      return (<>
        <Head d={d} sub="Extra work on your" />
        <section className={card}><h2 className="m-0 text-[17px] font-semibold">{d.title}</h2>{d.reason && <p className="m-0 text-[15px] text-ink-2">{d.reason}</p>}</section>
        <section className={card}>
          {lines.map((l) => <Row key={l.id} l={l} right={open ? <button type="button" className="rounded-full border border-line-strong px-2.5 py-1 text-xs font-semibold" onClick={() => setNo((s) => { const n = new Set(s); if (n.has(l.id)) n.delete(l.id); else n.add(l.id); return n; })}>{no.has(l.id) ? "Approve" : "Reject"}</button> : <span className="text-xs font-semibold">{l.approved ? "Approved" : l.rejected ? "Rejected" : ""}</span>} />)}
          <hr className="border-line" /><div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatPaise(total)}</span></div>
        </section>
        {open ? <button className={btn} disabled={send.isPending} onClick={() => send.mutate({ approvedLineIds: lines.filter((l) => !no.has(l.id)).map((l) => l.id), rejectedLineIds: [...no] })}>Send my answer</button>
          : <p className="rounded-xl bg-[#e4f4ea] p-3 text-[15px] font-semibold text-[#135c32]">You answered this request. Thank you.</p>}
        {send.error && <p role="alert" className="text-sm font-semibold text-bad">Could not send. Try again.</p>}
      </>);
    }}</Shell>
  );
}

export function PublicHealth({ token }: { token: string }) {
  const q = useQuery({ queryKey: ["pub-h", token], queryFn: () => pub(`/public/health/${token}`), retry: false });
  return (
    <Shell q={q}>{(d) => {
      const s = d.summary; const items: D[] = d.items;
      const color = s.score >= 85 ? "#135c32" : s.score >= 60 ? "#8a5a00" : "#b42318";
      const grp = (r: string, title: string) => { const xs = items.filter((i) => i.result === r); return xs.length ? <section key={r} className={card}><h2 className="m-0 text-[15px] font-semibold">{title}</h2>{xs.map((i) => <div key={i.key} className="text-[15px]"><b>{i.label}</b>{i.note && <span className="text-ink-2"> · {i.note}</span>}</div>)}</section> : null; };
      return (<>
        <Head d={d} sub="Health check of your" />
        <section className={`${card} items-center text-center`}><span className="text-5xl font-bold tabular-nums" style={{ color }}>{s.score}</span><span className="text-sm font-semibold">{s.label}</span><span className="text-sm text-ink-2">{s.ok} fine · {s.soon} soon · {s.urgent} urgent</span></section>
        {d.customerNote && <section className={card}><p className="m-0 text-[15px]">{d.customerNote}</p></section>}
        {grp("urgent", "Fix now")}{grp("soon", "Fix soon")}
      </>);
    }}</Shell>
  );
}
