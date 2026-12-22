"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { request, body } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { Plate } from "@/components/work";
import { btnAccent, btnLine, callHref, card, LinkFrame, LinkState } from "@/components/customer/LinkFrame";

/* C-Estimate (390px): the customer says Approve or No to each line, then sends it. No login. */
interface EstLine { id: string; name: string; kind: string; qty: number; unitPaise: number; gstRate: number; optional: boolean; rejected: boolean; approved?: boolean }
interface PubEstimate {
  garage: string; garageInfo: { city: string | null; address: string | null; phone: string | null }; jobNumber: number;
  vehicle: { plate: string; make?: string | null; model?: string | null }; customer: string; status: string; customerNote: string | null;
  lines: EstLine[]; totals: { discountPaise: number; regular: boolean };
}

/** Totals of the lines still ticked: same maths as the garage's estimate (discount shared across lines, GST per line). */
export function selectedTotals(lines: EstLine[], off: Set<string>, discountPaise: number, regular: boolean) {
  const live = lines.filter((l) => !off.has(l.id));
  const nets = live.map((l) => Math.round(l.qty * l.unitPaise));
  const gross = nets.reduce((a, b) => a + b, 0);
  const disc = Math.min(Math.max(0, discountPaise), gross);
  let left = disc; let tax = 0;
  live.forEach((l, i) => { const share = i === live.length - 1 ? left : Math.round((disc * nets[i]!) / (gross || 1)); left -= share; if (regular) tax += Math.round(((nets[i]! - share) * l.gstRate) / 100); });
  return { gross, disc, tax, total: gross - disc + tax };
}

export function PublicEstimate({ token }: { token: string }) {
  const q = useQuery({ queryKey: ["pub-est", token], queryFn: () => request<PubEstimate>(`/public/estimate/${token}`, { auth: false }), retry: false });
  const [off, setOff] = useState<Set<string>>(new Set());
  const send = useMutation({
    mutationFn: (a: { approvedLineIds: string[]; rejectedLineIds: string[] }) => request<{ ok: boolean }>(`/public/estimate/${token}/respond`, { method: "POST", auth: false, body: body(a) }),
    onSuccess: () => q.refetch(),
  });
  if (q.isLoading) return <LinkState loading />;
  const d = q.data;
  if (!d) return <LinkState error={q.error} />;
  const open = d.status === "sent";
  const t = selectedTotals(d.lines, off, d.totals.discountPaise, d.totals.regular);
  const toggle = (id: string, no: boolean) => setOff((s) => { const n = new Set(s); if (no) n.add(id); else n.delete(id); return n; });
  const car = [d.vehicle?.make, d.vehicle?.model].filter(Boolean).join(" ");
  const phone = callHref(d.garageInfo.phone);
  const g = { name: d.garage, city: d.garageInfo.city, phone: d.garageInfo.phone };
  // Work already agreed (on the phone, or before a new version) is not asked again: the server refuses a No for it.
  const all = d.lines.filter((l) => !l.approved).map((l) => l.id);
  const no = all.filter((i) => off.has(i));
  return (
    <LinkFrame garage={g}>
      <header className="flex flex-col gap-1.5"><h1 className="m-0 font-heading text-[22px] font-bold">Estimate for your {car || "car"}</h1><div className="flex flex-wrap items-center gap-2"><Plate plate={d.vehicle?.plate} size="sm" /><span className="text-sm text-ink-2">J-{d.jobNumber} · {d.customer}</span></div></header>
      {d.customerNote && <section className={card}><span className="text-xs font-bold uppercase text-ink-2">Note from the garage</span><p className="m-0 text-[15px]">{d.customerNote}</p></section>}
      <section className={card} aria-label="What do we do?">
        <h2 className="m-0 text-base font-[650]">{open ? "What do we do?" : "Your estimate"}</h2>
        {d.lines.map((l) => {
          const ask = open && !l.approved;
          const no = open ? ask && off.has(l.id) : l.rejected;
          return (
            <div key={l.id} className="flex items-center justify-between gap-3 border-t border-[#f0ece4] pt-2.5 first-of-type:border-0 first-of-type:pt-0">
              <span className="flex min-w-0 flex-col"><span className={`text-[15px] font-semibold ${no ? "text-muted line-through" : ""}`}>{l.name}{l.qty !== 1 ? ` × ${l.qty}` : ""}</span><span className="text-sm tabular-nums text-ink-2">{formatPaise(Math.round(l.qty * l.unitPaise))}</span></span>
              {ask ? (
                <span className="flex flex-none gap-1.5" role="group" aria-label={`${l.name}: approve or no`}>
                  <button type="button" aria-pressed={!no} onClick={() => toggle(l.id, false)} className={`min-h-11 min-w-[72px] cursor-pointer rounded-[10px] border-[1.5px] px-3 text-sm font-semibold ${no ? "border-line-strong bg-white text-ink" : "border-[#135c32] bg-[#135c32] text-white"}`}>Approve</button>
                  <button type="button" aria-pressed={no} onClick={() => toggle(l.id, true)} className={`min-h-11 min-w-[52px] cursor-pointer rounded-[10px] border-[1.5px] px-3 text-sm font-semibold ${no ? "border-[#9b1c1c] bg-[#9b1c1c] text-white" : "border-line-strong bg-white text-ink"}`}>No</button>
                </span>
              ) : <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${no ? "bg-[#fde0dc] text-[#9b1c1c]" : "bg-[#d8f3e1] text-[#135c32]"}`}>{no ? "No" : "Approved"}</span>}
            </div>
          );
        })}
        {open && (
          <dl className="m-0 flex flex-col gap-1 border-t border-line pt-3 text-sm text-ink-2">
            <div className="flex justify-between"><dt>Selected, before GST</dt><dd className="m-0 tabular-nums">{formatPaise(t.gross - t.disc)}</dd></div>
            {d.totals.regular && <div className="flex justify-between"><dt>GST</dt><dd className="m-0 tabular-nums">{formatPaise(t.tax)}</dd></div>}
            <div className="flex items-baseline justify-between font-heading text-xl font-bold text-ink"><dt>Total</dt><dd className="m-0 tabular-nums">{formatPaise(t.total)}</dd></div>
          </dl>
        )}
      </section>
      {open ? (
        <>
          <button type="button" className={btnAccent} disabled={send.isPending} onClick={() => send.mutate({ approvedLineIds: all.filter((i) => !off.has(i)), rejectedLineIds: no })}>
            {send.isPending ? "Sending…" : all.length === 0 ? "Send my OK" : no.length < all.length ? `Approve selected (${formatPaise(t.total)})` : all.length < d.lines.length ? "Send: no extra work" : "Send: do none of these"}
          </button>
          {phone ? <a className={btnLine} href={phone}>Call me first</a> : null}
          {send.error && <p role="alert" className="m-0 text-sm font-semibold text-bad">Could not send. Please try again.</p>}
          <p className="m-0 text-center text-[13px] text-muted">The garage only starts the work you approve.</p>
        </>
      ) : <p role="status" className="m-0 rounded-xl bg-[#d8f3e1] p-3.5 text-[15px] font-semibold text-[#135c32]">{d.status === "approved" ? "Sent to the garage. They will start on the approved items." : "You said no to this estimate. The garage has been told."}</p>}
    </LinkFrame>
  );
}
