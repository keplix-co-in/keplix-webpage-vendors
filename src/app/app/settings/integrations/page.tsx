"use client";
import Link from "next/link";
import { Field, Input } from "@/components/ui";
import { H2, Row, SEC, SettingsPage, useSection } from "@/components/settingsKit";

interface V { reviewLink: string; smsFallback: boolean }
const Card = ({ name, status, tone, children }: { name: string; status: string; tone: "ok" | "todo" | "off"; children: React.ReactNode }) => <section className={SEC}><div className="flex items-center justify-between"><h2 className={H2}>{name}</h2><span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${tone === "ok" ? "bg-[#d8f3e1] text-[#135c32]" : tone === "todo" ? "bg-[#fdf0c8] text-[#7a4b05]" : "bg-chip text-ink-2"}`}>{status}</span></div>{children}</section>;

/** Integrations: what KEPLIX is connected to. Review link and SMS fallback are saved; the rest link to their own pages. */
export default function Integrations() {
  const s = useSection<V>("integrations"); const { v, set, canEdit } = s;
  return (
    <SettingsPage s={s} title="Integrations" subtitle="What KEPLIX is connected to, and what each connection does." need="View integrations" foot="Only the owner can connect or disconnect. Messages sent from WhatsApp use your plan quota. See Plan and billing.">
      <div className="grid gap-5 md:grid-cols-2">
        <Card name="Excel export" status="Ready" tone="ok"><span className="text-sm text-ink-2">Download bills, customers and stock as a sheet.</span><Link href="/app/reports" className="w-fit text-sm font-semibold underline">Open reports and exports</Link></Card>
        <Card name="Tally export" status="Ready" tone="ok"><span className="text-sm text-ink-2">Send bills and receipts to your accountant in Tally format.</span><Link href="/app/reports" className="w-fit text-sm font-semibold underline">Open accountant export</Link></Card>
        <Card name="Google review link" status={v.reviewLink ? "Set" : "Not set"} tone={v.reviewLink ? "ok" : "todo"}><span className="text-sm text-ink-2">Customers get this link after a paid job.</span><Field label="Link"><Input value={v.reviewLink} disabled={!canEdit} placeholder="https://g.page/r/…" onChange={(e) => set("reviewLink", e.target.value.slice(0, 300))} /></Field></Card>
        <Card name="WhatsApp" status="Needs setup" tone="todo"><span className="text-sm text-ink-2">Estimates, bills and status updates from your own WhatsApp number.</span><Link href="/app/messages" className="w-fit text-sm font-semibold underline">Set up WhatsApp</Link></Card>
        <Card name="SMS fallback" status={v.smsFallback ? "On" : "Off"} tone={v.smsFallback ? "ok" : "off"}><span className="text-sm text-ink-2">If WhatsApp fails, send a short SMS. Costs extra per message.</span><Row title="Send SMS when WhatsApp fails" on={v.smsFallback} disabled={!canEdit} onChange={(x) => set("smsFallback", x)} /></Card>
        <Card name="Razorpay or card gateway" status="Not needed" tone="off"><span className="text-sm text-ink-2">Not used. Customers pay straight to your UPI ID, so there is no gateway fee and no waiting for settlement.</span><span className="text-[13px] text-muted">KEPLIX takes ₹0 from UPI payments.</span><Link href="/app/settings/garage" className="w-fit text-sm font-semibold underline">UPI and bank: Garage profile</Link></Card>
      </div>
    </SettingsPage>
  );
}
