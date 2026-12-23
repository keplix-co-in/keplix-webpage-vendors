"use client";
import { useT } from "@/lib/i18n";
import { errorText } from "@/lib/serverText";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type InviteResult } from "@/lib/api";
import { InviteSend } from "@/components/staff/InviteSend";
import { useIsOwner, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { teamApi } from "@/lib/team";
import { loginLimit } from "@/lib/plans";
import { PERM_GROUPS } from "@/lib/permissionLabels";
import { todayIST } from "@/lib/dates";
import { rupeesToPaise } from "@/lib/money";
import { Button, Crumb, ErrorNote, Field, Input, Loading, NoAccess, PageHeader, Select } from "@/components/ui";

const card = "flex flex-col gap-4 rounded-2xl border border-line bg-card p-[22px]";
const h2 = "font-sans text-[17px] font-[650]";

/** Add a staff member (owner only). Name, phone, role, pay, joining date, a WhatsApp invite preview and what the role can do. */
export default function AddStaff() {
  const tr = useT();
  const me = useMe(); const owner = useIsOwner(); const qc = useQueryClient();
  const noPay = useLocked("payroll");
  const roles = useQuery({ queryKey: ["roles"], queryFn: api.roles, enabled: owner });
  const staff = useQuery({ queryKey: ["staff"], queryFn: teamApi.staffList, enabled: owner });
  const [f, setF] = useState({ name: "", phone: "", roleId: "", title: "", amount: "", join: todayIST() });
  const [sal, setSal] = useState<"monthly" | "daily">("monthly");
  const [tried, setTried] = useState(false);
  const router = useRouter();
  const [done, setDone] = useState<{ id: string; name: string; invite: InviteResult } | null>(null);
  const digits = f.phone.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const phoneErr = tried && digits.length !== 10 ? tr("That is {a} digit{b}. Enter all 10 digits of the mobile number.", { a: digits.length, b: digits.length === 1 ? "" : "s" }) : null;
  const nameErr = tried && f.name.trim().length < 2 ? tr("Enter the full name.") : null;
  const assignable = (roles.data?.roles ?? []).filter((r) => r.key !== "owner");
  const role = assignable.find((r) => r.id === (f.roleId || assignable[0]?.id));
  // Kept across retries: if addStaff worked but inviteStaff failed, a retry must only re-invite, not create a second staff row.
  const [created, setCreated] = useState<{ id: string; name: string } | null>(null);
  const amountText = f.amount.trim();
  const paise = amountText ? rupeesToPaise(amountText) : null;
  // Text in the salary box that is not a valid amount is an error, never silently dropped (the person would be saved with no pay).
  const amountErr = tried && amountText && paise === null ? tr("Enter the amount in rupees, like 18,000 or 700.50.") : null;
  const add = useMutation({
    mutationFn: async () => {
      let s = created;
      if (!s) {
        const r = await teamApi.addStaff({ name: f.name.trim(), phone: digits, roleId: role!.id, title: f.title.trim() || null, salaryType: paise != null ? sal : null, salaryPaise: paise, joinedOn: f.join || null });
        s = { id: r.id, name: r.name }; setCreated(s);
      }
      try { return { s, inv: await api.inviteStaff(s.id) }; }
      catch (e) { throw new Error(tr("{a} was added, but the invite could not be made. {b} Press Send invite again to retry. They will not be added twice.", { a: s.name, b: e instanceof Error && e.message ? errorText(tr, e) : "" })); }
    },
    onSuccess: ({ s, inv }) => { setDone({ id: s.id, name: s.name, invite: inv }); void qc.invalidateQueries({ queryKey: ["staff"] }); },
  });
  if (me.isLoading) return <Loading />;
  if (!owner) return <NoAccess need={tr("Add staff")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (roles.isLoading || staff.isLoading) return <Loading />;
  const logins = (staff.data ?? []).filter((s) => s.active && s.role.key !== "owner" && (s.hasPin || (!!s.invite && !s.invite.expired))).length;
  const limit = loginLimit(me.data?.garage);
  const first = f.name.trim().split(/\s+/)[0] || tr("Mohit");
  const garage = me.data?.garage.name ?? tr("your garage");
  const on = role ? PERM_GROUPS.flatMap((g) => g.items).filter((i) => role.permissions.includes(i.key)).map((i) => i.label) : [];
  const submit = () => { setTried(true); if (f.name.trim().length >= 2 && digits.length === 10 && role && !(amountText && paise === null)) add.mutate(); };
  const seg = (v: "monthly" | "daily", label: string) => <button type="button" aria-pressed={sal === v} onClick={() => setSal(v)} className={`min-h-11 rounded-xl border px-[18px] text-[15px] font-semibold ${sal === v ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{label}</button>;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/staff" label={tr("Back to staff")} />
      <PageHeader title={tr("Add a staff member")} subtitle={tr("You send them a link and tell them a 6-digit code. They sign in on their own phone. You choose what they can do.")}>
        <Link href="/app/staff" className="text-[15px] font-semibold underline">{tr("Cancel")}</Link>
      </PageHeader>
      <div className="flex flex-wrap items-start gap-5">
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex min-w-0 flex-[999_1_520px] flex-col gap-5">
          <section aria-labelledby="who-h" className={card}>
            <h2 id="who-h" className={h2}>{tr("Who is joining")}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={tr("Full name")} hint={tr("As on their ID. Shown on job cards and in the audit log.")} error={nameErr}><Input value={f.name} invalid={!!nameErr} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
              <Field label={tr("Mobile number (WhatsApp)")} hint={tr("Used to send the link. They must type this same number to join.")} error={phoneErr}><Input inputMode="numeric" value={f.phone} invalid={!!phoneErr} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98765 43210" /></Field>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={tr("Role")} hint={<>{tr("A role is a set of permissions.")} {role && <><Link href={`/app/settings/roles/${role.id}`} className="font-semibold underline">{tr("See or edit what {a} can do", { a: role.name })}</Link>. </>}{tr("Mechanics never see prices or customer phones.")}</>}>
                <Select value={role?.id ?? ""} onChange={(e) => setF({ ...f, roleId: e.target.value })}>{assignable.map((r) => <option key={r.id} value={r.id}>{r.name}{r.isSystem ? "" : tr(" (custom)")}</option>)}</Select>
              </Field>
              <Field label={tr("Branch")} hint={tr("Only one branch for now. A second branch can be added under Branches.")}><Select disabled value="main"><option value="main">{garage}{me.data?.garage.city ? `, ${me.data.garage.city}` : ""}</option></Select></Field>
            </div>
            <Field label={tr("What they do (optional)")} hint={tr("Shown under their name on the staff list, for example Senior mechanic.")}><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            {role && <Link href={`/app/settings/roles/${role.id}`} className="w-fit text-sm font-semibold underline">{tr("See or edit what {a} can do", { a: role.name })}</Link>}
          </section>
          {!noPay && <section aria-labelledby="pay-h" className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="pay-h" className={h2}>{tr("Salary")}</h2><span className="text-[13px] text-muted">{tr("Only Owner and Accountant see this")}</span></div>
            <div role="group" aria-label={tr("Pay type")} className="flex gap-2">{seg("monthly", tr("Monthly salary"))}{seg("daily", tr("Daily wage"))}</div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={sal === "monthly" ? tr("Monthly salary (₹)") : tr("Daily wage (₹ per day present)")} hint={sal === "monthly" ? tr("Paid for the days present, Sunday is the weekly off.") : tr("Paid only for days marked present. Half day pays half.")} error={amountErr}><Input inputMode="decimal" invalid={!!amountErr} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder={sal === "monthly" ? "18,000" : "700"} /></Field>
              <Field label={tr("Joining date")} hint={tr("Pay and attendance are counted from this day.")}><Input type="date" value={f.join} onChange={(e) => setF({ ...f, join: e.target.value })} /></Field>
            </div>
          </section>}
          <section aria-labelledby="login-h" className={card}>
            <h2 id="login-h" className={h2}>{tr("How they sign in")}</h2>
            <div className="flex flex-col gap-2.5">
              <label className="flex items-start gap-3 rounded-xl border-2 border-ink bg-paper p-3.5"><input type="radio" name="logintype" defaultChecked className="mt-1" /><span className="flex flex-col gap-0.5"><span className="text-[15px] font-semibold">{tr("PIN on their phone")}</span><span className="text-sm text-ink-2">{tr("Best for mechanics. They open the invite link, set a 6-digit PIN and stay signed in on that phone. No email or password to forget.")}</span></span></label>
              <label className="flex items-start gap-3 rounded-xl border border-line-strong bg-white p-3.5 opacity-60"><input type="radio" name="logintype" disabled className="mt-1" /><span className="flex flex-col gap-0.5"><span className="text-[15px] font-semibold">{tr("Mobile number and password")}</span><span className="text-sm text-ink-2">{tr("For the desk: Manager or Accountant working on a laptop. Coming soon. PIN works on a laptop too.")}</span></span></label>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-sunken p-3.5">
              <span aria-hidden className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-paper">i</span>
              <span className="text-sm leading-normal text-ink-2">{limit === null ? tr("Your plan has unlimited staff logins.") : tr("Your plan includes {a} staff logins. {b} are in use. You can still add staff; more logins need the Workshop Pro plan.", { a: limit, b: logins })} {tr("Someone part-time still counts as a login.")}</span>
            </div>
          </section>
          <ErrorNote error={add.error} />
        </form>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <section className={card}>
            <h2 className={h2}>{tr("WhatsApp invite preview")}</h2>
            <span className="text-sm text-ink-2">{tr("This is what {a} will get. It goes from the garage WhatsApp number once you press Send invite.", { a: first })}</span>
            <div className="rounded-xl bg-[#e7f6e4] p-3.5">
              <div className="rounded-lg rounded-tl-none bg-white p-3 text-sm leading-relaxed shadow-sm">
                {tr("Namaste")} {first}, {me.data?.user.name ?? tr("Owner")} {tr("ne aapko")} {garage} {tr("ke KEPLIX mein")} {role?.name ?? "staff"} {tr("ki tarah add kiya hai.")}<br /><br />{tr("Apna 6-digit PIN banane ke liye yahan dabaiye:")}<br /><span className="font-mono text-[13px] text-[#1d3f99]">{tr("[their invite link]")}</span><br /><br />{tr("Link 48 ghante tak chalega.")}
              </div>
            </div>
            <span className="text-[13px] text-muted">{tr("The link works once, on one phone, for 48 hours. You can send it again from the staff page.")}</span>
          </section>
          <section className={card}>
            <h2 className={h2}>{tr("What")} {role?.name ?? tr("this role")} {tr("can do")}</h2>
            {on.length === 0 ? <span className="text-sm text-ink-2">{tr("Nothing is switched on for this role yet.")}</span> : <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink-2">{on.slice(0, 8).map((x) => <li key={x}>{tr(x)}</li>)}{on.length > 8 && <li>{tr("and {a} more", { a: on.length - 8 })}</li>}</ul>}
          </section>
          {done && <><InviteSend name={done.name} phone={digits} invite={done.invite} onClose={() => router.push("/app/staff")} /><Link href={`/app/staff/${done.id}`} className="text-sm font-semibold underline">{tr("Open their staff page")}</Link></>}
          <Button onClick={submit} disabled={add.isPending || !!done}>{add.isPending ? tr("Sending…") : tr("Send invite")}</Button>
          <span className="text-[13px] text-muted">{tr("Adding staff is logged in the")} <Link href="/app/audit" className="font-semibold underline">{tr("audit log")}</Link>{tr(". Only the Owner can add staff.")}</span>
        </aside>
      </div>
    </div>
  );
}
