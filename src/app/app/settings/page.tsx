"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { teamApi } from "@/lib/team";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { Loading, PageHeader } from "@/components/ui";
import { FOOT } from "@/components/settingsKit";

interface Tile { href: string; title: string; note: string; line?: string; need?: string; alt?: string }

/** Settings home: every settings page in one place. The owner sees all of it; a manager sees only the pages their role allows. */
export default function SettingsHome() {
  const me = useMe(); const owner = me.data?.role.key === "owner"; // owner only: the plan page
  const g = useQuery({ queryKey: ["garage-profile"], queryFn: teamApi.garage, enabled: !!me.data?.permissions?.includes("garage.view") });
  const plan = useQuery({ queryKey: ["plan"], queryFn: team2.plan, enabled: owner });
  const tr = useT();
  const can = (p: string) => !!me.data?.permissions?.includes(p);
  if (me.isLoading) return <Loading />;
  const gg = g.data;
  // each tile shows for whoever holds the permission it needs (the server checks again); owner holds them all
  const tiles: Tile[] = [
    { href: "/app/settings/garage", title: "Garage profile", note: "Details, tax, bill numbers, UPI and bank, branches.", line: gg ? `${gg.name}${gg.city ? ` · ${gg.city}` : ""}` : undefined, need: "garage.view" },
    { href: "/app/settings/invoice", title: "Invoice settings", note: "How bills look and print.", line: gg ? `Series ${gg.invoicePrefix ?? "none"} · next ${String(gg.nextBillNumber ?? 1).padStart(4, "0")}` : undefined, need: "garage.view" },
    { href: "/app/settings/roles", title: "Roles", note: "Who can do what.", need: "roles.manage" },
    { href: "/app/settings/booking", title: "Online booking", note: "Your booking page and slots.", need: "appointments.manage" },
    { href: "/app/settings/integrations", title: "Integrations", note: "What KEPLIX is connected to.", need: "garage.view" },
    { href: "/app/settings/data", title: "Data and safety", note: "Import, export, privacy, backup.", need: "staff.manage" },
    { href: "/app/settings/security", title: "Security", note: "PIN rules, 2-step login, alerts.", need: "staff.manage" },
    { href: "/app/settings/plan", title: "Plan and billing", note: "What you pay for.", line: plan.data ? `${plan.data.planName}${plan.data.onTrial ? ` trial · ${plan.data.trialDaysLeft} days left` : ""}` : undefined, need: "staff.manage" },
    { href: "/app/audit", title: "Audit log", note: "Every change, who and when.", need: "audit.view" },
    { href: "/app/catalogue", title: "Services & prices", note: "Your labour jobs and what you charge.", need: "jobs.prices", alt: "bills.view" },
    { href: "/app/settings/account", title: "My account", note: "Your name and language." },
  ];
  const show = tiles.filter((t) => !t.need || can(t.need) || (!!t.alt && can(t.alt)));
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Settings")} subtitle={tr("Everything about how your garage runs, in one place.")}><Link href="/app/audit" className="text-sm font-semibold underline">{tr("See what changed lately")}</Link></PageHeader>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {show.map((t) => <Link key={t.href} href={t.href} className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-5 no-underline hover:bg-paper"><b className="text-[17px] text-ink">{tr(t.title)}</b><span className="text-sm text-ink-2">{tr(t.note)}</span>{t.line && <span className="mt-1 text-[13px] font-semibold text-ink">{t.line}</span>}</Link>)}
      </div>
      <p className={FOOT}>{tr("Only the owner can edit settings. Every change is saved in the audit log.")}</p>
    </div>
  );
}
