import type { Metadata } from "next";
import { JoinForm } from "@/components/auth/JoinForm";

export const metadata: Metadata = { title: "Join your garage", robots: { index: false } };
export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <JoinForm token={token} />;
}
