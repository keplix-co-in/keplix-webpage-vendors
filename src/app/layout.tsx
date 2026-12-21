import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Providers } from "@/lib/query";
import { SelectNumbers } from "@/components/SelectNumbers";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://garage-os.example.com";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "KEPLIX - jobs, bills and udhaar for Indian garages", template: "%s | KEPLIX" },
  description: "Run your garage from your phone: job cards, estimates, GST bills, UPI payments with UTR confirmation and udhaar tracking.",
  robots: { index: false, follow: false },
  openGraph: { type: "website", siteName: "KEPLIX" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#15130f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} ${geist.variable} ${geistMono.variable}`}>
      <body className="min-h-screen antialiased"><SelectNumbers /><Providers>{children}</Providers></body>
    </html>
  );
}
