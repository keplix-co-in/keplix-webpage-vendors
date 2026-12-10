import type { Metadata } from "next";
import { SetupWizard } from "@/components/auth/SetupWizard";

export const metadata: Metadata = { title: "Set up your garage", robots: { index: false } };
export default function Setup() { return <SetupWizard />; }
