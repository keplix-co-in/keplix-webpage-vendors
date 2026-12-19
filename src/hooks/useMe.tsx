"use client";
import { useQuery } from "@tanstack/react-query";
import { api, type Me } from "@/lib/api";
import { can, type Permission } from "@/lib/permissions";

export const ME_REFRESH_MS = 5 * 60_000;

export function useMe() {
  // Roles can change while someone is signed in (the owner edits a role or moves the person). Re-read /me when the tab regains focus
  // (after 60 s) and every 5 minutes, so the menu and every can() check follow the new permissions instead of staying stale all session.
  return useQuery<Me>({ queryKey: ["me"], queryFn: api.me, staleTime: 60_000, refetchOnWindowFocus: true, refetchInterval: ME_REFRESH_MS });
}

/** can(perm): true when the signed-in member holds any of the given permissions. */
export function useCan() {
  const { data } = useMe();
  return (perm: Permission | Permission[]) => can(data?.permissions, perm);
}

/** True when the signed-in member is the garage owner (role key "owner"). Staff add/invite is owner-only. */
export function useIsOwner() {
  const { data } = useMe();
  return data?.role.key === "owner";
}
