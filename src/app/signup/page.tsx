import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Start free", alternates: { canonical: "/signup" } };
export default function Signup() { return <SignupForm />; }
