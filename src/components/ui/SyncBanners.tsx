"use client";
import { useT } from "@/lib/i18n";
/** Offline and slow-sync banners from the App states board. Pass the pending items so the person sees what is waiting. */
export interface PendingItem { ref: string; title: string; when: string }
const Item = ({ i }: { i: PendingItem }) => {
  const tr = useT();
  return (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm">
    <span><b className="font-mono">{i.ref}</b> · {i.title}</span><span className="text-muted">{tr("Saved on phone · {a}", { a: i.when })}</span>
  </div>
);
};
export function OfflineBanner({ items = [] }: { items?: PendingItem[] }) {
  const tr = useT();
  return (
    <div role="status" className="flex flex-col gap-2 rounded-2xl border border-[#e6d49a] bg-[#fdf0c8] p-3.5 text-[#7a4b05]">
      <span className="text-[15px] font-bold">{tr("You are offline")}</span>
      <span className="text-sm">{tr("Saved on phone, will sync when the network is back.")}</span>
      {items.map((i) => <Item key={i.ref} i={i} />)}
      <span className="text-[13px]">{tr("Job cards, photos and status updates work offline. WhatsApp and UPI confirmation need internet.")}</span>
    </div>
  );
}
export function SlowSyncBanner({ count, items = [] }: { count: number; items?: PendingItem[] }) {
  const tr = useT();
  return (
    <div role="status" className="flex flex-col gap-2 rounded-2xl border border-line bg-sunken p-3.5">
      <span className="text-[15px] font-bold">{(count === 1 ? tr("Syncing 1 change") : tr("Syncing {a} changes", { a: count }))}</span>
      <span className="text-sm text-ink-2">{tr("Taking longer than usual. You can keep working.")}</span>
      {items.map((i) => <Item key={i.ref} i={i} />)}
    </div>
  );
}
