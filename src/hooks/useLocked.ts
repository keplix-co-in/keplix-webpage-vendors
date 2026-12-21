"use client";
import { useMe } from "@/hooks/useMe";
import { isLocked, type Module } from "@/lib/plans";

/** True when the garage's plan does not include the module: hide its create and edit buttons. */
export function useLocked(m: Module) {
  const { data } = useMe();
  return isLocked(data?.modules, m);
}
