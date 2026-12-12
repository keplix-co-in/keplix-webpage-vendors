"use client";
import { Row, SEC, H2, SettingsPage, useSection } from "@/components/settingsKit";

interface V { [k: string]: boolean | Record<string, string> | undefined; needs?: Record<string, string> }
const MODS: [string, string, string][] = [
  ["jobs", "Jobs and job cards", "Job board, check-in, estimates, handover."], ["gstBills", "GST bills", "Tax invoices, receipts, credit notes."],
  ["udhaar", "Udhaar", "Pay-later ledger and reminders."], ["stock", "Parts and stock", "Register, low stock, stock count."],
  ["purchases", "Purchases and suppliers", "Purchase entries, orders, supplier payments."], ["appointments", "Appointments and pickup", "Calendar, booking page, pickup and drop."],
  ["health", "Vehicle health check", "Inspection templates and customer report."], ["reports", "Reports", "Sales, parts, expenses, monthly."],
  ["whatsapp", "WhatsApp messages", "Templates, campaigns, message log."], ["attendance", "Attendance and payroll", "Register, salary sheet, incentives."],
  ["insurance", "Insurance claims", "Claims and insurers (coming later)."], ["fleet", "Fleet accounts", "Fleet customers and statements."],
  ["reminders", "Service reminders", "Remind customers when the next service is due."], ["reviews", "Reviews", "Ask happy customers for a Google review."],
  ["campaigns", "Campaigns", "Offers to customers who are due or lapsed."], ["packages", "Packages and AMC", "Yearly service packs and visits left."],
  ["voice", "Voice notes", "Mechanics speak, the job card writes it down."], ["export", "Accountant export", "Tally and Excel files for your CA."],
  ["branches", "Multi-branch", "Branch-wise numbers and an owner view across all."],
];
const NAME: Record<string, string> = Object.fromEntries(MODS.map(([k, n]) => [k, n]));

/** Modules: switch features on or off. A module that needs another one is locked while that one is off. */
export default function Modules() {
  const s = useSection<V>("modules"); const { v, set, canEdit } = s;
  const needs = (v.needs ?? {}) as Record<string, string>;
  const on = (k: string) => v[k] === true;
  const count = MODS.filter(([k]) => on(k) && k !== "insurance").length;
  return (
    <SettingsPage s={s} title="Modules" subtitle="Switch on only what your garage uses. Less clutter for your staff." need="View modules" foot="Some modules need another one. A module that needs something switched off shows “Needs …” and its switch is locked. Turning a module off keeps your data.">
      <div className="flex gap-4 text-sm font-semibold"><span>{count} on</span><span>{MODS.length - count} off</span></div>
      <section className={SEC}><h2 className={H2}>Your modules</h2>
        {MODS.map(([k, n, d]) => { const need = needs[k]; const locked = !!need && !on(need);
          return <Row key={k} title={n} note={`${d}${need ? ` Needs ${NAME[need] ?? need}.` : ""}${locked ? " Switch that on first." : ""}`} on={on(k)} disabled={!canEdit || locked || (on(k) && Object.entries(needs).some(([m, nd]) => nd === k && on(m)))} onChange={(x) => set(k, x as never)} />; })}
      </section>
    </SettingsPage>
  );
}
