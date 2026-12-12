"use client";
import { useEffect } from "react";
import { signOut } from "@/lib/session";
import { ErrSessionExpiredBoard } from "@/components/auth/boards/ErrSessionExpired";
import { Phone } from "@/components/auth/kit";

/** Err-SessionExpired board. Opened when a signed-in request comes back 401. */
export default function SessionExpired() {
  useEffect(() => { void signOut(); }, []);
  return <Phone><ErrSessionExpiredBoard v={{}} /></Phone>;
}
