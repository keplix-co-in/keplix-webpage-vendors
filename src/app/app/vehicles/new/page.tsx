import { redirect } from "next/navigation";

/** Adding a car now happens on the Add customer page. Old links keep working. */
export default async function NewVehicle({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { customer } = await searchParams;
  redirect(customer ? `/app/customers/new?customer=${encodeURIComponent(customer)}` : "/app/customers/new");
}
