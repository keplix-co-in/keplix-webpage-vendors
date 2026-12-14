"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { teamApi } from "@/lib/team";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { Loading, PageHeader } from "@/components/ui";
import { FOOT } from "@/components/settingsKit";

interface Tile { href: string; title: string; note: string; line?: string; owner?: boolean }

/** Settings home: every settings page in one place. The owner sees all of it; a manager sees only the pages their role allows. */
export default function SettingsHome() {
  const me = useMe(); const owner = me.data?.role.key === "owner";
  const g = useQuery({ queryKey: ["garage-profile"], queryFn: teamApi.garage, enabled: owner });
  const plan = useQuery({ queryKey: ["plan"], queryFn: team2.plan, enabled: owner });
  const pay = useQuery({ queryKey: ["settings", "payment"], queryFn: () => team2.section<{ upiIds: unknown[] }>("payment"), enabled: owner });
  const can = (p: string) => !!me.data?.permissions?.includes(p);
  if (me.isLoading) return <Loading />;
  const gg = g.data;
  const tiles: Tile[] = [
    { href: "/app/settings/garage", title: "Garage profile", note: "Name, address, hours, logo.", line: gg ? `${gg.name}${gg.city ? ` · ${gg.city}` : ""}` : undefined, owner: true },
    { href: "/app/settings/invoice", title: "Invoice settings", note: "How bills look and are numbered.", line: gg ? `Series ${gg.invoicePrefix ?? "none"} · next ${String(gg.nextBillNumber ?? 1).padStart(4, "0")}` : undefined, owner: true },
    { href: "/app/settings/payment", title: "Payment settings", note: "Where customer money goes.", line: pay.data ? ((pay.data.values.upiIds?.length ?? 0) > 0 || gg?.upiId ? "UPI ID set" : "UPI ID not set") : undefined, owner: true },
    { href: "/app/settings/jobs", title: "Job settings", note: "Job numbers, statuses, check-in." },
    { href: "/app/catalogue", title: "Services & prices", note: "What you do and what you charge." },
    { href: "/app/staff", title: "Staff", note: "Who works here and what they can do." },
    { href: "/app/settings/roles", title: "Roles", note: "Who can do what.", owner: true },
    { href: "/app/settings/branches", title: "Branches", note: "More than one workshop.", owner: true },
    { href: "/app/settings/booking", title: "Online booking", note: "Your booking page and slots." },
    { href: "/app/settings/integrations", title: "Integrations", note: "What KEPLIX is connected to.", owner: true },
    { href: "/app/settings/data", title: "Data and safety", note: "Import, export, privacy, backup.", owner: true },
    { href: "/app/settings/security", title: "Security", note: "PIN rules, 2-step login, alerts.", owner: true },
    { href: "/app/settings/plan", title: "Plan and billing", note: "What you pay for.", line: plan.data ? `${plan.data.planName}${plan.data.onTrial ? ` trial · ${plan.data.trialDaysLeft} days left` : ""}` : undefined, owner: true },
    { href: "/app/settings/modules", title: "Modules", note: "Turn parts, reports and more on or off." },
    { href: "/app/audit", title: "Audit log", note: "Every change, who and when." },
    { href: "/app/settings/account", title: "My account", note: "Your login, language and alerts." },
  ];
  const show = tiles.filter((t) => (t.owner ? owner : t.href === "/app/settings/account" || owner || (t.href === "/app/settings/jobs" && can("garage.view") && can("jobs.view_all")) || (t.href === "/app/settings/modules" && can("garage.view")) || (t.href === "/app/catalogue" && (can("jobs.prices") || can("bills.view"))) || (t.href === "/app/staff" && can("staff.view")) || (t.href === "/app/audit" && can("audit.view")) || (t.href === "/app/settings/booking" && can("appointments.manage"))));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" subtitle="Everything about how your garage runs, in one place."><Link href="/app/audit" className="text-sm font-semibold underline">See what changed lately</Link></PageHeader>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {show.map((t) => <Link key={t.href} href={t.href} className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-5 no-underline hover:bg-paper"><b className="text-[17px] text-ink">{t.title}</b><span className="text-sm text-ink-2">{t.note}</span>{t.line && <span className="mt-1 text-[13px] font-semibold text-ink">{t.line}</span>}</Link>)}
      </div>
      <p className={FOOT}>Only the owner can edit settings. Every change is saved in the audit log.</p>
    </div>
  );
}
