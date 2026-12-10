import type { Metadata } from "next";
import { ResetForm } from "@/components/auth/ResetForm";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default function Reset() { return <ResetForm />; }
