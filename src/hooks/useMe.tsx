"use client";
import { useQuery } from "@tanstack/react-query";
import { api, type Me } from "@/lib/api";
import { can, type Permission } from "@/lib/permissions";

export function useMe() {
  return useQuery<Me>({ queryKey: ["me"], queryFn: api.me, staleTime: 60_000 });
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
