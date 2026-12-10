import type { Metadata } from "next";
import { H, Legal } from "@/components/marketing/Legal";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };
export default function Privacy() {
  return (
    <Legal title="Privacy Policy" updated="10 December 2026">
      <p className="m-0">This page explains what Garage OS stores and why, in plain words.</p>
      <H>What we store</H>
      <p className="m-0">Your email, garage name and phone, and the records you add: jobs, bills, customers, vehicles, parts and udhaar.</p>
      <H>Why we store it</H>
      <p className="m-0">To run your garage account, send you bills and your daily summary, and keep backups so you do not lose your work.</p>
      <H>Who can see it</H>
      <p className="m-0">Only people you invite, and only what their role allows. Mechanics do not see prices or customer phone numbers unless you allow it.</p>
      <H>Your choices</H>
      <p className="m-0">You can export your data or ask us to delete your account. Your mobile number is optional and is used only for WhatsApp help and summaries.</p>
      <H>Contact</H>
      <p className="m-0">For any privacy request, talk to us on WhatsApp from the footer of this site.</p>
    </Legal>
  );
}
