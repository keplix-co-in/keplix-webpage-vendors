import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Start free", alternates: { canonical: "/signup" } };
export default function Signup() { return <Shell><main className="mx-auto max-w-md px-4 py-12"><h1 className="text-3xl font-bold">Create your garage</h1><SignupForm /></main></Shell>; }
