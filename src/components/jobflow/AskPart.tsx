"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useT } from "@/lib/i18n";
import { steps } from "@/lib/steps";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, Section } from "@/components/work";

/** A mechanic asks the counter for a part. The phone screen has its own sheet; this is the desktop job card. */
export function AskPart({ jobId, onSent }: { jobId: string; onSent: () => void }) {
  const tr = useT();
  const [part, setPart] = useState("");
  const ask = useMutation({ mutationFn: () => steps.askPart(jobId, part.trim()), onSuccess: () => { setPart(""); onSent(); } });
  return (
    <Section id="ask-h" title={tr("Ask for a part")} className="gap-2.5">
      <form className="flex flex-wrap items-end gap-2.5" onSubmit={(e) => { e.preventDefault(); if (part.trim().length >= 2) ask.mutate(); }}>
        <label className="flex min-w-[220px] flex-1 flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">{tr("Which part?")}</span><input value={part} onChange={(e) => setPart(e.target.value)} placeholder={tr("Brake fluid DOT 4, 1 litre")} className={FIELD_INPUT} /></label>
        <Btn type="submit" kind="secondary" disabled={part.trim().length < 2 || ask.isPending}>{tr("Send to counter")}</Btn>
      </form>
      <ErrorNote error={ask.error} />
      {ask.isSuccess && <span role="status" className="text-sm font-semibold text-[#135c32]">{tr("Sent to the counter.")}</span>}
    </Section>
  );
}
