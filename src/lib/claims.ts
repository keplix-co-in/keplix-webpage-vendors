import type { ClaimDoc } from "@/lib/api";
export const STEPS = ["Intimated", "Survey", "Approved", "Work", "Final bill", "Paid"];
export const DOCS = ["RC copy", "Driving licence", "Insurance policy", "Claim form, signed", "Photos before", "Surveyor's report", "Approval letter from insurer", "Photos after repair", "Final invoice to insurer", "Satisfaction voucher, signed"];
/** [background, text, label] for the claim step chip. */
export const stepTone = (c: ClaimDoc): [string, string, string] => c.draft ? ["#efece5", "#4a443b", "Draft"] : c.step >= 5 ? ["#d8f3e1", "#135c32", "Paid"] : c.step >= 2 ? ["#d8f3e1", "#135c32", STEPS[c.step]!] : c.step === 1 ? ["#dde8fd", "#1d3f99", "Survey"] : ["#fdf0c8", "#7a4b05", "Documents pending"];
export const timeText = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
