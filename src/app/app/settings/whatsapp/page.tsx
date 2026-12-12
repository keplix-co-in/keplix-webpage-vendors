"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiC } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { Btn, NoAccess, Page, TitleBlock } from "@/components/work";
import { Back, Card, Note, Pill } from "@/components/work/crm";

const OPTIONS = [
  { key: "own", name: "Use my own WhatsApp", desc: "Keplix opens WhatsApp on your phone with the message ready. You tap send.", cost: "Free. No limit.", best: "Good for starting. Nothing is automatic.", steps: [["Nothing to set up", "WhatsApp on this phone is used as it is."], ["Open a job and press Send estimate", "WhatsApp opens with the message and link filled in."], ["Tap send", "You send it from your own number, like any chat."]] },
  { key: "keplix", name: "Keplix number", desc: "Messages go out by themselves from a business number we set up and keep approved for you.", cost: "Planned. Price will be shown before you switch it on.", best: "For reminders and updates that run on their own. Not available yet.", steps: [["Confirm your garage name", "Your garage name is shown to customers on every message."], ["We register the number", "Keplix sets up the business number with WhatsApp."], ["Templates get approved", "Estimate, bill and reminder messages are approved by WhatsApp."], ["Send a test message", "Check it reaches your own phone."]] },
  { key: "api", name: "My own WhatsApp Business API number", desc: "Connect a number you already have with Meta. Messages show your own business name and number.", cost: "Meta bills you for messages. Not available yet.", best: "For garages that already use the API. Needs a Meta business account.", steps: [["Log in with Meta", "Use the Facebook account that owns your business."], ["Choose your WhatsApp Business number", "It must not be in use on a normal phone WhatsApp."], ["Copy your templates to your account", "Keplix submits them for approval under your name."], ["Send a test message", "Check it reaches your own phone."]] },
];

/** Connect WhatsApp: pick how messages are sent. The automatic sending service is off; Own WhatsApp (click-to-send) works today. */
export default function WhatsAppSetupPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("appointments.manage");
  const q = useQuery({ queryKey: ["crm", "whatsapp"], queryFn: apiC.whatsapp, enabled: allowed });
  const [pick, setPick] = useState<string | null>(null); const [saved, setSaved] = useState(false);
  const save = useMutation({ mutationFn: (m: string) => apiC.saveWhatsapp(m), onSuccess: () => { setSaved(true); void qc.invalidateQueries({ queryKey: ["crm"] }); } });
  if (!allowed) return <Page><NoAccess need="See WhatsApp setup" role={me?.role.name} person={me?.user.name} /></Page>;
  if (q.isLoading) return <Page><Loading /></Page>;
  const d = q.data; if (!d) return <Page><ErrorNote error={q.error} /></Page>;
  const cur = pick ?? d.mode; const opt = OPTIONS.find((o) => o.key === cur)!; const live = cur === "own";
  return (
    <Page>
      <Back href="/app/messages">WhatsApp messages</Back>
      <TitleBlock title="Connect WhatsApp" subtitle="Pick how Keplix sends messages to your customers. You can change this any time.">
        {d.canEdit ? <Btn disabled={save.isPending || cur === d.mode} onClick={() => save.mutate(cur)}>Save choice</Btn> : <Pill tone="grey">View only</Pill>}
      </TitleBlock>
      <div role="group" aria-label="WhatsApp options" className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
        {OPTIONS.map((o) => { const on = o.key === cur; return (
          <button key={o.key} type="button" aria-pressed={on} onClick={() => { setPick(o.key); setSaved(false); }} className={`flex cursor-pointer flex-col items-start gap-2 rounded-2xl border-2 bg-white p-[18px] text-left font-[inherit] ${on ? "border-accent" : "border-line"}`}>
            <span className="flex w-full items-center justify-between gap-2"><span className="text-base font-[650] text-ink">{o.name}</span><Pill tone={o.key === d.mode ? "green" : "grey"}>{o.key === d.mode ? "In use" : o.key === "own" ? "Works today" : "Not available yet"}</Pill></span>
            <span className="text-sm text-ink-2">{o.desc}</span><span className="text-sm font-semibold text-ink">{o.cost}</span><span className="text-[13px] text-muted">{o.best}</span>
          </button>); })}
      </div>
      <ErrorNote error={save.error} />
      {saved && <Note tone="warn">Choice saved. Automatic sending is not switched on yet, so messages still open in your own WhatsApp for you to send.</Note>}
      <div className="flex flex-wrap items-start gap-5">
        <Card title={`Steps: ${opt.name}`} aside={<Pill tone={live ? "green" : "amber"}>{live ? "Active" : "Coming soon"}</Pill>} className="flex-[999_1_480px]">
          {opt.steps.map((s, i) => <div key={s[0]} className="flex items-start gap-3 border-t border-[#f0ece4] pt-3"><span aria-hidden className={`grid size-7 flex-none place-items-center rounded-full text-sm font-bold ${live ? "bg-[#d8f3e1] text-[#135c32]" : "bg-[#f2efe8] text-ink-2"}`}>{live ? "✓" : i + 1}</span><div className="flex flex-col"><span className="font-semibold">{s[0]}</span><span className="text-sm text-ink-2">{s[1]}</span></div></div>)}
          {!live && <p className="m-0 text-sm text-[#7a4b05]">This choice needs the paid WhatsApp sending service. It is switched off, so nothing here connects yet.</p>}
        </Card>
        <div className="flex min-w-[min(300px,100%)] flex-[1_1_300px] flex-col gap-5">
          <Card title="Connection status"><dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm"><dt className="text-muted">Using</dt><dd className="m-0 font-semibold">Own WhatsApp</dd><dt className="text-muted">Messages this month</dt><dd className="m-0 font-semibold">{d.openedThisMonth}</dd><dt className="text-muted">Last message</dt><dd className="m-0 font-semibold">{d.lastAt ? new Date(d.lastAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "None yet"}</dd></dl><Link href="/app/messages/log" className="text-sm font-semibold">Open message log</Link></Card>
          <Card title="Good to know"><ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink-2"><li>If a customer replies STOP, mark them on their page. Keplix skips them from then on.</li><li>Messages from your own WhatsApp are free.</li><li>You can edit every message in <Link href="/app/messages">WhatsApp messages</Link>.</li></ul></Card>
        </div>
      </div>
    </Page>
  );
}
