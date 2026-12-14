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

export type NavGroup = "Work" | "Finance" | "Stock" | "Grow" | "Reports" | "Team" | "Garage";
export const NAV_GROUPS: NavGroup[] = ["Work", "Finance", "Stock", "Grow", "Reports", "Team", "Garage"];
export interface NavItem { href: string; label: string; any: Permission[]; group: NavGroup; tab?: boolean }

/* Side menu groups, order, labels and icons follow the canvas board "Component · app side menu".
   Owner 2026-12-12: every built page stays in the menu, so pages the board leaves out (day book,
   cash book, closing, stock value, complaints, booking settings) are listed in their group too.
   Page 7 (2026-12-13): group renamed Finance with 4 items; Payments, Expenses, Day book, Cash book, Daily closing, Insurance and Packages & AMC are out of the menu. Profit per job needs money.view (the page and the server also need the owner).
   Page 8 (2026-12-13): the Stock group is 4 items: Stock, Buy parts, Suppliers (manager sees it without money), Services & prices. Parts orders, Purchases and Stock value are gone.
   Page 6 (2026-12-13): Voice notes, Pickup & drop, Warranty and Health checks are gone. Not built yet: Packages & AMC, Settings home. */
export const NAV: NavItem[] = [
  { href: "/app/today", label: "Today", any: [], group: "Work", tab: true },
  { href: "/app/jobs", label: "Jobs board", any: ["jobs.view_all", "jobs.view_own"], group: "Work", tab: true },
  { href: "/app/appointments", label: "Appointments", any: ["appointments.view"], group: "Work" },
  { href: "/app/customers", label: "Customers", any: ["customers.edit", "customers.phone"], group: "Work", tab: true },
  { href: "/app/workload", label: "Mechanic workload", any: ["jobs.assign"], group: "Work" },
  { href: "/app/bills", label: "Bills & payments", any: ["bills.view"], group: "Finance", tab: true },
  { href: "/app/udhaar", label: "Udhaar", any: ["udhaar.view"], group: "Finance" },
  { href: "/app/cash", label: "Daily hisab", any: ["cash.close", "expenses.view"], group: "Finance" },
  { href: "/app/export", label: "Export for CA / Tally", any: ["reports.view"], group: "Finance" },
  { href: "/app/parts", label: "Stock", any: ["stock.edit", "stock.costs"], group: "Stock" },
  { href: "/app/purchases/new", label: "Buy parts", any: ["purchases.manage", "suppliers.view"], group: "Stock" },
  { href: "/app/suppliers", label: "Suppliers", any: ["suppliers.view"], group: "Stock" },
  { href: "/app/catalogue", label: "Services & prices", any: ["jobs.prices", "bills.view"], group: "Stock" },
  { href: "/app/reminders", label: "Service reminders", any: ["appointments.manage"], group: "Grow" },
  { href: "/app/reviews", label: "Reviews", any: ["appointments.manage"], group: "Grow" },
  { href: "/app/complaints", label: "Complaints", any: ["appointments.manage"], group: "Grow" },
  { href: "/app/reports", label: "All reports", any: ["reports.view", "udhaar.view", "expenses.view"], group: "Reports" },
  { href: "/app/reports/monthly", label: "Monthly report", any: ["reports.view"], group: "Reports" },
  { href: "/app/reports/profit", label: "Profit per job", any: ["money.view"], group: "Reports" },
  { href: "/app/staff", label: "Staff", any: ["staff.view"], group: "Team" },
  { href: "/app/team", label: "Team & attendance", any: ["attendance.view"], group: "Team" },
  { href: "/app/payroll", label: "Salary", any: ["attendance.manage"], group: "Team" },
  // one door for the garage setup: everything else there is a tile on this page (owner 2026-12-14)
  { href: "/app/settings", label: "Settings", any: ["garage.view", "roles.manage", "appointments.manage", "audit.view"], group: "Garage" },
];

export function visibleNav(perms: readonly string[] | null | undefined): NavItem[] {
  return NAV.filter((i) => (i.any.length === 0 || can(perms, i.any)));
}

/** Visible nav items bucketed by group, in sidebar order; empty groups are dropped. */
export function groupedNav(perms: readonly string[] | null | undefined): { group: NavGroup; items: NavItem[] }[] {
  const v = visibleNav(perms);
  return NAV_GROUPS.map((group) => ({ group, items: v.filter((i) => i.group === group) })).filter((g) => g.items.length > 0);
}
