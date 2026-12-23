"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

/** "Log in", or "Open app" for someone already signed in. The sign-in code loads after the page has shown. */
export function LoginLink() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let live = true;
    void import("@/lib/session").then((m) => m.getToken()).then((t) => { if (live && t) setSignedIn(true); }).catch(() => {});
    return () => { live = false; };
  }, []);
  return (
    <Link href={signedIn ? "/app" : "/login"} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, color: "#fff", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}>
      {signedIn ? "Open app" : "Log in"}
    </Link>
  );
}
