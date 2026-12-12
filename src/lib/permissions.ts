export const ALL_PERMISSIONS = [
  "garage.view","garage.edit","staff.view","staff.manage","roles.manage","audit.view",
  "customers.view","customers.edit","customers.phone","jobs.view_all","jobs.view_own",
  "jobs.create","jobs.edit","jobs.assign","jobs.prices","bills.view","bills.create",
  "bills.cancel","payments.view","payments.record","payments.confirm","udhaar.view",
  "udhaar.manage","money.view",
  "stock.view","stock.edit","stock.costs","purchases.manage","suppliers.view","suppliers.pay",
  "expenses.view","expenses.create","cash.close","reports.view","attendance.view","attendance.manage",
  "appointments.view","appointments.manage",
] as const;
export type Permission = (typeof ALL_PERMISSIONS)[number];

export function can(perms: readonly string[] | null | undefined, perm: Permission | Permission[]): boolean {
  if (!perms) return false;
  const need = Array.isArray(perm) ? perm : [perm];
  return need.some((p) => perms.includes(p));
}

export type NavGroup = "Work" | "Money" | "Stock" | "Reports" | "Team" | "Garage";
export const NAV_GROUPS: NavGroup[] = ["Work", "Money", "Stock", "Reports", "Team", "Garage"];
export interface NavItem { href: string; label: string; any: Permission[]; group: NavGroup; tab?: boolean }

export const NAV: NavItem[] = [
  { href: "/app/today", label: "Today", any: [], group: "Work", tab: true },
  { href: "/app/jobs", label: "Jobs board", any: ["jobs.view_all", "jobs.view_own"], group: "Work", tab: true },
  { href: "/app/appointments", label: "Appointments", any: ["appointments.view"], group: "Work" },
  { href: "/app/customers", label: "Customers", any: ["customers.view"], group: "Work", tab: true },
  { href: "/app/fleet", label: "Fleet accounts", any: ["money.view", "jobs.prices"], group: "Work" },
  { href: "/app/reminders", label: "Service reminders", any: ["appointments.manage"], group: "Work" },
  { href: "/app/reviews", label: "Reviews", any: ["appointments.manage"], group: "Work" },
  { href: "/app/complaints", label: "Complaints", any: ["appointments.manage"], group: "Work" },
  { href: "/app/campaigns", label: "Campaigns", any: ["roles.manage"], group: "Work" },
  { href: "/app/messages", label: "WhatsApp messages", any: ["appointments.manage"], group: "Work" },
  { href: "/app/workload", label: "Workload", any: ["jobs.assign"], group: "Work" },
  { href: "/app/pickup", label: "Pickup & drop", any: ["appointments.manage"], group: "Work" },
  { href: "/app/warranty", label: "Warranty", any: ["appointments.manage", "reports.view"], group: "Work" },
  { href: "/app/voice", label: "Voice notes", any: ["jobs.view_all", "jobs.view_own"], group: "Work" },
  { href: "/app/bills", label: "Bills", any: ["bills.view"], group: "Money" },
  { href: "/app/payments", label: "Payments", any: ["payments.view"], group: "Money", tab: true },
  { href: "/app/udhaar", label: "Udhaar", any: ["udhaar.view"], group: "Money" },
  { href: "/app/expenses", label: "Expenses", any: ["expenses.view"], group: "Money" },
  { href: "/app/cash", label: "Daily hisab", any: ["cash.close", "expenses.view"], group: "Money" },
  { href: "/app/daybook", label: "Day book", any: ["expenses.view", "cash.close", "reports.view"], group: "Money" },
  { href: "/app/cashbook", label: "Cash book", any: ["expenses.view", "cash.close", "reports.view"], group: "Money" },
  { href: "/app/closing", label: "Daily closing", any: ["cash.close"], group: "Money" },
  { href: "/app/parts", label: "Inventory", any: ["stock.view"], group: "Stock" },
  { href: "/app/purchases", label: "Purchases", any: ["purchases.manage", "suppliers.view"], group: "Stock" },
  { href: "/app/suppliers", label: "Suppliers", any: ["suppliers.view"], group: "Stock" },
  { href: "/app/catalogue", label: "Services and parts", any: ["jobs.prices", "bills.view"], group: "Stock" },
  { href: "/app/packages", label: "Packages and AMC", any: ["stock.edit"], group: "Stock" },
  { href: "/app/valuation", label: "Stock value", any: ["stock.costs"], group: "Stock" },
  { href: "/app/reports", label: "All reports", any: ["reports.view", "udhaar.view", "expenses.view"], group: "Reports" },
  { href: "/app/staff", label: "Staff", any: ["staff.view"], group: "Team" },
  { href: "/app/attendance", label: "Team & attendance", any: ["attendance.view"], group: "Team" },
  { href: "/app/settings/garage", label: "Garage profile", any: ["garage.view"], group: "Garage" },
  { href: "/app/settings/roles", label: "Roles & permissions", any: ["roles.manage"], group: "Garage" },
  { href: "/app/settings/booking", label: "Online booking", any: ["appointments.manage"], group: "Garage" },
  { href: "/app/settings/health-checks", label: "Health checks", any: ["garage.edit"], group: "Garage" },
  { href: "/app/audit", label: "Audit log", any: ["audit.view"], group: "Garage" },
];

export function visibleNav(perms: readonly string[] | null | undefined): NavItem[] {
  return NAV.filter((i) => i.any.length === 0 || can(perms, i.any));
}

/** Visible nav items bucketed by group, in sidebar order; empty groups are dropped. */
export function groupedNav(perms: readonly string[] | null | undefined): { group: NavGroup; items: NavItem[] }[] {
  const v = visibleNav(perms);
  return NAV_GROUPS.map((group) => ({ group, items: v.filter((i) => i.group === group) })).filter((g) => g.items.length > 0);
}
