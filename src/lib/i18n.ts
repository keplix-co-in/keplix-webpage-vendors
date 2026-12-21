"use client";
import { useCallback, useSyncExternalStore } from "react";
import { HI } from "./hi";

/** Screen language, kept on this device. Text is looked up by its English wording; anything not in hi.ts stays English. */
export type Lang = "en" | "hi";
const KEY = "keplix.lang";
const EVENT = "keplix-lang";

const read = (): Lang => { try { return localStorage.getItem(KEY) === "hi" ? "hi" : "en"; } catch { return "en"; } };
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
};

export function setLang(l: Lang) {
  try { localStorage.setItem(KEY, l); } catch { /* private mode: nothing to save */ }
  document.documentElement.lang = l;
  window.dispatchEvent(new Event(EVENT));
}
export const useLang = (): Lang => useSyncExternalStore(subscribe, read, () => "en");

/** Marks text kept in a list as English (values never change). Translate it with tr() where it is drawn; the Hindi test checks every marked text. */
export const tk = <T extends string>(en: T): T => en;

export function translate(lang: Lang, en: string, vars?: Record<string, string | number | null | undefined>) {
  const s = (lang === "hi" && HI[en]) || en;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? "")) : s;
}
export function useT() {
  const lang = useLang();
  return useCallback((en: string, vars?: Record<string, string | number | null | undefined>) => translate(lang, en, vars), [lang]);
}
