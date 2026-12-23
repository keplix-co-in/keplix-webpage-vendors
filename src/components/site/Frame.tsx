import Link from "next/link";
import type { ReactNode } from "react";
import { ADDRESS, COMPANY, SUPPORT_EMAIL } from "@/lib/site";
import { siteFonts } from "./fonts";
import "./site.css";

const GROUPS: [string, [string, string][]][] = [
  ["On this page", [["/#app", "What is in the app"], ["/#plans", "Prices"], ["/#questions", "Questions"]]],
  ["Your garage", [["/signup", "Start free"], ["/login", "Owner log in"], ["/login/staff", "Staff log in"]]],
  ["Help and rules", [["/help", "Help"], ["/privacy", "Privacy"], ["/terms", "Terms and refunds"]]],
];
const pad = { width: "100%", maxWidth: 1200, margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" } as const;
const mark = { fontFamily: "var(--kx-head)", fontWeight: 800, fontStretch: "120%", letterSpacing: "-.02em", lineHeight: 1 } as const;
const foot = { display: "inline-flex", alignItems: "center", minHeight: 44, color: "#fff", fontSize: 17 } as const;

function SiteFooter({ home }: { home: boolean }) {
  return (
    <footer className="kx-site" style={{ background: "#6f0819", color: "#fff" }}>
      <div style={{ ...pad, paddingTop: "clamp(32px,3.5vw,48px)", paddingBottom: 24 }}>
        <div className="fg">
          <div>
            <div style={{ ...mark, fontSize: 28 }}>KEPLIX</div>
            <p style={{ fontSize: 17, lineHeight: 1.5, marginTop: 10 }}>Write to us about anything, dealerships too.</p>
            <a className="ft" href={`mailto:${SUPPORT_EMAIL}`} style={{ ...foot, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}>{SUPPORT_EMAIL}</a>
          </div>
          {GROUPS.map(([name, links], i) => (
            <div key={name}>
              <p id={`foot-${i}`} style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{i === 0 && !home ? "Home page" : name}</p>
              <ul aria-labelledby={`foot-${i}`}>
                {links.map(([href, text]) => <li key={href}><Link className="ft" href={href} style={foot}>{text}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <p style={{ borderTop: "1px solid rgba(255,255,255,.3)", marginTop: 24, paddingTop: 16, fontSize: 16, lineHeight: 1.5 }}>{COMPANY}, {ADDRESS}</p>
      </div>
    </footer>
  );
}

/** Around every public page. No menu at the top, on purpose: every link is in the footer. Inner pages get the name, which goes home. */
export function SiteFrame({ children, home = false }: { children: ReactNode; home?: boolean }) {
  return (
    <div className={`${siteFonts} kx-frame bg-white`}>
      {!home && (
        <div className="kx-site" style={{ background: "#c8102e" }}>
          <div style={pad}><Link href="/" aria-label="KEPLIX home page" style={{ ...mark, display: "inline-flex", alignItems: "center", minHeight: 60, color: "#fff", fontSize: 28, textDecoration: "none" }}>KEPLIX</Link></div>
        </div>
      )}
      {children}
      <SiteFooter home={home} />
    </div>
  );
}
