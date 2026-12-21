"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useMe } from "@/hooks/useMe";
import { can as hasPerm, type Permission } from "@/lib/permissions";
import { todayIST } from "@/lib/dates";
import { Crumb, Loading, NoAccess, PageHeader } from "@/components/ui";

type Who = "Owner" | "Manager" | "Accountant";
interface Card { key: string; href: string | null; name: string; desc: string; need: Permission[]; who: Who[] } // names, blurbs and roles are translated where drawn
const GROUPS: { name: string; blurb: string; cards: Card[] }[] = [
  { name: tk("Main report"), blurb: tk("The number owners ask for most."), cards: [
    { key: "profit", href: "/app/reports/profit", name: tk("Profit per job"), desc: tk("What each job really earned after parts cost and mechanic time. Only the Owner sees this."), need: ["money.view"], who: ["Owner"] },
  ] },
  { name: tk("Business"), blurb: tk("How the garage is doing and how the work is going."), cards: [
    { key: "jobs", href: "/app/reports/jobs", name: tk("Jobs & mechanics"), desc: tk("Jobs by status, jobs and days present for each mechanic, quick job against full job, and the average time a job takes."), need: ["reports.view", "jobs.view_all"], who: ["Owner", "Manager", "Accountant"] },
  ] },
  { name: tk("Money"), blurb: tk("What you sold, the GST in it, and who still owes you."), cards: [
    { key: "sales", href: "/app/reports/sales", name: tk("Sales & GST"), desc: tk("Billed and collected, labour and parts, how it was paid, top services, the GST, and this month's udhaar and expenses. Links to Export for CA / Tally."), need: ["reports.view"], who: ["Owner", "Accountant"] },
    { key: "udhaar", href: "/app/reports/udhaar", name: tk("Udhaar report"), desc: tk("Who owes you and how old each udhaar is. Start with the oldest."), need: ["reports.view", "udhaar.view"], who: ["Owner", "Manager", "Accountant"] },
    { key: "export", href: "/app/export", name: tk("Export for CA / Tally"), desc: tk("Download bills and payments as Excel or Tally files, with a GST summary, for your CA."), need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
  { name: tk("Stock"), blurb: tk("What is on your shelves and what is moving."), cards: [
    { key: "stock", href: "/app/reports/stock", name: tk("Stock report"), desc: tk("Stock value, low stock to buy, and which parts sell fast or sit on the shelf."), need: ["reports.view", "stock.edit"], who: ["Owner", "Manager", "Accountant"] },
  ] },
  { name: tk("Customers"), blurb: tk("Who comes to you and who has gone quiet."), cards: [
    { key: "customers", href: "/app/reports/customers", name: tk("Customers report"), desc: tk("New and returning customers, who has not come in six months, and your top 10 by spend."), need: ["reports.view"], who: ["Owner", "Accountant"] },
  ] },
];
const WHO_CHIP: Record<Who, string> = { Owner: "bg-ink text-paper", Manager: "bg-[#dde8fd] text-[#1d3f99]", Accountant: "bg-[#d8f3e1] text-[#135c32]" };

/** Reports home: every report grouped, with who can open each. */
export default function Reports() {
  const tr = useT();
  const me = useMe();
  const perms = me.data?.permissions;
  if (me.isLoading) return <Loading />;
  if (!hasPerm(perms, ["reports.view", "udhaar.view", "expenses.view", "cash.close", "stock.view"])) return <NoAccess need={tr("Reports")} person={me.data?.user.name} role={me.data?.role.name} />;
  const noMoney = !hasPerm(perms, "reports.view");
  const today = new Date(`${todayIST()}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3.5">
        <Crumb href="/app/today" label={tr("Back to Today")} />
        <PageHeader title={tr("Reports")} subtitle={tr("Every report in one place. Pick one to see your numbers.")} />
      </div>
      <p className="rounded-xl bg-sunken px-4 py-2.5 text-sm text-ink-2">{noMoney ? tr("You are signed in as {a}. You can open the daily reports. Money reports are for the Owner and Accountant.", { a: me.data?.role.name }) : tr("Reports are built from your bills, payments and expenses. Figures are as of {a}.", { a: today })}</p>
      {GROUPS.map((g) => (
        <section key={g.name} aria-label={tr(g.name)} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-3"><h2 className="font-sans text-[17px] font-[650]">{tr(g.name)}</h2><span className="text-[13px] text-ink-2">{tr(g.blurb)}</span></div>
          <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr))]">
            {g.cards.map((c) => {
              const can = hasPerm(perms, c.need);
              return (
                <div key={c.key} className={`flex flex-col gap-2.5 rounded-2xl border border-line bg-card p-[18px] ${can ? "" : "opacity-60"}`}>
                  <h3 className="font-sans text-base font-[650]">{tr(c.name)}</h3>
                  <p className="text-sm leading-normal text-ink-2">{tr(c.desc)}</p>
                  <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-semibold text-muted">{tr("Who can open")}</span>{c.who.map((w) => <span key={w} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${WHO_CHIP[w]}`}>{tr(w)}</span>)}</div>
                  {can && c.href ? <Link href={c.href} className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-[18px] text-[15px] font-semibold text-white hover:bg-accent-dark">{tr("Open report")}</Link>
                    : <span className="mt-auto inline-flex items-center gap-1.5 text-[13px] text-muted"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" /></svg>{tr("Not available for your role")}</span>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <span className="text-[13px] text-ink-2">{tr("Mechanics do not see reports. The Owner can change who sees what on the Roles page. Money figures are hidden by the server for roles without money access.")}</span>
    </div>
  );
}
