import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { Features, Hero, Replaces, Steps } from "@/components/marketing/HomeTop";
import { HOME_FAQS, HindiBand, HomeFaq, HomePlans, Roles, Shops, UpiSection } from "@/components/marketing/HomeBottom";
import { NightCta } from "@/components/marketing/NightCta";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://garage-os.example.com";
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const ld = [
    { "@context": "https://schema.org", "@type": "Organization", name: "Garage OS", url: site },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Garage OS", applicationCategory: "BusinessApplication", operatingSystem: "Web, Android, iOS",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: HOME_FAQS.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) },
  ];
  return (
    <Shell active="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <main>
        <Hero />
        <Replaces />
        <Steps />
        <Features />
        <Roles />
        <UpiSection />
        <Shops />
        <HomePlans />
        <HindiBand />
        <HomeFaq />
        <NightCta title="Garage ka poora hisaab, ek jagah." body="Start with one job card today. If it doesn’t save you time in a week, you’ve lost nothing." />
      </main>
    </Shell>
  );
}
