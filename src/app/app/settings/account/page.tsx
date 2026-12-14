"use client";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { body, request } from "@/lib/api";
import { setLang, useLang, useT } from "@/lib/i18n";
import { useMe } from "@/hooks/useMe";
import { Avatar, Button, Crumb, ErrorNote, Field, Input, Loading, PageHeader, Select } from "@/components/ui";
import { FOOT, H2, Row, SEC, SUB } from "@/components/settingsKit";

const KEY = "keplix.account.prefs";
const NOTES: [string, string, string][] = [["jobs", "New job assigned to me", "A push when a job is given to you."], ["approvals", "Customer approves an estimate", "So you can start the work."], ["payments", "Payment received", "Only if you can see payments."], ["lowstock", "Low stock", "Parts that fell below their level."]];

/** My account: name, language and notification choices for this phone. Name saves to your login; the rest stay on this device. */
export default function MyAccount() {
  const me = useMe(); const qc = useQueryClient();
  const saved = useMemo(() => { try { return JSON.parse(typeof window === "undefined" ? "{}" : localStorage.getItem(KEY) ?? "{}") as { notes?: Record<string, boolean> }; } catch { return {}; } }, []);
  const [name, setName] = useState<string | null>(null); const lang = useLang(); const tr = useT(); const [notes, setNotes] = useState<Record<string, boolean>>(saved.notes ?? {});
  const rename = useMutation({ mutationFn: () => request<unknown>("/me", { method: "PATCH", body: body({ name: name!.trim() }) }), onSuccess: () => { setName(null); void qc.invalidateQueries({ queryKey: ["me"] }); } });
  const keep = (n: Record<string, boolean>) => { localStorage.setItem(KEY, JSON.stringify({ notes: n })); };
  useQuery({ queryKey: ["noop-account"], queryFn: async () => null, enabled: false });
  if (me.isLoading || !me.data) return <Loading />;
  const m = me.data; const cur = name ?? m.user.name;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings" label={tr("Settings")} />
      <PageHeader title={tr("My account")} subtitle={tr("Your login, language and notifications.")} />
      <section className={SEC}><h2 className={H2}>{tr("About you")}</h2><p className={SUB}>{tr("Your name shows on jobs and in the audit log.")}</p>
        <div className="flex items-center gap-3"><Avatar name={m.user.name} size={48} /><div className="flex flex-col"><b>{m.user.name}</b><span className="text-sm text-ink-2">{m.role.name} · {m.garage.name}</span></div></div>
        <Field label={tr("Full name")}><Input value={cur} onChange={(e) => setName(e.target.value)} /></Field>
        {rename.error && <ErrorNote error={rename.error} />}
        <Button className="w-fit" disabled={name == null || name.trim().length < 2 || rename.isPending} onClick={() => rename.mutate()}>{tr("Save name")}</Button>
        <Field label={tr("Language")} hint={tr("App screens and messages to you.")}><Select value={lang} onChange={(e) => setLang(e.target.value === "hi" ? "hi" : "en")}><option value="en">English</option><option value="hi">हिंदी</option></Select></Field>
        <span className={FOOT}>{tr("Hindi is on the menu, Today and Settings for now. Your choice is saved on this device.")}</span></section>
      <section className={SEC}><h2 className={H2}>{tr("Notifications")}</h2><p className={SUB}>{tr("What reaches your phone as a push.")}</p>
        {NOTES.map(([k, t, n]) => <Row key={k} title={tr(t)} note={tr(n)} on={notes[k] !== false} onChange={(x) => { const next = { ...notes, [k]: x }; setNotes(next); keep(next); }} />)}</section>
      <section className={SEC}><h2 className={H2}>{tr("Sign in details")}</h2><p className={SUB}>Owners change their password from the sign-in page (Forgot password). Staff PINs are reset by the owner from the Staff page.</p>
        <span className="text-sm text-ink-2">{m.role.key === "owner" ? "You are the owner. Deleting the account deletes the whole garage, so it is on the Data page, behind a typed confirmation." : "You cannot delete this account yourself because it belongs to the garage. To stop using it, ask the owner to stop your access. Your name stays on old jobs."}</span></section>
    </div>
  );
}
