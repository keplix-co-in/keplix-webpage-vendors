import { ALL_PERMISSIONS } from "@/lib/permissions";

/** Plain-language names for every permission key, grouped as on the Roles board. */
export interface PermGroup { name: string; items: { key: string; label: string; note?: string }[] }
export const PERM_GROUPS: PermGroup[] = [
  { name: "Jobs", items: [
    { key: "jobs.view_all", label: "See all jobs on the board", note: "Without this, only jobs given to them." },
    { key: "jobs.view_own", label: "See jobs given to them" },
    { key: "jobs.create", label: "Create a job" },
    { key: "jobs.edit", label: "Update work status, photos and notes" },
    { key: "jobs.assign", label: "Assign a mechanic" },
    { key: "jobs.prices", label: "See and set prices on jobs", note: "Hidden on the server when off." },
    { key: "appointments.view", label: "See appointments" },
    { key: "appointments.manage", label: "Book and change appointments" },
  ] },
  { name: "Customers", items: [
    { key: "customers.view", label: "See customers" },
    { key: "customers.edit", label: "Add and edit customers" },
    { key: "customers.phone", label: "See customer phone numbers" },
  ] },
  { name: "Money", items: [
    { key: "bills.view", label: "See bills" },
    { key: "bills.create", label: "Create a bill" },
    { key: "bills.cancel", label: "Cancel a bill" },
    { key: "payments.view", label: "See payments" },
    { key: "payments.record", label: "Record a payment" },
    { key: "payments.confirm", label: "Confirm a UPI payment" },
    { key: "udhaar.view", label: "See udhaar" },
    { key: "udhaar.manage", label: "Manage udhaar" },
    { key: "money.view", label: "See money totals" },
    { key: "expenses.view", label: "See expenses" },
    { key: "expenses.create", label: "Add expenses" },
    { key: "cash.close", label: "Daily closing" },
  ] },
  { name: "Stock", items: [
    { key: "stock.view", label: "View parts and stock" },
    { key: "stock.edit", label: "Add, edit and adjust parts" },
    { key: "stock.costs", label: "See buy prices and stock value" },
    { key: "purchases.manage", label: "Enter purchase bills" },
    { key: "suppliers.view", label: "See suppliers and their ledger" },
    { key: "suppliers.pay", label: "Pay suppliers" },
  ] },
  { name: "Reports", items: [{ key: "reports.view", label: "Open reports" }] },
  { name: "Team", items: [
    { key: "staff.view", label: "See the staff list" },
    { key: "staff.manage", label: "Add staff, send invites, deactivate", note: "Owner only. Cannot be given away." },
    { key: "staff.reset_pin", label: "Reset a staff member's PIN", note: "For a forgotten PIN. Cannot reset the owner, themselves or people who manage staff or roles." },
    { key: "attendance.view", label: "See attendance" },
    { key: "attendance.manage", label: "Mark attendance" },
  ] },
  { name: "Garage settings", items: [
    { key: "garage.view", label: "See the garage profile" },
    { key: "garage.edit", label: "Edit garage details, tax and branches" },
    { key: "garage.payments", label: "Change UPI and bank details, and see the full bank account number", note: "Owner decides who gets this." },
    { key: "roles.manage", label: "Edit roles and permissions", note: "Owner only. Cannot be given away." },
    { key: "audit.view", label: "See the audit log" },
  ] },
];
/** Permissions no role except Owner may hold. The Roles page shows them locked off and never sends them. */
export const OWNER_ONLY = ["staff.manage", "roles.manage"]; // the server refuses to give either to another role
/** Permission keys the server knows that the groups above do not name (shown in an "Other" group so nothing is hidden). */
export const unlisted = (all: readonly string[]) => all.filter((p) => !PERM_GROUPS.some((g) => g.items.some((i) => i.key === p)));
export const KNOWN = ALL_PERMISSIONS;
