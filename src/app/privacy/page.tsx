import type { Metadata } from "next";
import { LegalPage, Rows } from "@/components/site/Legal";
import { ADDRESS, COMPANY, PRIVACY_EMAIL } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy Policy", description: "What KEPLIX keeps about garages, their staff and their customers, why, for how long, and how to see, correct or erase it.", robots: { index: true, follow: true }, alternates: { canonical: "/privacy" } };

const privacy = <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>;

export default function Privacy() {
  return <LegalPage title="Privacy Policy" lead="What we keep, why we keep it, for how long, and what you can ask us to do." sections={[
    ["Who we are", <>
      <p>KEPLIX is run by {COMPANY}, {ADDRESS}. This policy covers the KEPLIX garage app, this website, and the links garages send to their customers. It does not cover the older Keplix booking marketplace.</p>
      <ul>
        <li><strong>Garage owners and account details:</strong> we decide how these are used, and we are responsible for them.</li>
        <li><strong>Staff and customer records a garage enters:</strong> the garage decides what to record and why. We store and handle them for the garage.</li>
      </ul></>],
    ["What we hold", <>
      <Rows rows={[
        ["Garage", "Name, phone, address, location, logo, GSTIN, opening hours, languages, UPI ID, bank account name, number and IFSC, plan and plan payments"],
        ["Owner", "Name, email or phone, date of birth"],
        ["Staff", "Name, phone, role, joining date, salary, attendance, overtime, salary payments and last active time. The PIN is stored in scrambled form, so nobody can read it"],
        ["Customer", "Name, phone, address, language, company and GSTIN if given, WhatsApp choice, the reason the garage holds the details, and notes"],
        ["Vehicle", "Number plate, make and model, chassis and engine number, odometer, papers and their expiry dates"],
        ["Work", "Complaint, photos, belongings left in the car, signature at check-in, estimates and answers, bills, payments and UTR numbers, pickup address, reviews and complaints"],
        ["Safety records", "Who changed money, prices or settings, and when"],
      ]} />
      <p>We do not ask for Aadhaar, card numbers, UPI PINs or bank passwords.</p></>],
    ["Why we use it", <><p>To run the garage&rsquo;s jobs, bills, payments, stock, staff and reports; to sign people in safely; to take payment for a plan; to fix faults; to give support; and to meet legal duties. We do not sell personal details, and we do not use them for advertising.</p></>],
    ["Services that help us", <>
      <Rows rows={[
        ["Supabase", "Database and owner sign-in"],
        ["Oracle Cloud", "Runs our server"],
        ["Backblaze", "Stores photos"],
        ["Sentry", "Error reports. We remove phone numbers, number plates, emails and link codes first"],
        ["Google", "Only if the owner signs in with Google"],
        ["OpenStreetMap", "Finds an address from the map position, only when the owner taps the location button"],
        ["WhatsApp", "Opens with a message ready. The person at the garage sends it"],
        ["Voice typing in the browser", "Only if staff use the microphone. The browser maker may process the speech on its own servers"],
      ]} />
      <p>Some of these services may handle details outside India. We also share details when the law requires it.</p></>],
    ["How long we keep it", <>
      <Rows rows={[
        ["Bills and payments", "8 years, for tax"],
        ["Customer details", "Until the garage erases them, or the garage account is deleted"],
        ["Job photos", "Until the garage asks us to remove them, or the garage account is deleted"],
        ["Record of changes", "At least 1 year"],
        ["Garage account", "30 days after the owner asks for deletion, then deleted, except records the law says must be kept"],
      ]} />
      <p>Deleting a garage does not delete the owner&rsquo;s sign-in email or phone by itself. Write to {privacy} and we will remove that too. Copies in backups are removed as the backups are replaced.</p></>],
    ["When a customer asks for erasure", <><p>The garage can erase the customer&rsquo;s name, phone, address, notes, signature and messages. Bills and jobs stay, because the garage needs them for tax. The number plate, job photos, and any buyer name or GSTIN printed on a bill stay with them.</p></>],
    ["Your rights", <>
      <p>You can ask for a copy of your details, ask for them to be corrected or erased, take back your consent, name someone to act for you if you die or cannot act, and complain.</p>
      <ul>
        <li><strong>Garage customers and staff:</strong> ask the garage first. If it does not help, write to us.</li>
        <li><strong>Garage owners:</strong> use Settings, or write to us.</li>
      </ul>
      <p>We reply within 7 days and finish within 30 days. If you are not satisfied, you can complain to the Data Protection Board of India.</p></>],
    ["How we protect it", <><p>Connections are encrypted, each role sees only what it is allowed to see, and changes to money are recorded. No system is perfectly safe. If a breach affects you, we will tell you and the Data Protection Board as the law requires.</p></>],
    ["Children", <><p>KEPLIX is for businesses. It is not meant for anyone under 18.</p></>],
    ["On your device", <><p>We keep unfinished forms, sign-in details and small settings in your browser. We do not use advertising or tracking cookies.</p></>],
    ["Contact and changes", <>
      <p>Grievance officer, {COMPANY}. Email: {privacy}. Post: {ADDRESS}.</p>
      <p>We will tell garage owners in the app before an important change to this policy.</p></>],
  ]} />;
}
