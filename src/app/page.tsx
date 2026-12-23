import type { Metadata } from "next";
import { SiteFrame } from "@/components/site/Frame";
import { Home } from "@/components/site/Home";
import { ADDRESS, COMPANY, SITE, SITE_PLANS, SUPPORT_EMAIL } from "@/lib/site";

const title = "KEPLIX: garage software for job cards, GST bills and UPI";
const description = "Run your garage from your phone: job cards, estimates customers approve on WhatsApp, GST bills, UPI payments and dues. English and Hindi. 30 days free.";
export const metadata: Metadata = {
  title: { absolute: title }, description, robots: { index: true, follow: true }, alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "KEPLIX", title, description, url: "/" },
};

const LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE}/#company`, name: "KEPLIX", legalName: COMPANY, url: SITE, logo: `${SITE}/keplix-logo.png`, email: SUPPORT_EMAIL, address: { "@type": "PostalAddress", streetAddress: ADDRESS.replace(/, Delhi 110031$/, ""), addressLocality: "Delhi", postalCode: "110031", addressCountry: "IN" } },
    { "@type": "WebSite", "@id": `${SITE}/#site`, name: "KEPLIX", url: SITE, publisher: { "@id": `${SITE}/#company` } },
    { "@type": "SoftwareApplication", name: "KEPLIX", applicationCategory: "BusinessApplication", operatingSystem: "Web", description, publisher: { "@id": `${SITE}/#company` }, offers: SITE_PLANS.map((p) => ({ "@type": "Offer", name: p.name, price: p.rupees, priceCurrency: "INR" })) },
  ],
};

export default function HomePage() {
  return <SiteFrame home><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LD).replace(/</g, "\\u003c") }} /><Home /></SiteFrame>;
}
