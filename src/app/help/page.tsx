import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { HelpCentre } from "./HelpCentre";

export const metadata: Metadata = { title: "Help Centre", description: "Answers for garage owners: job cards, estimates, GST bills, UPI and udhaar, staff PIN login, reports and your plan.", alternates: { canonical: "/help" } };

export default function HelpPage() {
  return <Shell><main><HelpCentre /></main></Shell>;
}
