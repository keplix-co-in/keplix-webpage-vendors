import { Anek_Latin, Mukta } from "next/font/google";

/** The website's own two fonts; the app keeps its own. */
const head = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--kx-anek", display: "swap" });
const body = Mukta({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--kx-mukta", display: "swap" });
export const siteFonts = `${head.variable} ${body.variable}`;
