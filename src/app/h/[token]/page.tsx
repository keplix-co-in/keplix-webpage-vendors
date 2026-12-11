import type { Metadata } from "next";
import { PublicHealth } from "@/components/PublicSteps";

export const metadata: Metadata = { title: "Your car's health check", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PublicHealth token={token} />;
}
