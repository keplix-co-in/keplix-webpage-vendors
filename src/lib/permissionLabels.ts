import { tk } from "@/lib/i18n";
import { ALL_PERMISSIONS } from "@/lib/permissions";

/** Plain-language names for every permission key, grouped as on the Roles board. */
export interface PermGroup { name: string; items: { key: string; label: string; note?: string }[] }
export const PERM_GROUPS: PermGroup[] = [
  { name: tk("Jobs"), items: [
    { key: "jobs.view_all", label: tk("See all jobs on the board"), note: tk("Without this, only jobs given to them.") },
    { key: "jobs.view_own", label: tk("See jobs given to them") },
    { key: "jobs.create", label: tk("Create a job") },
    { key: "jobs.edit", label: tk("Update work status, photos and notes") },
    { key: "jobs.assign", label: tk("Assign a mechanic") },
    { key: "jobs.prices", label: tk("See and set prices on jobs"), note: tk("Hidden on the server when off.") },
    { key: "appointments.view", label: tk("See appointments") },
    { key: "appointments.create", label: tk("Book appointments") },
    { key: "appointments.manage", label: tk("Book and change appointments") },
  ] },
  { name: tk("Customers"), items: [
    { key: "customers.view", label: tk("See customers") },
    { key: "customers.edit", label: tk("Add and edit customers") },
    { key: "customers.phone", label: tk("See customer phone numbers") },
  ] },
  { name: tk("Money"), items: [
    { key: "bills.view", label: tk("See bills") },
    { key: "bills.create", label: tk("Create a bill") },
    { key: "bills.cancel", label: tk("Cancel a bill") },
    { key: "payments.view", label: tk("See payments") },
    { key: "payments.record", label: tk("Record a payment") },
    { key: "payments.confirm", label: tk("Confirm a UPI payment") },
    { key: "udhaar.view", label: tk("See udhaar") },
    { key: "udhaar.manage", label: tk("Manage udhaar") },
    { key: "money.view", label: tk("See money totals") },
    { key: "expenses.view", label: tk("See expenses") },
    { key: "expenses.create", label: tk("Add expenses") },
    { key: "cash.close", label: tk("Daily closing") },
  ] },
  { name: tk("Stock"), items: [
    { key: "stock.view", label: tk("View parts and stock") },
    { key: "stock.edit", label: tk("Add, edit and adjust parts") },
    { key: "stock.costs", label: tk("See buy prices and stock value") },
    { key: "purchases.manage", label: tk("Enter purchase bills") },
    { key: "suppliers.view", label: tk("See suppliers and their ledger") },
    { key: "suppliers.pay", label: tk("Pay suppliers") },
  ] },
  { name: tk("Reports"), items: [{ key: "reports.view", label: tk("Open reports") }] },
  { name: tk("Team"), items: [
    { key: "staff.view", label: tk("See the staff list") },
    { key: "staff.manage", label: tk("Add staff, send invites, deactivate"), note: tk("Owner only. Cannot be given away.") },
    { key: "staff.reset_pin", label: tk("Reset a staff member's PIN"), note: tk("For a forgotten PIN. Cannot reset the owner, themselves or people who manage staff or roles.") },
    { key: "attendance.view", label: tk("See attendance") },
    { key: "attendance.manage", label: tk("Mark attendance") },
  ] },
  { name: tk("Garage settings"), items: [
    { key: "garage.view", label: tk("See the garage profile") },
    { key: "garage.edit", label: tk("Edit garage details, tax and branches") },
    { key: "garage.payments", label: tk("Change UPI and bank details, and see the full bank account number"), note: tk("Owner decides who gets this.") },
    { key: "roles.manage", label: tk("Edit roles and permissions"), note: tk("Owner only. Cannot be given away.") },
    { key: "audit.view", label: tk("See the audit log") },
  ] },
];
/** Permissions no role except Owner may hold. The Roles page shows them locked off and never sends them. */
export const OWNER_ONLY = ["staff.manage", "roles.manage"]; // the server refuses to give either to another role
/** Permission keys the server knows that the groups above do not name (shown in an "Other" group so nothing is hidden). */
export const unlisted = (all: readonly string[]) => all.filter((p) => !PERM_GROUPS.some((g) => g.items.some((i) => i.key === p)));
export const KNOWN = ALL_PERMISSIONS;
