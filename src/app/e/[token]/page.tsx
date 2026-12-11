import type { Metadata } from "next";
import { PublicEstimate } from "@/components/PublicSteps";

export const metadata: Metadata = { title: "Your estimate", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PublicEstimate token={token} />;
}
