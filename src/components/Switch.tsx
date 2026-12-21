"use client";
/** Toggle: 48x28 pill, 22px knob. Accent when on. aria-pressed with a label naming the state. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" aria-pressed={on} aria-label={`${label}: ${on ? "on" : "off"}`} disabled={disabled} onClick={onChange}
      className={`kx-switch relative h-7 w-12 shrink-0 rounded-full ${on ? "bg-accent" : "bg-line-strong"} ${disabled ? "opacity-60" : ""}`}>
      <span className={`absolute top-[3px] h-[22px] w-[22px] rounded-full bg-white transition-all ${on ? "right-[3px]" : "left-[3px]"}`} />
    </button>
  );
}
