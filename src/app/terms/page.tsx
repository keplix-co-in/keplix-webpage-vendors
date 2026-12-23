import type { Metadata } from "next";
import { LegalPage, Rows } from "@/components/site/Legal";
import { ADDRESS, COMPANY, PRIVACY_EMAIL, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of Use", description: "The terms for garages that use KEPLIX: plans, payment by UPI, refunds, your data, and closing your account.", robots: { index: true, follow: true }, alternates: { canonical: "/terms" } };

const support = <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;
const privacy = <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>;

export default function Terms() {
  return <LegalPage title="Terms of Use" lead="These are the terms for garages that use KEPLIX. By opening an account you agree to them." sections={[
    ["The agreement", <><p>These terms are between {COMPANY} (&ldquo;Keplix&rdquo;, &ldquo;we&rdquo;) and the garage that opens an account (&ldquo;you&rdquo;). The person who signs up confirms that they are at least 18 and may act for the garage.</p></>],
    ["What KEPLIX does", <><p>KEPLIX is software for running a garage: jobs, estimates, bills, payments, stock, staff and reports. We do not repair vehicles, and we are not part of the deal between you and your customer.</p></>],
    ["Plans and price", <>
      <Rows rows={[
        ["Free trial, 30 days", "Everything in Workshop Pro, once for each garage. We do not ask for payment"],
        ["Workshop Starter, ₹999 a month plus GST", "Job cards, estimates, appointments, customers, bills, payments, dues, expenses and staff attendance. Up to 5 staff logins besides the owner"],
        ["Workshop Pro, ₹2,499 a month plus GST", "Everything in Workshop Starter, and stock, purchases, suppliers, service reminders, reviews, complaints, salary and reports. No limit on staff logins"],
      ]} />
      <p>Neither plan has a limit on job cards. The free trial does not turn into a paid plan by itself.</p>
      <p>We will tell you at least 30 days before a price goes up. A month you have already paid for keeps its price.</p></>],
    ["Paying for a plan and refunds", <>
      <ul>
        <li>You pay for a plan in advance, one month at a time, by UPI. We never take money automatically, and a plan does not renew by itself.</li>
        <li>After paying, you send us the UTR number. We check that the money has arrived and then confirm the plan. If it has not arrived, the plan is not given or is taken back.</li>
        <li>If you ask within 7 days of paying, we refund that payment in full. After 7 days we do not refund part of a month.</li>
        <li>If you paid twice by mistake, we always refund the extra payment.</li>
        <li>To ask for a refund, write to {support} with the UTR number.</li>
      </ul></>],
    ["When the trial or a plan ends", <><p>You can still open and download the records you saved. You cannot add new work until you choose a plan. Nothing is deleted because a trial or plan ended.</p></>],
    ["What we ask of you", <><ul>
      <li>Give correct details, and keep logins and PINs private. Each person uses their own login.</li>
      <li>Remove staff who leave.</li>
      <li>Collect customer and staff details lawfully, tell people why, and answer their requests.</li>
      <li>Check every estimate, bill, tax rate and GSTIN before you use it. KEPLIX helps with the arithmetic. It is not a tax adviser.</li>
      <li>Send WhatsApp messages only to people who agreed to get them.</li>
    </ul></>],
    ["What is not allowed", <><p>You may not use KEPLIX to break the law, enter another person&rsquo;s details without a right to, try to see another garage&rsquo;s data, attack or copy the service, or make false bills.</p></>],
    ["Payments from your customers", <><p>Your customers&rsquo; money goes straight to you. We do not hold it and take no share of it. Check your own bank before you mark a payment as received.</p></>],
    ["Your data", <>
      <p>You own the records you enter. For your customers&rsquo; and staff&rsquo;s details, you decide what is recorded and why, and we handle it for you. We will:</p>
      <ul>
        <li>use it only to run, protect and support the service, and as the law requires;</li>
        <li>keep it private and protected, and let only people who need it see it;</li>
        <li>use only the service providers named in our <a href="/privacy">Privacy Policy</a>, and stay responsible for the work we give them;</li>
        <li>tell you without delay if we learn of a breach that affects your data;</li>
        <li>help you answer people who ask to see, correct or erase their details;</li>
        <li>delete it when your account is deleted, except what the law says must be kept.</li>
      </ul></>],
    ["Keeping KEPLIX running", <><p>We work to keep KEPLIX running, but we cannot promise that it will never stop or have a fault. You must keep your own copy of records the law asks you to hold.</p></>],
    ["Closing an account", <>
      <p>The owner can ask for deletion in Settings and can cancel the request within 30 days. After that the garage&rsquo;s records are deleted, except those the law says must be kept.</p>
      <p>We may suspend an account that breaks these terms. We will tell you first where we can, and give you a fair chance to put it right and to take a copy of your records.</p></>],
    ["Responsibility", <>
      <p>We are not responsible for repairs, for deals between you and your customers, or for tax worked out from wrong details. We are not responsible for indirect loss, such as lost profit.</p>
      <p>If we are responsible for a loss, the most we will pay in total is what you paid us for KEPLIX in the 12 months before it happened.</p>
      <p>Nothing in these terms removes a right or a responsibility that the law does not allow to be removed.</p></>],
    ["Law and disputes", <><p>Indian law applies. Write to us first, and we will try to settle it with you. If we cannot, the courts in Delhi will hear the dispute.</p></>],
    ["Changes and contact", <>
      <p>We will tell garage owners in the app at least 30 days before an important change to these terms, unless the law needs it sooner. If you do not agree, you can close your account.</p>
      <p>Help and refunds: {support}. Privacy: {privacy}. Post: {COMPANY}, {ADDRESS}.</p></>],
  ]} />;
}
