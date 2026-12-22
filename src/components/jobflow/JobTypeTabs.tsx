"use client";
import { useT } from "@/lib/i18n";
import Link from "next/link";
import { useCan } from "@/hooks/useMe";

/** Full-job / Quick-job switch, shared with the quick job page. */
export function JobTypeTabs({ quick }: { quick: boolean }) {
  const tr = useT();
  const can = useCan();
  if (!can("bills.create")) return null; // a quick job is a bill, so there is nothing to switch to
  const cls = (on: boolean) => `inline-flex min-h-9 max-md:min-h-11 items-center rounded-full px-[18px] text-sm font-[650] no-underline ${on ? "bg-accent text-white" : "bg-transparent text-ink"}`;
  return (
    <div role="tablist" aria-label={tr("Job type")} className="inline-flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
      {quick ? <Link role="tab" aria-selected={false} href="/app/jobs/new" className={cls(false)}>{tr("Full job")}</Link> : <span role="tab" aria-selected className={cls(true)}>{tr("Full job")}</span>}
      {quick ? <span role="tab" aria-selected className={cls(true)}>{tr("Quick job")}</span> : <Link role="tab" aria-selected={false} href="/app/jobs/quick" className={cls(false)}>{tr("Quick job")}</Link>}
    </div>
  );
}
