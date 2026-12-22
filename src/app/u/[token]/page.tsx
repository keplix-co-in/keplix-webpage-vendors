"use client";
import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { btnAccent, btnLine, callHref, card, LinkFrame, LinkState } from "@/components/customer/LinkFrame";
import { Plate } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { Pill } from "@/components/work/crm";

/** Customer link: my udhaar statement. Pay in full or part by UPI (goes straight to the garage UPI ID). No login. */
export default function UdhaarPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["udhaar", token], queryFn: () => publicCrm.udhaar(token), retry: false });
  const [part, setPart] = useState(false); const [amt, setAmt] = useState("");
  if (q.isLoading) return <LinkState loading />;
  const d = q.data;
  if (!d) return <LinkState error={q.error} />;
  const owed = d.owedPaise as number; const pay = part ? Math.min(owed, Math.round(Number(amt.replace(/,/g, "")) * 100) || 0) : owed;
  const upi = d.garage.upiId && pay > 0 ? `upi://pay?pa=${encodeURIComponent(d.garage.upiId)}&pn=${encodeURIComponent(d.garage.upiName ?? d.garage.name)}&am=${(pay / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent("Udhaar payment")}` : null;
  return (
    <LinkFrame garage={d.garage}>
      <section className="flex flex-col gap-1.5"><h1 className="m-0 font-heading text-2xl font-bold">Your account with us</h1><p className="m-0 text-sm text-ink-2">{d.customer}{d.vehicle && ` · ${[d.vehicle.make, d.vehicle.model].filter(Boolean).join(" ")}`}</p>{d.vehicle && <div><Plate plate={d.vehicle.plate} size="sm" /></div>}</section>
      {owed > 0 ? (
        <>
          <section className={card}><span className="text-sm text-ink-2">You owe</span><span className="font-heading text-[34px] font-bold tabular-nums text-bad">{formatPaise(owed)}</span><div><Pill tone="amber">{d.oldestDays > 0 ? `Oldest bill ${d.oldestDays} ${d.oldestDays === 1 ? "day" : "days"}` : "Billed today"}</Pill></div><span className="text-[13px] text-muted">Pay any amount. The money goes straight to the garage UPI ID. KEPLIX takes nothing.</span></section>
          <section className={`${card} gap-3`}><h2 className="m-0 text-base font-[650]">How much to pay?</h2>
            <div className="flex gap-2"><button type="button" aria-pressed={!part} onClick={() => setPart(false)} className={`min-h-11 flex-1 cursor-pointer rounded-xl border-[1.5px] font-semibold ${!part ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>Full {formatPaise(owed)}</button><button type="button" aria-pressed={part} onClick={() => setPart(true)} className={`min-h-11 flex-1 cursor-pointer rounded-xl border-[1.5px] font-semibold ${part ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>Part payment</button></div>
            {part && <label className="flex flex-col gap-1 text-sm font-semibold">Amount in rupees<input inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} className="h-11 rounded-[10px] border border-line-strong px-3 text-base" /><span className="text-[13px] font-normal text-muted">Balance after this: {formatPaise(Math.max(0, owed - pay))}</span></label>}
            {upi ? <a href={upi} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent font-semibold text-white no-underline">Pay {formatPaise(pay)} by UPI</a>
              // No amount typed yet is not the same as "no UPI ID": it used to tell the customer the garage had no UPI ID.
              : d.garage.upiId ? <button type="button" disabled className={btnAccent}>Type the amount to pay</button>
              : <span className="text-sm text-ink-2">The garage has not added a UPI ID. Please call to pay.</span>}
            <span className="text-[13px] text-muted">Opens your UPI app{d.garage.upiId ? `. Paying to ${d.garage.upiId}` : ""}. After paying, send the garage the UTR so they can mark it. This page does not mark it paid.</span></section>
        </>
      ) : <section className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-white p-6 text-center"><h2 className="m-0 font-heading text-xl font-bold">Nothing due. Thank you.</h2></section>}
      <section className={card}><h2 className="m-0 text-base font-[650]">History</h2>{(d.history as { what: string; at: string; amountPaise: number; kind: string }[]).map((h, i) => <div key={i} className="flex justify-between border-t border-[#f0ece4] pt-2 text-sm"><span className="flex flex-col"><span>{h.what}</span><span className="text-xs text-muted">{new Date(h.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span></span><span className={`tabular-nums ${h.kind === "payment" ? "text-[#135c32]" : ""}`}>{h.kind === "payment" ? "-" : ""}{formatPaise(h.amountPaise)}</span></div>)}</section>
      {callHref(d.garage.phone) && <a href={callHref(d.garage.phone)} className={btnLine}>Call the garage about this</a>}
    </LinkFrame>
  );
}
