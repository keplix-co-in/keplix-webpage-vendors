"use client";
import { useT } from "@/lib/i18n";
import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { team2 } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { Button, Crumb, ErrorNote, ErrorState, Loading, NoAccess, PageHeader } from "@/components/ui";
import { Switch } from "@/components/Switch";

export const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";
export const H2 = "font-sans text-[17px] font-[650]";
export const SUB = "-mt-2 text-[13px] text-ink-2";
export const FOOT = "text-[13px] text-muted";

/** Loads one settings section, keeps local edits, saves them whole. Edit is owner only (the server enforces it). */
export function useSection<T extends object>(section: string) {
  const me = useMe(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["settings", section], queryFn: () => team2.section<T>(section), enabled: !me.isLoading });
  const [edits, setEdits] = useState<Partial<T>>({});
  const save = useMutation({ mutationFn: () => team2.saveSection<T>(section, edits), onSuccess: (r) => { setEdits({}); qc.setQueryData(["settings", section], r); } });
  const v = { ...(q.data?.values ?? {}), ...edits } as T;
  const set = <K extends keyof T>(k: K, val: T[K]) => setEdits((e) => ({ ...e, [k]: val }));
  return { me, q, v, set, save, dirty: Object.keys(edits).length > 0, cancel: () => setEdits({}), canEdit: !!q.data?.canEdit };
}

/** Page frame for a settings section: back link, Cancel / Save, loading / error / no access states. */
export function SettingsPage<T extends object>({ s, title, subtitle, need, children, foot }: { s: ReturnType<typeof useSection<T>>; title: string; subtitle: string; need: string; children: ReactNode; foot?: string }) {
  const tr = useT();
  if (s.me.isLoading || s.q.isLoading) return <Loading />;
  if (s.q.error) return /FORBIDDEN|permission/i.test(String((s.q.error as Error).message)) ? <NoAccess need={need} person={s.me.data?.user.name} role={s.me.data?.role.name} /> : <ErrorState what={title.toLowerCase()} error={s.q.error} onRetry={() => s.q.refetch()} />;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings" label={tr("Settings")} />
      <PageHeader title={title} subtitle={subtitle}>
        {s.canEdit && <><Button variant="ghost" disabled={!s.dirty} onClick={s.cancel}>{tr("Cancel")}</Button><Button disabled={!s.dirty || s.save.isPending} onClick={() => s.save.mutate()}>{s.save.isPending ? tr("Saving…") : s.save.isSuccess && !s.dirty ? tr("Saved") : tr("Save changes")}</Button></>}
      </PageHeader>
      {s.save.error && <ErrorNote error={s.save.error} />}
      {!s.canEdit && <p className="rounded-xl bg-chip p-3 text-sm">{tr("View only. Only the owner can change these.")}</p>}
      {children}
      <p className={FOOT}>{foot ?? tr("Only the owner can edit this page. Every change is saved in the audit log.")}</p>
    </div>
  );
}

export function Row({ title, note, on, onChange, disabled }: { title: string; note?: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return <div className="flex items-start justify-between gap-4 border-t border-line-soft pt-3 first:border-0 first:pt-0"><div className="flex flex-col"><span className="text-[15px] font-semibold">{title}</span>{note && <span className="text-[13px] text-ink-2">{note}</span>}</div><Switch on={on} label={title} disabled={disabled} onChange={() => onChange(!on)} /></div>;
}
