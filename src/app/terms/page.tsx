import type { Metadata } from "next";
import { H, Legal } from "@/components/marketing/Legal";

export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };
export default function Terms() {
  return (
    <Legal title="Terms of use" updated="10 December 2026">
      <p className="m-0">These terms cover your use of Garage OS. By creating an account you agree to them.</p>
      <H>Your account</H>
      <p className="m-0">You are responsible for the people you invite and for keeping your password and staff PINs private. Give each person only the role they need.</p>
      <H>Your data</H>
      <p className="m-0">Your bills, customers and udhaar records belong to your garage. You can export them any time. We do not sell them.</p>
      <H>Payments</H>
      <p className="m-0">Customer UPI payments go straight to your own UPI ID. Garage OS does not hold that money. Plan prices are shown without GST and 18% GST is added when you pay.</p>
      <H>Free trial and plans</H>
      <p className="m-0">Every new garage gets a 30-day Business trial with no card. After that you can stay on Free or pick a paid plan.</p>
      <H>Using the service</H>
      <p className="m-0">Do not misuse Garage OS, try to reach other garages&apos; data, or use it for anything unlawful. We may suspend an account that does.</p>
      <H>Contact</H>
      <p className="m-0">Questions about these terms? Talk to us on WhatsApp from the footer of this site.</p>
    </Legal>
  );
}
