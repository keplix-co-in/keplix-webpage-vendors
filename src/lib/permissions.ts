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

export type NavGroup = "Work" | "Money" | "Stock" | "Grow" | "Reports" | "Team" | "Garage";
export const NAV_GROUPS: NavGroup[] = ["Work", "Money", "Stock", "Grow", "Reports", "Team", "Garage"];
/** `mod`: the item shows only while that module is on (Settings → Modules). */
export interface NavItem { href: string; label: string; any: Permission[]; group: NavGroup; tab?: boolean; mod?: string }

/* Side menu groups, order, labels and icons follow the canvas board "Component · app side menu".
   Owner 2026-12-12: every built page stays in the menu, so pages the board leaves out (workload,
   pickup, warranty, day book, cash book, closing, stock value, complaints, booking + health-check
   settings) are listed in their group too. Not built yet: Packages & AMC, Settings home. */
export const NAV: NavItem[] = [
  { href: "/app/today", label: "Today", any: [], group: "Work", tab: true },
  { href: "/app/jobs", label: "Jobs board", any: ["jobs.view_all", "jobs.view_own"], group: "Work", tab: true },
  { href: "/app/appointments", label: "Appointments", any: ["appointments.view"], group: "Work", mod: "appointments" },
  { href: "/app/customers", label: "Customers", any: ["customers.view"], group: "Work", tab: true },
  { href: "/app/voice", label: "Voice notes", any: ["jobs.view_all", "jobs.view_own"], group: "Work", mod: "voice" },
  { href: "/app/workload", label: "Workload", any: ["jobs.assign"], group: "Work" },
  { href: "/app/pickup", label: "Pickup & drop", any: ["appointments.manage"], group: "Work", mod: "appointments" },
  { href: "/app/warranty", label: "Warranty", any: ["appointments.manage", "reports.view"], group: "Work" },
  { href: "/app/bills", label: "Bills", any: ["bills.view"], group: "Money" },
  { href: "/app/payments", label: "Payments", any: ["payments.view"], group: "Money", tab: true },
  { href: "/app/udhaar", label: "Udhaar", any: ["udhaar.view"], group: "Money", mod: "udhaar" },
  { href: "/app/cash", label: "Daily hisab", any: ["cash.close", "expenses.view"], group: "Money" },
  { href: "/app/expenses", label: "Expenses", any: ["expenses.view"], group: "Money" },
  { href: "/app/daybook", label: "Day book", any: ["expenses.view", "cash.close", "reports.view"], group: "Money" },
  { href: "/app/cashbook", label: "Cash book", any: ["expenses.view", "cash.close", "reports.view"], group: "Money" },
  { href: "/app/closing", label: "Daily closing", any: ["cash.close"], group: "Money" },
  { href: "/app/catalogue", label: "Services & parts", any: ["jobs.prices", "bills.view"], group: "Stock" },
  { href: "/app/purchases/orders", label: "Parts orders", any: ["purchases.manage", "stock.view"], group: "Stock", mod: "stock" },
  { href: "/app/parts", label: "Inventory", any: ["stock.view"], group: "Stock", mod: "stock" },
  { href: "/app/purchases", label: "Purchases", any: ["purchases.manage"], group: "Stock", mod: "purchases" },
  { href: "/app/suppliers", label: "Suppliers", any: ["suppliers.view"], group: "Stock", mod: "purchases" },
  { href: "/app/valuation", label: "Stock value", any: ["stock.costs"], group: "Stock", mod: "stock" },
  { href: "/app/reminders", label: "Service reminders", any: ["appointments.manage"], group: "Grow", mod: "reminders" },
  { href: "/app/reviews", label: "Reviews", any: ["appointments.manage"], group: "Grow", mod: "reviews" },
  { href: "/app/campaigns", label: "Campaigns", any: ["roles.manage"], group: "Grow", mod: "campaigns" },
  { href: "/app/fleet", label: "Fleet accounts", any: ["money.view", "jobs.prices"], group: "Grow", mod: "fleet" },
  { href: "/app/insurance", label: "Insurance claims", any: ["jobs.view_all"], group: "Grow", mod: "insurance" },
  { href: "/app/complaints", label: "Complaints", any: ["appointments.manage"], group: "Grow" },
  { href: "/app/reports", label: "All reports", any: ["reports.view", "udhaar.view", "expenses.view"], group: "Reports" },
  { href: "/app/reports/monthly", label: "Monthly report", any: ["reports.view"], group: "Reports", mod: "reports" },
  { href: "/app/reports/profit", label: "Profit per job", any: ["stock.costs"], group: "Reports", mod: "reports" },
  { href: "/app/export", label: "Accountant export", any: ["reports.view"], group: "Reports", mod: "export" },
  { href: "/app/staff", label: "Staff", any: ["staff.view"], group: "Team" },
  { href: "/app/team", label: "Team & attendance", any: ["attendance.view"], group: "Team", mod: "attendance" },
  { href: "/app/payroll", label: "Salary", any: ["attendance.manage"], group: "Team", mod: "attendance" },
  { href: "/app/settings/garage", label: "Garage profile", any: ["garage.view"], group: "Garage" },
  { href: "/app/settings/roles", label: "Roles & permissions", any: ["roles.manage"], group: "Garage" },
  { href: "/app/messages", label: "WhatsApp messages", any: ["appointments.manage"], group: "Garage", mod: "whatsapp" },
  { href: "/app/settings/booking", label: "Online booking", any: ["appointments.manage"], group: "Garage", mod: "appointments" },
  { href: "/app/settings/health-checks", label: "Health checks", any: ["garage.edit"], group: "Garage", mod: "health" },
  { href: "/app/settings/modules", label: "Modules", any: ["roles.manage"], group: "Garage" },
  { href: "/app/settings/plan", label: "Plan & billing", any: ["roles.manage"], group: "Garage" },
  { href: "/app/settings/branches", label: "Branches", any: ["roles.manage"], group: "Garage", mod: "branches" },
  { href: "/app/audit", label: "Audit log", any: ["audit.view"], group: "Garage" },
];

/** `modules` comes from /me; when it is missing (older backend) every module counts as on. */
export function visibleNav(perms: readonly string[] | null | undefined, modules?: Record<string, boolean> | null): NavItem[] {
  return NAV.filter((i) => (i.any.length === 0 || can(perms, i.any)) && (!i.mod || !modules || modules[i.mod] !== false));
}

/** Visible nav items bucketed by group, in sidebar order; empty groups are dropped. */
export function groupedNav(perms: readonly string[] | null | undefined, modules?: Record<string, boolean> | null): { group: NavGroup; items: NavItem[] }[] {
  const v = visibleNav(perms, modules);
  return NAV_GROUPS.map((group) => ({ group, items: v.filter((i) => i.group === group) })).filter((g) => g.items.length > 0);
}
