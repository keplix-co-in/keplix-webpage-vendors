import type { Metadata } from "next";
import { PayView } from "@/components/PayView";

export const metadata: Metadata = { title: "Pay your bill", robots: { index: false, follow: false } };
export default async function Pay({ params, searchParams }: { params: Promise<{ billId: string }>; searchParams: Promise<{ s?: string }> }) {
  const { billId } = await params; const { s } = await searchParams;
  return <main className="mx-auto max-w-md p-4"><PayView billId={billId} sig={s ?? ""} /></main>;
}
