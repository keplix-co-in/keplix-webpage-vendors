import Link from "next/link";
import { PageHeader } from "@/components/ui";

const REPORTS = [
  { href: "/app/reports/sales", title: "Sales", desc: "Billed, collected, labour vs parts, by payment mode, per day" },
  { href: "/app/reports/udhaar", title: "Udhaar ageing", desc: "Who owes you, by how old their oldest unpaid bill is" },
  { href: "/app/reports/parts", title: "Parts", desc: "Quantity, revenue and margin per part" },
  { href: "/app/reports/expenses", title: "Expenses", desc: "Spend by category for a date range" },
];
export default function Reports() {
  return (
    <>
      <PageHeader title="Reports" />
      <ul className="grid gap-3 md:grid-cols-2">
        {REPORTS.map((r) => <li key={r.href}><Link href={r.href} className="block rounded-2xl border border-line bg-card p-4 hover:bg-paper"><div className="font-bold">{r.title}</div><div className="text-sm text-muted">{r.desc}</div></Link></li>)}
      </ul>
    </>
  );
}
