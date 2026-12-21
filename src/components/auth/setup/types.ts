import type { GarageProfile } from "@/lib/team";
import type { OpenDays } from "./util";

export type Saved = Partial<Omit<GarageProfile, "nextBillNumber" | "lastBill" | "openDays">> & { openDays?: OpenDays | null; billed?: boolean };
export type Values = Saved & { ownerName?: string; ownerDob?: string };
export type StepProps = { g: Saved; ownerName: string; ownerDob?: string; busy: boolean; err: string; setErr: (m: string) => void; back: () => void; save: (v: Values) => void };
export type Invite = { name: string; phone: string; url: string; text: string; code?: string };
