"use client";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { HI } from "./hi";

/** Screen language, kept on this device. Text is looked up by its English wording; anything not in hi.ts stays English. */
export type Lang = "en" | "hi";
const KEY = "keplix.lang";
const EVENT = "keplix-lang";

let printing = false;
const read = (): Lang => { if (printing) return "en"; try { return localStorage.getItem(KEY) === "hi" ? "hi" : "en"; } catch { return "en"; } };
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
};

export function setLang(l: Lang) {
  try { localStorage.setItem(KEY, l); } catch { /* private mode: nothing to save */ }
  document.documentElement.lang = l;
  window.dispatchEvent(new Event(EVENT));
}
/** For a page whose own screen is the paper the customer gets (bill, credit note): it prints in English whatever the screen language. */
export function usePrintInEnglish() {
  useEffect(() => {
    // flushSync: the page must be redrawn before the browser takes the print picture
    const set = (v: boolean) => { printing = v; flushSync(() => window.dispatchEvent(new Event(EVENT))); };
    const before = () => set(true), after = () => set(false);
    window.addEventListener("beforeprint", before); window.addEventListener("afterprint", after);
    return () => { printing = false; window.removeEventListener("beforeprint", before); window.removeEventListener("afterprint", after); };
  }, []);
}
export const useLang = (): Lang => useSyncExternalStore(subscribe, read, () => "en");

/** Marks text kept in a list as English (values never change). Translate it with tr() where it is drawn; the Hindi test checks every marked text. */
export const tk = <T extends string>(en: T): T => en;

export function translate(lang: Lang, en: string, vars?: Record<string, string | number | null | undefined>) {
  const s = (lang === "hi" && HI[en]) || en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? "")) : s;
}
/** Text that goes to the customer: always English. */
export const english = (en: string, vars?: Record<string, string | number | null | undefined>) => translate("en", en, vars);
export function useT() {
  const lang = useLang();
  return useCallback((en: string, vars?: Record<string, string | number | null | undefined>) => translate(lang, en, vars), [lang]);
}
