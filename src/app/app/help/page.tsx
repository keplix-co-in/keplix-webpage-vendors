"use client";
import { useState } from "react";
import { useMe } from "@/hooks/useMe";
import { can } from "@/lib/permissions";
import { Card, PageHeader } from "@/components/ui";

/** Help (AppHelp board). Articles depend on role: mechanics see shop-floor help, others see desk help. */
const OWNER = [
  { t: "Make a job card in 30 seconds", b: "Tap New job, type the plate, pick the customer, write the complaint and save. Parts and labour can be added later." },
  { t: "Send an estimate on WhatsApp", b: "Open the job, add lines, then tap Send estimate. The customer gets a link and can approve from their phone." },
  { t: "Make a GST bill with UPI QR", b: "When the job is ready, tap Make bill. The bill carries a UPI QR so the customer can pay on the spot." },
  { t: "Add udhaar and send a reminder", b: "An unpaid bill shows under Udhaar. Tap Remind to send the customer a WhatsApp message with the pay link." },
];
const MECH = [
  { t: "Update work status on your job", b: "Open My jobs, pick the car and move it to the next step when your part of the work is done." },
  { t: "Add photos and a voice note", b: "On the job, tap Add photo to record damage or finished work so the desk can show the customer." },
  { t: "Ask for a part", b: "Add the part line on your job. The desk sees it and can issue it from stock." },
];

export default function HelpPage() {
  const me = useMe();
  const mech = !!me.data && !can(me.data.permissions, "jobs.view_all");
  const all = mech ? MECH : OWNER;
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const list = all.filter((a) => a.t.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <PageHeader title="How can we help?" subtitle="Short answers for the things people ask most." />
      <label htmlFor="hq" className="sr-only">Search help</label>
      <input id="hq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search help"
        className="mb-6 h-12 w-full rounded-2xl border border-line bg-white px-4 text-base focus:outline-none focus:ring-2 focus:ring-accent" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card>
          <h2 className="mb-2 text-[17px] font-[650]">Top articles</h2>
          <ul className="flex flex-col">
            {list.map((a) => (
              <li key={a.t} className="border-b border-line-soft last:border-0">
                <button type="button" aria-expanded={open === a.t} onClick={() => setOpen(open === a.t ? null : a.t)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 py-3 text-left font-semibold">
                  {a.t}<span aria-hidden className="text-muted">{open === a.t ? "−" : "+"}</span>
                </button>
                {open === a.t && <p className="pb-3 text-ink-2">{a.b}</p>}
              </li>
            ))}
            {list.length === 0 && <li className="py-6 text-center text-muted">No article matches. Try another word.</li>}
          </ul>
        </Card>
        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="mb-1 text-[17px] font-[650]">Talk to a person</h2>
            <p className="mb-3 text-sm text-muted">Mon–Sat, 9am to 7pm.</p>
            <a href="mailto:support@keplix.co.in" className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line-strong bg-white font-semibold hover:bg-paper">Contact support</a>
          </Card>
          <Card>
            <h2 className="mb-1 text-[17px] font-[650]">What is new</h2>
            <p className="text-sm text-ink-2">Search from the top bar, and a bell that shows what needs you right now.</p>
          </Card>
        </aside>
      </div>
    </>
  );
}
