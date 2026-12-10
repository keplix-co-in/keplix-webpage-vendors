import type { Metadata } from "next";
import { ForgotForm } from "@/components/auth/ForgotForm";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default function Forgot() { return <ForgotForm />; }
