import type { Metadata } from "next";
import { Landing } from "@/components/Landing";

/** The app's own welcome board. The public website is at "/". */
export const metadata: Metadata = { title: "Sign in or sign up", alternates: { canonical: "/welcome" } };
export default function Welcome() { return <Landing />; }
