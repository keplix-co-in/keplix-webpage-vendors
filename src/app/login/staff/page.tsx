import type { Metadata } from "next";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";

export const metadata: Metadata = { title: "Staff login", robots: { index: false } };
export default function StaffLogin() { return <StaffLoginForm />; }
