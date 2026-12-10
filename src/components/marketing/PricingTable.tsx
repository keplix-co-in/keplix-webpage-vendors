"use client";
import { useState } from "react";
import Link from "next/link";
import { dotsLight, Icon, ICON, whatsappHref } from "./shared";
import { COMPARE_ROWS, PLANS, perMonthYearly, rupees, yearlyPaise } from "./plans";

export { yearlyPaise };

/** Monthly/Yearly pill toggle + 4 plan cards + comparison table (Pricing.dc.html). */
export function PricingTable() {
  const [yearly, setYearly] = useState(false);
  const wa = whatsappHref();
  const pill = (on: boolean) => `min-h-11 rounded-full border-0 px-[22px] text-[15px] font-semibold ${on ? "bg-ink text-paper" : "bg-transparent text-ink"}`;
  return (
    <>
      <section className="border-b border-line" style={dotsLight}>
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-6 pb-14 pt-[72px] text-center">
          <span className="text-[13px] font-semibold uppercase tracking-[.08em] text-accent-dark">Pricing</span>
          <h1 className="m-0 max-w-[860px] text-balance font-heading text-[40px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[64px]">One price for your garage. Not per mechanic.</h1>
          <p className="m-0 max-w-[640px] text-pretty text-lg leading-[1.55] text-ink-2 sm:text-xl">Start on Free, or try everything in Business for 30 days with no card. Prices are without GST. Leave any time and keep your data.</p>
          <div role="group" aria-label="Billing period" className="mt-2 inline-flex max-w-full flex-wrap justify-center rounded-full border border-line-strong bg-white p-1">
            <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)} className={pill(!yearly)}>Monthly</button>
            <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)} className={pill(yearly)}>Yearly · 2 months free</button>
          </div>
        </div>
      </section>
      <section>
        <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] items-stretch gap-4 px-6 pb-10 pt-14">
          {PLANS.map((p) => {
            const m = p.monthly; const talk = m === null;
            const price = m === null ? "Talk to us" : m === 0 ? "₹0" : yearly ? perMonthYearly(m) : rupees(m);
            const note = m === null ? "For garages with more than one branch"
              : m === 0 ? "Free for ever"
              : yearly ? `Billed ${rupees(yearlyPaise(m))} a year, without GST` : "Billed monthly, without GST";
            const href = talk ? (wa ?? "/signup") : "/signup";
            const ctaLabel = talk && !wa ? "Start free" : p.cta;
            const ctaCls = p.popular ? "border border-accent bg-accent text-white hover:bg-accent-dark" : "border border-line-strong bg-white text-ink hover:bg-paper";
            const cls = `inline-flex min-h-12 items-center justify-center rounded-xl px-[18px] text-[15px] font-semibold no-underline ${ctaCls}`;
            return (
              <div key={p.key} className={`relative flex flex-col gap-4 rounded-[20px] bg-white px-6 py-7 ${p.popular ? "border-2 border-accent shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)]" : "border border-line"}`}>
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <h2 className="m-0 font-heading text-2xl font-bold tracking-[-0.02em]">{p.name}</h2>
                  {p.popular && <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">Best for garages with staff</span>}
                </div>
                <p className="m-0 min-h-[42px] text-sm leading-[1.5] text-ink-2">{p.who}</p>
                <div className="flex items-baseline gap-1.5">
                  <span className={`font-heading font-bold leading-none tracking-[-0.03em] tabular-nums ${talk ? "text-[34px]" : "text-[52px]"}`}>{price}</span>
                  <span className="text-[15px] text-muted">{talk ? "" : "/month"}</span>
                </div>
                <p className="m-0 min-h-[18px] text-[13px] text-muted">{note}</p>
                {href.startsWith("http") ? <a href={href} className={cls} rel="noopener">{ctaLabel}</a> : <Link href={href} className={cls}>{ctaLabel}</Link>}
                <div className="flex flex-col gap-2.5 border-t border-line pt-4 text-sm leading-[1.45]">
                  <span className="font-semibold">{p.lead}</span>
                  {p.items.map((i) => <span key={i} className="flex items-start gap-2.5 text-ink-2"><Icon d={ICON.check} size={16} stroke={2.4} className="mt-0.5 flex-none text-ok-bright" />{i}</span>)}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mx-auto max-w-[1200px] px-6 pb-[72px]">
          <p className="m-0 text-center text-sm text-muted">All prices are without GST. 18% GST is added at checkout and you get a GST invoice for your plan.</p>
        </div>
      </section>
    </>
  );
}

/** Comparison table; Business column highlighted (Pricing.dc.html "Compare every plan"). */
export function CompareTable() {
  return (
    <div className="max-h-[1100px] overflow-auto rounded-[20px] border border-line bg-white">
      <div role="table" aria-label="Plan comparison" className="min-w-[760px] text-[15px]">
        <div role="row" className="sticky top-0 z-[1] grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] border-b border-line-strong bg-[#f2efe8] font-semibold">
          <span role="columnheader" className="px-5 py-4">Feature</span>
          <span role="columnheader" className="px-5 py-4">Free</span>
          <span role="columnheader" className="px-5 py-4">Starter</span>
          <span role="columnheader" className="bg-accent px-5 py-4 text-white">Business</span>
        </div>
        {COMPARE_ROWS.map((r, i) => "group" in r ? (
          <div role="row" key={i} className="grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] border-b border-[#efece5] bg-[#f2efe8]">
            <span role="cell" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-[.08em] text-ink-2">{r.group}</span>
            <span role="cell" /><span role="cell" /><span role="cell" />
          </div>
        ) : (
          <div role="row" key={i} className="grid grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))] border-b border-[#efece5] bg-white">
            <span role="cell" className="px-5 py-[13px]">{r.f}</span>
            <span role="cell" className={`px-5 py-[13px] ${r.a === "—" ? "text-muted" : ""}`}>{r.a}</span>
            <span role="cell" className={`px-5 py-[13px] ${r.b === "—" ? "text-muted" : ""}`}>{r.b}</span>
            <span role="cell" className="bg-[#fff7f1] px-5 py-[13px] font-semibold">{r.c}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
