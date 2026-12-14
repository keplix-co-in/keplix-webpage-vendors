"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { Loading, LinkButton } from "@/components/ui";
import { Page } from "@/components/work";

const INFO: Record<string, { name: string; does: [string, string][] }> = {
  stock: { name: "Parts and stock", does: [["Know what is on the shelf", "Part, quantity, shelf, buy and sell price, GST rate."], ["Parts go on the job and stock goes down by itself", "No more counting after every brake job."], ["Low-stock list and purchase entries", "See what to order before a customer is waiting."], ["Mechanic can ask for a part from the job", "The manager approves; the mechanic never sees prices."]] },
  purchases: { name: "Purchases and suppliers", does: [["Enter what you buy", "Supplier bills go into stock."], ["Pay suppliers", "See what you owe and to whom."]] },
  udhaar: { name: "Udhaar", does: [["Pay-later ledger", "See who owes you and for how long."], ["Reminders", "Send a polite reminder on WhatsApp."]] },
  reports: { name: "Reports", does: [["Sales, jobs, staff and stock reports", "See how the garage did."]] },
  appointments: { name: "Appointments and pickup", does: [["Calendar and booking page", "Customers book a slot."]] },
  attendance: { name: "Attendance and payroll", does: [["Attendance register and salary sheet", "Pay your team on time."]] },
};

function Body() {
  const m = useSearchParams().get("m") ?? "stock";
  const me = useMe(); const owner = me.data?.role.key === "owner";
  const mods = useQuery({ queryKey: ["settings", "modules"], queryFn: () => team2.section<Record<string, boolean>>("modules"), enabled: !!me.data });
  if (me.isLoading) return <Loading />;
  const info = INFO[m] ?? { name: "This module", does: [] as [string, string][] };
  const on = mods.data?.values[m] === true;
  return (
    <Page>
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 rounded-[20px] border border-line bg-white p-7">
        <span className="text-sm font-semibold text-ink-2">Modules / {info.name}</span>
        <h1 className="m-0 font-heading text-[24px] font-bold tracking-[-0.02em]">{info.name} is switched off</h1>
        <p className="m-0 text-[15px] text-ink-2">{on ? "It is on now. You can open it from the menu." : "Your jobs, bills and udhaar are not affected. Your data is kept."}</p>
        {info.does.length > 0 && <div className="flex flex-col gap-3"><b>What it does</b>{info.does.map(([t, d]) => <div key={t} className="flex flex-col text-sm"><b>{t}</b><span className="text-ink-2">{d}</span></div>)}</div>}
        <div className="flex flex-wrap gap-3">
          {owner ? <LinkButton href="/app/settings/modules">Turn it on in Modules</LinkButton> : <span className="text-sm text-ink-2">Only the owner can turn it on. Ask them.</span>}
          <LinkButton href="/app/today" variant="ghost">Back to Today</LinkButton>
        </div>
        <div className="rounded-xl bg-paper p-4 text-sm"><b>Who can turn it on.</b> Only the owner. A manager, mechanic or accountant cannot.<br /><b>Your data is safe.</b> Turning a module on or off never deletes anything.</div>
      </div>
    </Page>
  );
}
export default function ModuleOff() { return <Suspense fallback={<Loading />}><Body /></Suspense>; }
