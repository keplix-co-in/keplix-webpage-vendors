export const ALL_PERMISSIONS = [
  "garage.view","garage.edit","staff.view","staff.manage","roles.manage","audit.view",
  "customers.view","customers.edit","customers.phone","jobs.view_all","jobs.view_own",
  "jobs.create","jobs.edit","jobs.assign","jobs.prices","bills.view","bills.create",
  "bills.cancel","payments.view","payments.record","payments.confirm","udhaar.view",
  "udhaar.manage","money.view",
] as const;
export type Permission = (typeof ALL_PERMISSIONS)[number];

export function can(perms: readonly string[] | null | undefined, perm: Permission | Permission[]): boolean {
  if (!perms) return false;
  const need = Array.isArray(perm) ? perm : [perm];
  return need.some((p) => perms.includes(p));
}

export interface NavItem { href: string; label: string; any: Permission[]; tab?: boolean }

export const NAV: NavItem[] = [
  { href: "/app/today", label: "Aaj", any: [], tab: true },
  { href: "/app/jobs", label: "Jobs", any: ["jobs.view_all", "jobs.view_own"], tab: true },
  { href: "/app/bills", label: "Bills", any: ["bills.view"] },
  { href: "/app/payments", label: "Paise", any: ["payments.view"], tab: true },
  { href: "/app/udhaar", label: "Udhaar", any: ["udhaar.view"] },
  { href: "/app/customers", label: "Customers", any: ["customers.view"], tab: true },
  { href: "/app/staff", label: "Staff", any: ["staff.view"] },
  { href: "/app/settings/garage", label: "Garage", any: ["garage.view"] },
  { href: "/app/settings/roles", label: "Roles", any: ["roles.manage"] },
  { href: "/app/audit", label: "Audit log", any: ["audit.view"] },
];

export function visibleNav(perms: readonly string[] | null | undefined): NavItem[] {
  return NAV.filter((i) => i.any.length === 0 || can(perms, i.any));
}
