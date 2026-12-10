import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { PricingTable } from "@/components/marketing/PricingTable";
import { PricingSections, PRICING_FAQS } from "@/components/marketing/PricingSections";
import { NightCta } from "@/components/marketing/NightCta";

export const metadata: Metadata = { title: "Pricing", description: "Garage OS plans: Free, Starter at ₹499 and Business at ₹999 per month. Pay yearly and get 2 months free.", alternates: { canonical: "/pricing" } };

export default function Pricing() {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: PRICING_FAQS.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) };
  return (
    <Shell active="pricing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <main>
        <PricingTable />
        <PricingSections />
        <NightCta size="48" title="Try Business free for 30 days." body="No card. Set up in 2 minutes. If it is not for you, move to Free and keep your data." />
      </main>
    </Shell>
  );
}
