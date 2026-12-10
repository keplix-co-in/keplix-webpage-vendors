import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { JoinForm } from "@/components/auth/JoinForm";

export const metadata: Metadata = { title: "Join your garage", robots: { index: false } };
export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Shell><main className="mx-auto max-w-md px-4 py-12"><h1 className="text-3xl font-bold">Join your garage</h1><JoinForm token={token} /></main></Shell>;
}
