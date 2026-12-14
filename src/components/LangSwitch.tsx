"use client";
import { setLang, useLang } from "@/lib/i18n";

export function LangSwitch({ dark }: { dark?: boolean }) {
  const lang = useLang();
  return (
    <div role="group" aria-label="Language" className="grid grid-cols-2 gap-1">
      {([["en", "English"], ["hi", "हिंदी"]] as const).map(([k, label]) => (
        <button key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}
          className={`min-h-10 cursor-pointer rounded-[10px] border text-sm font-semibold ${dark ? "border-night-line" : "border-line-strong"} ${lang === k ? (dark ? "bg-night-text text-night" : "bg-ink text-white") : "bg-transparent"}`}>{label}</button>
      ))}
    </div>
  );
}
