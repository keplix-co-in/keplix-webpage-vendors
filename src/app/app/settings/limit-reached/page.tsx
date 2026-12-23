"use client";
import { useT } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { LinkButton, Loading } from "@/components/ui";
import { Page } from "@/components/work";

/** Trial or plan ended: any refused new entry (402 PLAN_ENDED) lands here, whatever the person's role. Nothing is lost. */
export default function PlanEndedPage() {
  const tr = useT();
  const me = useMe(); const owner = me.data?.role.key === "owner";
  const q = useQuery({ queryKey: ["plan"], queryFn: team2.plan, enabled: owner });
  if (me.isLoading) return <Loading />;
  const paid = (q.data?.plans ?? []).filter((p) => p.key !== "free");
  return (
    <Page>
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 rounded-[20px] border border-line bg-white p-7">
        <h1 className="m-0 font-heading text-[24px] font-bold tracking-[-0.02em]">{tr("Your free trial or plan has ended")}</h1>
        <p className="m-0 text-[15px] text-ink-2">{owner ? tr("Choose a plan to add new work again.") : tr("Only the owner can choose a plan. Ask them to do it, then try again.")}</p>
        {paid.length > 0 && <div className="grid gap-3 md:grid-cols-2">{paid.map((p) => <div key={p.key} className="flex flex-col gap-1 rounded-xl border border-line p-4"><b className="text-[17px]">{tr(p.name)}</b><span className="font-semibold">{tr("{a}/mo", { a: formatPaise(p.pricePaise) })}</span><span className="text-[13px] text-ink-2">{tr(p.tag)}</span></div>)}</div>}
        <div className="rounded-xl bg-paper p-4 text-sm"><b>{tr("Nothing is lost.")}</b> {tr("Your jobs, customers, bills and dues are safe. You can still open and download them.")}</div>
        <div className="flex flex-wrap gap-3">
          {owner && <LinkButton href="/app/settings/plan">{tr("See plans")}</LinkButton>}
          <LinkButton href="/app/today" variant="ghost">{tr("Back to Today")}</LinkButton>
        </div>
      </div>
    </Page>
  );
}
