"use client";
import { useState } from "react";
import { LinkButton } from "@/components/ui";
import { formatPaise } from "@/lib/money";

export const PLANS = [
  { name: "Free", monthly: 0, items: ["1 owner + 1 staff", "Jobs, customers, bills", "Cash and UPI payments"] },
  { name: "Starter", monthly: 49900, items: ["Up to 5 staff", "Udhaar tracking", "Custom roles"] },
  { name: "Business", monthly: 99900, items: ["Unlimited staff", "Audit log", "Priority support"] },
];

/** Yearly = 10 months of monthly price (2 months free). */
export function yearlyPaise(monthly: number) { return monthly * 10; }

export function PricingTable() {
  const [yearly, setYearly] = useState(false);
  return (
    <>
      <div role="group" aria-label="Billing period" className="mt-6 inline-flex rounded-lg border border-line bg-card p-1 text-sm">
        <button aria-pressed={!yearly} onClick={() => setYearly(false)} className={`rounded-md px-4 py-2 ${!yearly ? "bg-night text-white" : ""}`}>Monthly</button>
        <button aria-pressed={yearly} onClick={() => setYearly(true)} className={`rounded-md px-4 py-2 ${yearly ? "bg-night text-white" : ""}`}>Yearly · 2 months free</button>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className="rounded-2xl border border-line bg-card p-6">
            <h2 className="text-xl font-bold">{p.name}</h2>
            <p className="mt-2 font-heading text-3xl font-extrabold">{p.monthly === 0 ? "₹0" : formatPaise(yearly ? yearlyPaise(p.monthly) : p.monthly)}
              <span className="text-sm font-normal text-muted">{p.monthly === 0 ? "" : yearly ? " /year" : " /month"}</span></p>
            <ul className="mt-4 space-y-1 text-sm text-muted">{p.items.map((i) => <li key={i}>✓ {i}</li>)}</ul>
            <LinkButton href="/signup" className="mt-6 w-full">{p.monthly === 0 ? "Start free" : `Choose ${p.name}`}</LinkButton>
          </div>
        ))}
      </div>
    </>
  );
}
