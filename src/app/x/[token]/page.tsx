import type { Metadata } from "next";
import { PublicExtra } from "@/components/PublicSteps";

export const metadata: Metadata = { title: "Extra work request", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PublicExtra token={token} />;
}
