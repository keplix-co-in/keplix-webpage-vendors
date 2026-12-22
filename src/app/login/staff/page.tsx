import type { Metadata } from "next";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";

export const metadata: Metadata = { title: "Staff login", robots: { index: false } };
export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ off?: string }> }) {
  return <StaffLoginForm off={(await searchParams).off === "1"} />;
}
