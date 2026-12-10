import type { Metadata } from "next";
import { Shell } from "@/components/marketing/Chrome";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in", alternates: { canonical: "/login" } };
export default function Login() { return <Shell><main className="mx-auto max-w-md px-4 py-12"><h1 className="text-3xl font-bold">Log in</h1><LoginForm /></main></Shell>; }
