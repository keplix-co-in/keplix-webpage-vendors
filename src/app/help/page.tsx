import type { Metadata } from "next";
import { SiteFrame } from "@/components/site/Frame";
import { HelpCentre } from "./HelpCentre";

export const metadata: Metadata = { title: "Help Centre", description: "Answers for garage owners: job cards, estimates, GST bills, UPI and dues, staff PIN login, reports and your plan.", robots: { index: true, follow: true }, alternates: { canonical: "/help" } };

export default function HelpPage() {
  return <SiteFrame><main><HelpCentre /></main></SiteFrame>;
}
