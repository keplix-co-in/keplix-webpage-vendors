import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in", alternates: { canonical: "/login" } };
export default function Login() { return <LoginForm />; }
