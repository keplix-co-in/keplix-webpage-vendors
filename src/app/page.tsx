import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { LinkButton, PlateChip } from "@/components/ui";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://garage-os.example.com";
export const metadata: Metadata = { alternates: { canonical: "/" } };

const features = [
  ["Job cards in one tap", "Plate, complaint, assign a mechanic. Move it from received to delivered with one button."],
  ["Estimates to bills", "Add labour and parts, get approval, then Make bill. No retyping."],
  ["UPI with UTR check", "Customer pays on their phone, you confirm the UTR. Cash too."],
  ["Udhaar, always clear", "See who owes what, share a pay link on WhatsApp."],
  ["Staff with the right access", "Mechanics see only their jobs and no prices. You edit the role rules."],
  ["Works on your phone", "Five bottom tabs: Aaj, Jobs, Paise, Customers, More."],
];

export default function Home() {
  const ld = [
    { "@context": "https://schema.org", "@type": "Organization", name: "Garage OS", url: site },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Garage OS", applicationCategory: "BusinessApplication", operatingSystem: "Web, Android, iOS",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } },
  ];
  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <main>
        <section className="mx-auto max-w-5xl px-4 py-16">
          <div className="mb-4 flex gap-2"><PlateChip plate="MH12AB1234" /><PlateChip plate="KA01MN4521" /></div>
          <h1 className="max-w-2xl text-4xl font-extrabold md:text-6xl">Run your garage from your phone.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">Job cards, estimates, bills, UPI payments and udhaar. Built for workshops in India.</p>
          <div className="mt-6 flex gap-3"><LinkButton href="/signup">Start free</LinkButton><LinkButton href="/pricing" variant="ghost">See pricing</LinkButton></div>
        </section>
        <section className="mx-auto grid max-w-5xl gap-4 px-4 md:grid-cols-3" aria-label="Features">
          {features.map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-line bg-card p-5"><h2 className="text-lg font-bold">{t}</h2><p className="mt-1 text-sm text-muted">{d}</p></div>
          ))}
        </section>
      </main>
    </Shell>
  );
}
