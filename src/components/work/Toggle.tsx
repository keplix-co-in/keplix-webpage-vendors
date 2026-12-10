"use client";
/** Canvas switch: 44x26 pill, green when on, grey when off. */
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`flex h-[26px] w-[46px] flex-none cursor-pointer items-center rounded-full border-0 p-[3px] disabled:cursor-not-allowed disabled:opacity-50 ${on ? "justify-end bg-[#15803d]" : "justify-start bg-[#b3ab9e]"}`}>
      <span className="size-5 rounded-full bg-white shadow-sm" />
    </button>
  );
}
