"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useT } from "@/lib/i18n";
import { steps, waLink } from "@/lib/steps";
import { ErrorNote } from "@/components/ui";
import { Btn, btnClass } from "@/components/work";
import { Ico, ICON } from "@/components/steps";

/**
 * WhatsApp the estimate with its approval link. The server has to mark it sent first, or the link does not open.
 * Only the owner or manager may do that; anyone else gets a plain message asking for a YES.
 */
export function SendEstimate({ jobId, hasNew, label, phone, text, onSent }: { jobId: string; hasNew: boolean; label: string; phone?: string | null; text: string; onSent: () => void }) {
  const tr = useT();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["estimate", jobId], queryFn: () => steps.estimate(jobId) });
  const est = q.data?.estimate;
  const reload = () => { onSent(); void qc.invalidateQueries({ queryKey: ["estimate", jobId] }); };
  const send = useMutation({
    mutationFn: async (w: Window | null) => {
      try {
        let token: string | undefined = est?.status === "sent" ? est.shareToken : undefined;
        if (!token) {
          if (est && est.status !== "draft") await steps.newEstimateVersion(jobId);
          token = (await steps.sendEstimate(jobId)).estimate.shareToken;
        }
        const url = waLink(phone, `${text} Please see it and say yes or no here: ${window.location.origin}/e/${token}`);
        if (w) w.location.href = url; else window.location.assign(url);
      } catch (e) { w?.close(); throw e; }
    },
    onSettled: reload,
  });
  const change = useMutation({ mutationFn: () => steps.newEstimateVersion(jobId), onSettled: reload });

  if (q.isLoading) return null;
  if (!q.data?.can?.send) {
    return hasNew ? <a className={btnClass("secondary")} target="_blank" rel="noreferrer" href={waLink(phone, `${text} Please reply YES to approve.`)}><Ico d={ICON.send} />{label}</a> : null;
  }
  const sent = est?.status === "sent";
  return (
    <>
      {/* the window is opened inside the click, before the server call, so the popup blocker lets it through */}
      {(hasNew || sent) && <Btn kind="secondary" type="button" disabled={send.isPending} onClick={() => send.mutate(window.open("about:blank", "_blank"))}><Ico d={ICON.send} />{sent ? tr("Send the link again") : label}</Btn>}
      {sent && <Btn kind="secondary" type="button" disabled={change.isPending} onClick={() => change.mutate()}>{tr("Change the estimate")}</Btn>}
      {sent && <span role="status" className="w-full text-[13px] font-semibold text-[#7a4b05]">{tr("Sent. Waiting for the customer's answer.")}</span>}
      <ErrorNote error={send.error ?? change.error} />
    </>
  );
}
