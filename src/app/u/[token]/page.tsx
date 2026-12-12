"use client";
import { use, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { ErrorNote, Loading } from "@/components/ui";
import { Plate } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { Pill } from "@/components/work/crm";

/** Customer link: my udhaar statement. Pay in full or part by UPI (goes straight to the garage UPI ID). No login. */
export default function UdhaarPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const q = useQuery({ queryKey: ["udhaar", token], queryFn: () => publicCrm.udhaar(token), retry: false });
  const [part, setPart] = useState(false); const [amt, setAmt] = useState("");
  if (q.isLoading) return <main className="grid min-h-screen place-items-center"><Loading /></main>;
  const d = q.data;
  if (!d) return <main className="mx-auto max-w-md p-8 text-center"><h1 className="font-heading text-2xl font-bold">We could not open this link</h1><ErrorNote error={q.error} /></main>;
  const owed = d.owedPaise as number; const pay = part ? Math.min(owed, Math.round(Number(amt.replace(/,/g, "")) * 100) || 0) : owed;
  const upi = d.garage.upiId && pay > 0 ? `upi://pay?pa=${encodeURIComponent(d.garage.upiId)}&pn=${encodeURIComponent(d.garage.upiName ?? d.garage.name)}&am=${(pay / 100).toFixed(2)}&cu=INR&tn=${encodeURIComponent("Udhaar payment")}` : null;
  return (
    <main className="mx-auto flex min-h-screen max-w-[430px] flex-col gap-4 px-4 py-6">
      <header className="flex items-center gap-3"><span aria-hidden className="grid size-11 place-items-center rounded-xl bg-accent text-lg font-bold text-white">{d.garage.name.slice(0, 1)}</span><div className="flex flex-col"><span className="font-semibold">{d.garage.name}</span><span className="text-[13px] text-muted">{d.garage.city}</span></div></header>
      <section className="flex flex-col gap-1.5"><h1 className="m-0 font-heading text-2xl font-bold">Your account with us</h1><p className="m-0 text-sm text-ink-2">{d.customer}{d.vehicle && ` · ${[d.vehicle.make, d.vehicle.model].filter(Boolean).join(" ")}`}</p>{d.vehicle && <div><Plate plate={d.vehicle.plate} size="sm" /></div>}</section>
      {owed > 0 ? (
        <>
          <section className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-4"><span className="text-sm text-ink-2">You owe</span><span className="font-heading text-[34px] font-bold tabular-nums text-bad">{formatPaise(owed)}</span><div><Pill tone="amber">Oldest bill {d.oldestDays} days</Pill></div><span className="text-[13px] text-muted">Pay any amount. The money goes straight to the garage UPI ID. KEPLIX takes nothing.</span></section>
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-4"><h2 className="m-0 text-base font-[650]">How much to pay?</h2>
            <div className="flex gap-2"><button type="button" aria-pressed={!part} onClick={() => setPart(false)} className={`min-h-11 flex-1 cursor-pointer rounded-xl border-[1.5px] font-semibold ${!part ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>Full {formatPaise(owed)}</button><button type="button" aria-pressed={part} onClick={() => setPart(true)} className={`min-h-11 flex-1 cursor-pointer rounded-xl border-[1.5px] font-semibold ${part ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}>Part payment</button></div>
            {part && <label className="flex flex-col gap-1 text-sm font-semibold">Amount in rupees<input inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value)} className="h-11 rounded-[10px] border border-line-strong px-3 text-base" /><span className="text-[13px] font-normal text-muted">Balance after this: {formatPaise(Math.max(0, owed - pay))}</span></label>}
            {upi ? <a href={upi} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent font-semibold text-white no-underline">Pay {formatPaise(pay)} by UPI</a> : <span className="text-sm text-ink-2">The garage has not added a UPI ID. Please call to pay.</span>}
            <span className="text-[13px] text-muted">Opens your UPI app. After paying, send the garage the UTR so they can mark it.</span></section>
        </>
      ) : <section className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-white p-6 text-center"><h2 className="m-0 font-heading text-xl font-bold">Nothing due. Thank you.</h2></section>}
      <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4"><h2 className="m-0 text-base font-[650]">History</h2>{(d.history as { what: string; at: string; amountPaise: number; kind: string }[]).map((h, i) => <div key={i} className="flex justify-between border-t border-[#f0ece4] pt-2 text-sm"><span className="flex flex-col"><span>{h.what}</span><span className="text-xs text-muted">{new Date(h.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}</span></span><span className={`tabular-nums ${h.kind === "payment" ? "text-[#135c32]" : ""}`}>{h.kind === "payment" ? "-" : ""}{formatPaise(h.amountPaise)}</span></div>)}</section>
      <a href={`tel:${d.garage.phone}`} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-white font-semibold text-ink no-underline">Call the garage about this</a>
      <footer className="mt-auto py-3 text-center text-xs text-muted">Made with KEPLIX</footer>
    </main>
  );
}
