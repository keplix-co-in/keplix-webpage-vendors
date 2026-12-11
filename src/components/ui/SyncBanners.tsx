"use client";
/** Offline and slow-sync banners from the App states board. Pass the pending items so the person sees what is waiting. */
export interface PendingItem { ref: string; title: string; when: string }
const Item = ({ i }: { i: PendingItem }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm">
    <span><b className="font-mono">{i.ref}</b> · {i.title}</span><span className="text-muted">Saved on phone · {i.when}</span>
  </div>
);
export function OfflineBanner({ items = [] }: { items?: PendingItem[] }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded-2xl border border-[#e6d49a] bg-[#fdf0c8] p-3.5 text-[#7a4b05]">
      <span className="text-[15px] font-bold">You are offline</span>
      <span className="text-sm">Saved on phone, will sync when the network is back.</span>
      {items.map((i) => <Item key={i.ref} i={i} />)}
      <span className="text-[13px]">Job cards, photos and status updates work offline. WhatsApp and UPI confirmation need internet.</span>
    </div>
  );
}
export function SlowSyncBanner({ count, items = [] }: { count: number; items?: PendingItem[] }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded-2xl border border-line bg-sunken p-3.5">
      <span className="text-[15px] font-bold">Syncing {count} change{count === 1 ? "" : "s"}</span>
      <span className="text-sm text-ink-2">Taking longer than usual. You can keep working.</span>
      {items.map((i) => <Item key={i.ref} i={i} />)}
    </div>
  );
}
