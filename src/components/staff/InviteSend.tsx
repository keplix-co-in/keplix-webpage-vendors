"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import { waLink } from "@/lib/moneyUi";
import { mobile10 } from "@/lib/phone";
import type { InviteResult } from "@/lib/api";
import { Button } from "@/components/ui";

// sms: gets +91 and the last 10 digits, the same normalisation as the WhatsApp link; no usable number leaves the recipient blank.
const smsTo = (p: string | null | undefined) => { const d = mobile10(p); return d ? `+91${d}` : ""; };

/**
 * After an invite is made: the owner sends the LINK (WhatsApp, SMS or copy) and tells the person the 6-digit CODE in person or on a call.
 * The code is not in the message, so a forwarded or wrongly addressed link cannot be used on its own. The person must also type their own phone number.
 */
export function InviteSend({ name, phone, invite, onClose }: { name: string; phone: string | null | undefined; invite: InviteResult; onClose: () => void }) {
  const tr = useT();
  const [note, setNote] = useState("");
  const copy = async (text: string, what: string) => { try { await navigator.clipboard.writeText(text); setNote(tr("{a} copied.", { a: what })); } catch { setNote(tr("Could not copy. Select the text and copy it yourself.")); } };
  const days = Math.max(1, Math.ceil(invite.expiresInHours / 24)); // 48h -> 2 days, 12h -> 1 day, never "0 days"
  const first = name.split(" ")[0] || name;
  return (
    <section role="dialog" aria-labelledby="inv-send-h" className="flex w-full max-w-[560px] flex-col gap-4 self-center rounded-[20px] border border-line-strong bg-card p-6 shadow-[0_1px_2px_rgba(23,20,15,.05),0_24px_48px_-16px_rgba(23,20,15,.28)]">
      <div className="flex flex-col gap-1"><h2 id="inv-send-h" className="text-[22px] font-bold">{tr("Invite for {a} is ready", { a: name })}</h2><span className="text-sm text-ink-2">{tr("Two steps. {a} needs the link and the code, and types their own mobile number.", { a: first })}</span></div>
      <div className="flex flex-col gap-2 rounded-2xl bg-sunken p-4">
        <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">{tr("Step 1 · Send the link")}</span>
        <div className="flex flex-wrap gap-2">
          <a href={waLink(phone, invite.whatsappText)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-ok px-4 text-[15px] font-semibold text-white">{tr("WhatsApp")}</a>
          <a href={`sms:${smsTo(phone)}?body=${encodeURIComponent(invite.whatsappText)}`} className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold">{tr("SMS")}</a>
          <Button variant="ghost" onClick={() => copy(invite.url, tr("Link"))}>{tr("Copy link")}</Button>
        </div>
        <span className="text-[13px] text-muted">{tr("Your phone opens with the message ready. You press send. The link works for")} {days} {days === 1 ? "day" : "days"}.</span>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-line-strong p-4">
        <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">{tr("Step 2 · Tell {a} this code", { a: first })}</span>
        <span aria-label={tr("Join code {a}", { a: invite.code.split("").join(" ") })} className="text-[34px] font-bold tabular-nums tracking-[0.18em]">{invite.code.slice(0, 3)} {invite.code.slice(3)}</span>
        <span className="text-[13px] text-muted">{tr("Say it in person or on a call. It is not in the message. After 5 wrong tries the invite cancels. This code is shown only now: make a new invite if you lose it.")}</span>
      </div>
      {note && <p role="status" className="text-sm font-semibold text-ok">{note}</p>}
      <div className="flex justify-end"><Button onClick={onClose}>{tr("Done")}</Button></div>
    </section>
  );
}
