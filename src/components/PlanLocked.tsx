"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { planFor, type Module } from "@/lib/plans";

/** The trial or plan is over: a strip above every page. Saved records stay open; the server refuses anything new. */
export function PlanEnded({ owner }: { owner: boolean }) {
  const tr = useT();
  return (
    <p role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-sunken px-4 py-3 text-sm">
      <b>{tr("Your free trial or plan has ended")}</b><span>{tr("Your saved records are safe and open. You cannot add new work until a plan is chosen.")}</span>
      {owner ? <Link href="/app/settings/plan" className="kx-name font-semibold underline">{tr("See plans")}</Link> : <span>{tr("Ask the owner to choose a plan.")}</span>}
    </p>
  );
}

/** A locked module. `viewOnly`: a short strip above the saved data; otherwise the whole page. Only the owner gets the Plan link. */
export function PlanLocked({ module, owner, viewOnly }: { module: Module; owner: boolean; viewOnly?: boolean }) {
  const tr = useT();
  const plan = planFor(module);
  const link = owner
    ? <Link href="/app/settings/plan" className="kx-name font-semibold underline">{tr("See plans")}</Link>
    : <span>{tr("Ask the owner to change the plan.")}</span>;
  if (viewOnly) {
    return (
      <p role="status" className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-sunken px-4 py-3 text-sm">
        <b>{tr("Not in your plan")}</b><span>{tr("You can look at old records, but not add or change them. It comes with the {a} plan.", { a: plan })}</span>{link}
      </p>
    );
  }
  return (
    <section role="status" className="flex flex-col items-center gap-3 rounded-[20px] border border-line bg-card px-6 py-14 text-center">
      <h1 className="text-2xl font-bold tracking-[-0.02em]">{tr("Not in your plan")}</h1>
      <p className="max-w-[460px] text-[15px] leading-relaxed text-ink-2">{tr("This comes with the {a} plan.", { a: plan })}</p>
      {link}
    </section>
  );
}
