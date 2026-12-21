"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { Loading, NoAccess } from "@/components/ui";
import { LinkButton } from "@/components/ui";
import { Page } from "@/components/work";

/** Plan limit reached (board "Plan limit reached"): shown when the Free plan's job cards for the month are used up. Nothing is lost. */
export default function LimitReached() {
  const tr = useT();
  const me = useMe(); const owner = me.data?.role.key === "owner";
  const q = useQuery({ queryKey: ["plan"], queryFn: team2.plan, enabled: owner });
  if (me.isLoading) return <Loading />;
  const used = q.data?.usage.jobsThisMonth; const inc = q.data?.usage.jobsIncluded ?? 40;
  const paid = (q.data?.plans ?? []).filter((p) => p.key !== "free");
  if (me.data && !owner && !me.data.permissions.includes("jobs.create")) return <NoAccess need={tr("See the plan limit")} person={me.data.user.name} role={me.data.role.name} />;
  return (
    <Page>
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 rounded-[20px] border border-line bg-white p-7">
        <h1 className="m-0 font-heading text-[24px] font-bold tracking-[-0.02em]">{tr("You have used {a} of {b} job cards this month", { a: used ?? inc, b: inc })}</h1>
        <p className="m-0 text-[15px] text-ink-2">{tr("The Free plan includes {a} job cards a month. The count starts again next month. To keep adding cars today, move to a paid plan.", { a: inc })}</p>
        <div className="grid gap-3 md:grid-cols-2">{paid.map((p) => <div key={p.key} className="flex flex-col gap-1 rounded-xl border border-line p-4"><b className="text-[17px]">{p.name}</b><span className="font-semibold">{tr("{a}/mo", { a: formatPaise(p.pricePaise) })}</span><span className="text-[13px] text-ink-2">{tr(p.tag)}</span><span className="text-[13px] text-ink-2">{p.jobs ? tr("{a} job cards", { a: p.jobs }) : tr("Unlimited job cards")} · {p.logins === null ? tr("Unlimited staff logins") : tr("{a} staff logins", { a: p.logins })}</span></div>)}</div>
        <div className="rounded-xl bg-paper p-4 text-sm"><b>{tr("Nothing is lost.")}</b> {tr("Your customers, bills and udhaar stay safe and open. You can still view and edit existing jobs, take payments and send bills. Only new job cards are paused. GST extra on paid plans.")}</div>
        <div className="flex flex-wrap gap-3">
          {owner ? <><LinkButton href="/app/settings/plan">{tr("Upgrade your plan")}</LinkButton><LinkButton href="/app/settings/plan" variant="ghost">{tr("Compare plans")}</LinkButton><LinkButton href="/app/jobs" variant="ghost">{tr("Not now")}</LinkButton></>
            : <><span className="text-sm text-ink-2">{tr("Only the owner, {a}can change the plan. Ask them to upgrade.", { a: "" })}</span><LinkButton href="/app/jobs" variant="ghost">{tr("Back to jobs")}</LinkButton></>}
        </div>
        <Link href="/app/jobs" className="text-sm font-semibold underline">{tr("Jobs board")}</Link>
      </div>
    </Page>
  );
}
