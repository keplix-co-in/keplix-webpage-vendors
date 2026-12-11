import type { Metadata } from "next";
import { Landing } from "@/components/Landing";

export const metadata: Metadata = { title: "Sign in or sign up", alternates: { canonical: "/" } };
export default function Home() { return <Landing />; }
