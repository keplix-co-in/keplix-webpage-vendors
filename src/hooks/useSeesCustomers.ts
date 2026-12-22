"use client";
import { useCan, useMe } from "@/hooks/useMe";

/** Customer and vehicle records. The server refuses the Mechanic role even when it holds customers.view (backend `notMechanic`), so the screens must too. */
export function useSeesCustomers() {
  const can = useCan(); const { data } = useMe();
  return can("customers.view") && data?.role?.key !== "mechanic";
}
