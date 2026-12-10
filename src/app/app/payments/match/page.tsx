"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ALink, Chip, FIELD_TEXTAREA, FOOT_NOTE, NoAccess, Page, Section, TitleBlock, btnClass } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { billNo } from "@/lib/moneyUi";

/** Paste the UTRs from your bank statement; see which ones match a payment waiting for a check. */
export default function MatchStatement() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const [text, setText] = useState("");
  const utrs = [...new Set(text.split(/[\s,;]+/).filter((x) => /^\d{12}$/.test(x)))];
  const run = useMutation({ mutationFn: () => api.matchUtrs(utrs) });
  const confirm = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["payments"] }); void qc.invalidateQueries({ queryKey: ["bills"] }); run.mutate(); } });
  if (!can("payments.view")) return <Page><NoAccess need="View payments" role={me?.role.name} person={me?.user.name} /></Page>;
  return (
    <Page>
      <TitleBlock title="Match bank statement" subtitle="Paste the UTR numbers from your bank statement. We show which ones match a payment waiting for your check."><ALink href="/app/payments">All payments</ALink></TitleBlock>
      <Section id="m-h" title="UTR numbers from the bank">
        <label htmlFor="m-utrs" className="text-[13px] font-semibold text-ink-2">One per line, 12 digits each</label>
        <textarea id="m-utrs" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="412345670281" className={`${FIELD_TEXTAREA} font-mono`} />
        <div className="flex items-center gap-3"><button type="button" className={btnClass("primary")} disabled={utrs.length === 0 || run.isPending} onClick={() => run.mutate()}>Match {utrs.length || ""} UTR{utrs.length === 1 ? "" : "s"}</button><span className={FOOT_NOTE}>Numbers that are not 12 digits are ignored.</span></div>
        <ErrorNote error={run.error ?? confirm.error} />
      </Section>
      {run.data && (
        <Section id="r-h" title="Result">
          <ul className="m-0 flex list-none flex-col p-0">
            {run.data.map((r) => (
              <li key={r.utr} className="flex flex-wrap items-center gap-3 border-t border-[#f0ece4] py-2.5 first:border-t-0">
                <span className="font-mono text-sm font-semibold">{r.utr}</span>
                {r.found ? <>
                  <span className="text-sm">{r.bill ? `${billNo(r.bill.number)} · ${r.bill.customer?.name ?? ""}` : ""} · {formatPaise(r.amountPaise)}</span>
                  <Chip tone={r.status === "confirmed" ? "done" : r.status === "pending" ? "estimate" : "bad"}>{r.status === "pending" ? "Needs check" : r.status === "confirmed" ? "Already confirmed" : "Rejected"}</Chip>
                  {r.status === "pending" && can("payments.confirm") && <button type="button" className={btnClass("small")} onClick={() => confirm.mutate(r.paymentId!)}>Confirm UTR</button>}
                </> : <><span className="text-sm text-ink-2">No payment with this number</span><Chip tone="received">Not found</Chip></>}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </Page>
  );
}
