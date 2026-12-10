import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { PricingTable } from "@/components/marketing/PricingTable";

export const metadata: Metadata = { title: "Pricing", description: "Garage OS plans: Free, Starter at ₹499 and Business at ₹999 per month. Pay yearly and get 2 months free.", alternates: { canonical: "/pricing" } };

export default function Pricing() {
  return (
    <Shell>
      <main className="mx-auto max-w-5xl px-4 py-12">
        <h1 className="text-4xl font-extrabold">Simple pricing</h1>
        <p className="mt-2 text-muted">Start free. Upgrade when your garage grows.</p>
        <PricingTable />
      </main>
    </Shell>
  );
}
