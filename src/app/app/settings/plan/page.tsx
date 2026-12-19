"use client";
import { useT } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { Crumb, ErrorState, Loading, NoAccess, PageHeader } from "@/components/ui";
import { FOOT, H2, SEC, SUB } from "@/components/settingsKit";

/** Plan and billing: current plan, trial, usage, plan list. Owner only. Paying by UPI opens once the KEPLIX UPI ID is set. */
export default function PlanBilling() {
  const tr = useT();
  const me = useMe(); const owner = me.data?.role.key === "owner";
  const q = useQuery({ queryKey: ["plan"], queryFn: team2.plan, enabled: owner });
  if (me.isLoading) return <Loading />;
  if (!owner) return <NoAccess need={tr("View plan and billing")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what={tr("plan and billing")} error={q.error} onRetry={() => q.refetch()} />;
  const p = q.data; const u = p.usage;
  const bar = (used: number, inc: number | null) => <span className="h-2 w-full overflow-hidden rounded-full bg-chip"><span className="block h-full bg-ink" style={{ width: `${inc ? Math.min(100, Math.round((used / inc) * 100)) : 8}%` }} /></span>;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings" label={tr("Settings")} />
      <PageHeader title={tr("Plan and billing")} subtitle={tr("Your KEPLIX plan, what you have used, and how to pay.")} />
      <section className={SEC}><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-col"><span className="font-heading text-[26px] font-bold">{p.planName}</span><span className="text-sm text-ink-2">{p.onTrial ? tr("Trial · {a} days left. No card needed. Nothing is charged unless you pay.", { a: p.trialDaysLeft }) : tr("Your plan is active.")}</span></div>{p.onTrial && <span className="rounded-full bg-[#fdf0c8] px-3 py-1 text-sm font-semibold text-[#7a4b05]">{tr("Trial")}</span>}</div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold">{tr("Logins")}</span><b>{tr("{a} of {b}", { a: u.logins, b: u.loginsIncluded })}</b>{bar(u.logins, u.loginsIncluded)}<span className={FOOT}>{tr("Each extra login is ₹99 a month.")}</span></div>
          <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold">{tr("WhatsApp messages")}</span><b>{tr("{a} of {b}", { a: u.messagesUsed, b: u.messagesIncluded })}</b>{bar(u.messagesUsed, u.messagesIncluded || null)}</div>
          <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold">{tr("Job cards this month")}</span><b>{u.jobsThisMonth}{u.jobsIncluded ? ` of ${u.jobsIncluded}` : tr(", unlimited")}</b>{bar(u.jobsThisMonth, u.jobsIncluded)}</div></div></section>
      <section className={SEC}><h2 className={H2}>{tr("Plans")}</h2><p className={SUB}>{tr("GST extra on all plans.")}</p>
        <div className="grid gap-4 md:grid-cols-3">{p.plans.map((x) => <div key={x.key} className={`flex flex-col gap-1 rounded-xl border p-4 ${x.key === p.plan ? "border-ink" : "border-line"}`}><b className="text-[17px]">{x.name}</b><span className="text-[13px] text-ink-2">{x.tag}</span><span className="font-heading text-[24px] font-bold">{x.pricePaise ? `${formatPaise(x.pricePaise)}/mo` : tr("Free")}</span><span className="text-[13px]">{x.jobs ? tr("{a} job cards a month", { a: x.jobs }) : tr("Unlimited job cards")} · {x.logins} {x.logins === 1 ? "login" : "logins"}</span>{x.key === p.plan && <span className="text-[13px] font-semibold">{tr("Your plan")}</span>}</div>)}</div></section>
      <section className={SEC}><h2 className={H2}>{tr("Pay by UPI")}</h2><p className={SUB}>{tr("Scan, pay, then type the UTR. We confirm it and extend your plan.")}</p><span className="text-sm text-ink-2">{tr("Paying inside the app opens soon. Until then, contact support from Help and we will send you the details.")}</span></section>
      <section className={SEC}><h2 className={H2}>{tr("Subscription invoices")}</h2><p className={SUB}>{tr("GST invoices for what you pay KEPLIX. Use them to claim input credit.")}</p>
        {p.invoices.length === 0 ? <><span className="text-sm">{tr("No invoices yet.")} {p.onTrial ? tr("You are still on the free trial.") : ""}</span><span className={FOOT}>{tr("Your first invoice appears the day you pay. Add your GSTIN in Garage profile so it is printed on it.")}</span></> : null}</section>
    </div>
  );
}
