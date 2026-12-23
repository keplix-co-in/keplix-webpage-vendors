import Link from "next/link";
import { AppTour } from "./AppTour";
import { LoginLink } from "./LoginLink";
import { Road } from "./Road";

/** The one page of the website. The home page design is the "Main" board on the design canvas; keep the two the same. */
export function Home() {
  return (
    <main className="kx-site" style={{ overflowX: "clip" }}>
      <Hero />
      <PromiseRow />
      <Story />
      <AppTour />
      <Doors />
      <Plans />
      <Questions />
      <Closing />
    </main>
  );
}

function Hero() {
  return (
    <section style={{ background: "#c8102e", color: "#fff", overflowX: "clip", minHeight: "clamp(620px,54vw,800px)", display: "flex", flexDirection: "column" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", paddingTop: "32px", paddingBottom: "20px" }}>
        <div style={{ fontFamily: "var(--kx-head)", fontWeight: 800, fontStretch: "125%", fontSize: "clamp(66px,14vw,190px)", lineHeight: 0.86, letterSpacing: "-.03em", paddingTop: ".1em" }}>
          KEPLIX
        </div>
        <h1 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.02, letterSpacing: "-.02em", textWrap: "balance", fontSize: "clamp(28px,3.4vw,46px)", marginTop: "14px" }}>
          Run your garage from your phone
        </h1>
        <p style={{ fontSize: "clamp(18px,1.5vw,20px)", lineHeight: 1.5, margin: "12px 0 24px", maxWidth: "52ch" }}>
          Job cards, estimates on WhatsApp, GST bills and UPI payments for Indian garages.
        </p>
        <Link className="b bw" href="/signup" style={{ display: "inline-flex", alignItems: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#fff", color: "#9d0c24", border: "2px solid #fff", minWidth: "220px", justifyContent: "center", fontSize: "20px" }}>
          Start free
        </Link>
        <p style={{ fontSize: "17px", marginTop: "10px" }}>
          {"Already use it? "}
          <LoginLink />
        </p>
      </div>
      <Road>
        <div aria-hidden="true">
          <svg className="fsk an" viewBox="0 0 5400 230" aria-hidden="true">
            <g id="ksk">
              <rect x="0" y="110" width="90" height="120" fill="#b30e29" />
              <rect x="96" y="80" width="60" height="150" fill="#b30e29" />
              <rect x="164" y="138" width="110" height="92" fill="#b30e29" />
              <rect x="290" y="60" width="56" height="170" fill="#b30e29" />
              <rect x="352" y="120" width="96" height="110" fill="#b30e29" />
              <rect x="470" y="92" width="74" height="138" fill="#b30e29" />
              <rect x="552" y="146" width="120" height="84" fill="#b30e29" />
              <rect x="690" y="70" width="64" height="160" fill="#b30e29" />
              <rect x="764" y="112" width="88" height="118" fill="#b30e29" />
              <rect x="868" y="84" width="70" height="146" fill="#b30e29" />
              <rect x="960" y="134" width="104" height="96" fill="#b30e29" />
              <rect x="1080" y="58" width="52" height="172" fill="#b30e29" />
              <rect x="1144" y="104" width="90" height="126" fill="#b30e29" />
              <rect x="1250" y="126" width="84" height="104" fill="#b30e29" />
              <rect x="1350" y="76" width="66" height="154" fill="#b30e29" />
              <rect x="1430" y="142" width="112" height="88" fill="#b30e29" />
              <rect x="1560" y="90" width="72" height="140" fill="#b30e29" />
              <rect x="1650" y="118" width="100" height="112" fill="#b30e29" />
            </g>
            <use href="#ksk" x="1800" />
            <use href="#ksk" x="3600" />
          </svg>
          <svg className="fst an" viewBox="0 0 5400 230" aria-hidden="true">
            <g id="kst">
              <path d="M38 36Q360 72 638 36M82 36Q382 66 682 36" fill="none" stroke="#6f0819" strokeWidth="2" />
              <path d="M638 36Q960 72 1238 36M682 36Q982 66 1282 36" fill="none" stroke="#6f0819" strokeWidth="2" />
              <path d="M1238 36Q1560 72 1838 36M1282 36Q1582 66 1882 36" fill="none" stroke="#6f0819" strokeWidth="2" />
              <rect x="110" y="84" width="230" height="146" fill="#9d0c24" />
              <rect x="110" y="84" width="230" height="34" fill="#6f0819" />
              <text x="225" y="109" fontWeight="700" fontSize="24" textAnchor="middle" fill="#fff" style={{ fontFamily: "var(--kx-head)" }}>
                TYRES
              </text>
              <rect x="130" y="134" width="120" height="96" fill="#6f0819" />
              <circle cx="150" cy="217" r="13" fill="#1c1c1c" />
              <circle cx="150" cy="217" r="6" fill="#9d0c24" />
              <circle cx="178" cy="217" r="13" fill="#1c1c1c" />
              <circle cx="178" cy="217" r="6" fill="#9d0c24" />
              <circle cx="206" cy="217" r="13" fill="#1c1c1c" />
              <circle cx="206" cy="217" r="6" fill="#9d0c24" />
              <circle cx="164" cy="193" r="13" fill="#1c1c1c" />
              <circle cx="164" cy="193" r="6" fill="#9d0c24" />
              <circle cx="192" cy="193" r="13" fill="#1c1c1c" />
              <circle cx="192" cy="193" r="6" fill="#9d0c24" />
              <circle cx="178" cy="169" r="13" fill="#1c1c1c" />
              <circle cx="178" cy="169" r="6" fill="#9d0c24" />
              <rect x="268" y="140" width="54" height="90" fill="#ffd9df" />
              <rect x="274" y="146" width="42" height="40" fill="#9d0c24" />
              <g transform="translate(405 230) scale(0.95)">
                <rect x="-5" y="-80" width="10" height="80" fill="#6f0819" />
                <circle cx="0" cy="-104" r="38" fill="#6f0819" />
                <circle cx="-28" cy="-84" r="26" fill="#6f0819" />
                <circle cx="29" cy="-82" r="27" fill="#6f0819" />
              </g>
              <rect x="470" y="118" width="150" height="112" fill="#9d0c24" />
              <path d="M462.0 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#6f0819" />
              <path d="M482.8 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#ffd9df" />
              <path d="M503.5 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#6f0819" />
              <path d="M524.3 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#ffd9df" />
              <path d="M545.0 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#6f0819" />
              <path d="M565.8 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#ffd9df" />
              <path d="M586.5 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#6f0819" />
              <path d="M607.3 112h20.8v18a10.4 8 0 0 1-20.8 0z" fill="#ffd9df" />
              <rect x="484" y="150" width="122" height="46" fill="#ffd9df" />
              <text x="545" y="181" fontWeight="700" fontSize="22" textAnchor="middle" fill="#6f0819" style={{ fontFamily: "var(--kx-head)" }}>
                CHAI
              </text>
              <rect x="476" y="196" width="138" height="34" fill="#6f0819" />
              <rect x="700" y="44" width="430" height="186" fill="#9d0c24" />
              <rect x="700" y="44" width="430" height="46" fill="#fff" />
              <text x="915" y="77" fontWeight="700" fontSize="32" textAnchor="middle" fill="#c8102e" style={{ fontFamily: "var(--kx-head)" }}>
                GARAGE
              </text>
              <rect x="722" y="104" width="240" height="126" fill="#ffd9df" />
              <g transform="translate(772 128) scale(.46)">
                <path d="M14 112c-6-1-8-6-8-14V84c0-10 6-15 18-17l38-6 40-33c8-6 15-8 26-8h62c12 0 20 3 28 11l32 31 42 7c16 3 22 11 22 25v12c0 5-3 8-8 8z" fill="#c8102e" />
                <path d="M79 60l30-25c5-4 9-5 16-5h64c9 0 14 2 19 7l24 23z" fill="#6f0819" />
                <circle cx="78" cy="112" r="24" fill="#1c1c1c" />
                <circle cx="246" cy="112" r="24" fill="#1c1c1c" />
              </g>
              <rect x="790" y="192" width="116" height="7" fill="#6f0819" />
              <rect x="842" y="199" width="12" height="31" fill="#6f0819" />
              <circle cx="936" cy="172" r="10" fill="#6f0819" />
              <path d="M924 230v-34q12-14 24 0v34z" fill="#6f0819" />
              <rect x="980" y="104" width="128" height="126" fill="#6f0819" />
              <rect x="980" y="104" width="128" height="126" fill="#6f0819" />
              <rect x="980" y="113" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="122" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="131" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="140" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="149" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="158" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="167" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="176" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="185" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="194" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="203" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="212" width="128" height="2" fill="#9d0c24" />
              <rect x="980" y="221" width="128" height="2" fill="#9d0c24" />
              <g transform="translate(1190 230) scale(1.1)">
                <rect x="-5" y="-80" width="10" height="80" fill="#6f0819" />
                <circle cx="0" cy="-104" r="38" fill="#6f0819" />
                <circle cx="-28" cy="-84" r="26" fill="#6f0819" />
                <circle cx="29" cy="-82" r="27" fill="#6f0819" />
              </g>
              <rect x="1300" y="96" width="190" height="134" fill="#9d0c24" />
              <rect x="1300" y="96" width="190" height="30" fill="#ffd9df" />
              <text x="1395" y="118" fontWeight="700" fontSize="20" textAnchor="middle" fill="#6f0819" style={{ fontFamily: "var(--kx-head)" }}>
                PARTS
              </text>
              <rect x="1316" y="138" width="96" height="92" fill="#6f0819" />
              <rect x="1316" y="147" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="156" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="165" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="174" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="183" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="192" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="201" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="210" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="219" width="96" height="2" fill="#9d0c24" />
              <rect x="1316" y="228" width="96" height="2" fill="#9d0c24" />
              <rect x="1426" y="138" width="48" height="92" fill="#ffd9df" />
              <rect x="1426" y="164" width="48" height="4" fill="#9d0c24" />
              <rect x="1426" y="190" width="48" height="4" fill="#9d0c24" />
              <g transform="translate(1560 230) scale(0.8)">
                <rect x="-5" y="-80" width="10" height="80" fill="#6f0819" />
                <circle cx="0" cy="-104" r="38" fill="#6f0819" />
                <circle cx="-28" cy="-84" r="26" fill="#6f0819" />
                <circle cx="29" cy="-82" r="27" fill="#6f0819" />
              </g>
              <rect x="1620" y="130" width="130" height="100" fill="#9d0c24" />
              <rect x="1636" y="150" width="98" height="80" fill="#6f0819" />
              <rect x="1636" y="159" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="168" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="177" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="186" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="195" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="204" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="213" width="98" height="2" fill="#9d0c24" />
              <rect x="1636" y="222" width="98" height="2" fill="#9d0c24" />
              <rect x="57" y="22" width="6" height="208" fill="#6f0819" />
              <rect x="36" y="34" width="48" height="5" fill="#6f0819" />
              <rect x="657" y="22" width="6" height="208" fill="#6f0819" />
              <rect x="636" y="34" width="48" height="5" fill="#6f0819" />
              <rect x="1257" y="22" width="6" height="208" fill="#6f0819" />
              <rect x="1236" y="34" width="48" height="5" fill="#6f0819" />
            </g>
            <use href="#kst" x="1800" />
            <use href="#kst" x="3600" />
          </svg>
          <div className="frd">
            <div className="fln an" />
          </div>
          <div className="fau an">
            <svg aria-hidden="true" viewBox="0 0 170 120" style={{ display: "block", width: "100%", overflow: "visible" }}>
              <path d="M10 96V44q0-26 26-28h70q14 0 22 16l20 40q12 4 12 16v8z" fill="#1f7a43" />
              <path d="M10 56V42q0-28 28-30h66q18 0 26 20l10 24z" fill="#f6b21a" />
              <path d="M56 56V30h42q8 0 12 8l9 18z" fill="#23282c" />
              <path d="M20 56h30V88H20z" fill="#14582f" />
              <circle cx="38" cy="100" r="15" fill="#1c1c1c" />
              <circle cx="38" cy="100" r="6" fill="#d9d4d5" />
              <circle cx="138" cy="100" r="15" fill="#1c1c1c" />
              <circle cx="138" cy="100" r="6" fill="#d9d4d5" />
            </svg>
          </div>
          <div className="cr">
            <div className="fbob an">
              <svg aria-hidden="true" viewBox="0 0 320 140" style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }}>
                <ellipse cx="160" cy="135" rx="140" ry="5" fill="#000" opacity=".18" />
                <path d="M14 112c-6-1-8-6-8-14V84c0-10 6-15 18-17l38-6 40-33c8-6 15-8 26-8h62c12 0 20 3 28 11l32 31 42 7c16 3 22 11 22 25v12c0 5-3 8-8 8z" fill="#fff" />
                <path d="M14 112c-6-1-8-6-8-14v-6h308v14c0 4-3 6-8 6z" fill="#000" opacity=".09" />
                <path d="M79 60l30-25c5-4 9-5 16-5h27v30zM162 30h27c9 0 14 2 19 7l24 23h-70z" fill="#23282c" />
                <path d="M92 56l22-20h10l-20 20zM172 56l12-22h9l-11 22z" fill="#fff" opacity=".22" />
                <path d="M157 62v46M84 64c-4 16-3 30 2 44M238 64c5 12 4 24 0 30" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="1.800" />
                <path d="M168 74h16M96 74h14" stroke="#000" strokeOpacity=".45" strokeWidth="3.500" strokeLinecap="round" />
                <path d="M284 72l22 5c4 2 6 5 6 9h-14c-8 0-13-6-14-14z" fill="#ffe9a8" />
                <path d="M7 78h13v12H6z" fill="#e8455c" />
                <circle cx="72" cy="112" r="29" fill="#111" />
                <circle cx="248" cy="112" r="29" fill="#111" />
                <g style={{ transformOrigin: "72px 112px", animation: "kx-spin .7s linear infinite" }}>
                  <circle cx="72" cy="112" r="24" fill="#1c1c1c" />
                  <circle cx="72" cy="112" r="13" fill="#d9d4d5" />
                  <path d="M72 99v26M59 112h26M63 103l18 18M81 103l-18 18" stroke="#6b6668" strokeWidth="2.500" />
                </g>
                <g style={{ transformOrigin: "248px 112px", animation: "kx-spin .7s linear infinite" }}>
                  <circle cx="248" cy="112" r="24" fill="#1c1c1c" />
                  <circle cx="248" cy="112" r="13" fill="#d9d4d5" />
                  <path d="M248 99v26M235 112h26M239 103l18 18M257 103l-18 18" stroke="#6b6668" strokeWidth="2.500" />
                </g>
                <g>
                  <rect x="124" y="94" width="78" height="17" rx="2.500" fill="#fff" stroke="#1c1c1c" strokeWidth="1.500" />
                  <text x="163" y="107" textAnchor="middle" fontSize="11.500" fontWeight="700" letterSpacing=".4" fill="#000" style={{ fontFamily: "var(--kx-head)" }}>
                    DL 8C AB 1234
                  </text>
                </g>
              </svg>
            </div>
          </div>
        </div>
      </Road>
    </section>
  );
}

function PromiseRow() {
  return (
    <section style={{ padding: "clamp(40px,5vw,68px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box", textAlign: "center" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", maxWidth: "20ch", margin: "0 auto" }}>
          One place for the whole garage
        </h2>
        <p style={{ fontSize: "18px", lineHeight: 1.55, margin: "12px auto 0", maxWidth: "50ch" }}>
          From the car coming in to the money in your bank. It works for every kind of workshop.
        </p>
        <ul className="sh" style={{ display: "grid", gridTemplateColumns: "repeat(6,minmax(0,1fr))", gap: "18px 8px", margin: "28px 0" }}>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M3 16v-4l2.500-5h10L19 12l2 1v3zM7.500 18a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600zM16.500 18a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600zM5 12h13" />
            </svg>
            Car repair
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M6 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15l4-5h5l3 5M10 10l3 5M14 7h2l1 3" />
            </svg>
            Two-wheeler
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M4 4h12v5H4zM16 6h4v6h-9v3M9.500 15h3v6h-3z" />
            </svg>
            Dent and paint
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM12 3v5.500M12 15.500V21M3 12h5.500M15.500 12H21" />
            </svg>
            Tyre and battery
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500" />
            </svg>
            AC repair
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
            </svg>
            EV and multi-brand
          </li>
        </ul>
        <dl className="fc" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", border: "2px solid #1c1c1c", borderRadius: "14px" }}>
          <div style={{ padding: "18px 20px 16px" }}>
            <dt style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "34px", lineHeight: 1.15 }}>
              ₹0
            </dt>
            <dd style={{ fontSize: "17px", lineHeight: 1.4, color: "#5a5557" }}>
              taken from what your customers pay you
            </dd>
          </div>
          <div style={{ padding: "18px 20px 16px", borderLeft: "2px solid #1c1c1c" }}>
            <dt style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "34px", lineHeight: 1.15 }}>
              30 days
            </dt>
            <dd style={{ fontSize: "17px", lineHeight: 1.4, color: "#5a5557" }}>
              free, with everything included
            </dd>
          </div>
          <div style={{ padding: "18px 20px 16px", borderLeft: "2px solid #1c1c1c" }}>
            <dt style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "34px", lineHeight: 1.15 }}>
              1 link
            </dt>
            <dd style={{ fontSize: "17px", lineHeight: 1.4, color: "#5a5557" }}>
              for your customer. No app to install
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="sy" style={{ padding: "0 0 clamp(44px,5vw,72px)" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", textAlign: "center" }}>
          Follow one car
        </h2>
        <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", textAlign: "center", margin: "10px auto 0" }}>
          Five steps, and you do them all from the phone.
        </p>
        <div className="sr">
          <div className="sd" aria-hidden="true">
            <div className="sl" />
            <div className="sc2">
              <svg aria-hidden="true" viewBox="0 0 120 60" style={{ display: "block", width: "100%" }}>
                <rect x="16" y="1" width="20" height="58" rx="4" fill="#1c1c1c" />
                <rect x="82" y="1" width="20" height="58" rx="4" fill="#1c1c1c" />
                <rect x="2" y="5" width="116" height="50" rx="17" fill="#fff" />
                <path d="M78 12q12 18 0 36l-14-5V17zM22 14q-6 16 0 32l12-4V18z" fill="#23282c" />
                <path d="M36 11h26l-3 4H39zM36 49h26l-3-4H39z" fill="#23282c" />
                <path d="M112 12v8M112 40v8" stroke="#f6b21a" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <ol>
            <li className="s0">
              <div className="sv" aria-hidden="true">
                <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "18px", lineHeight: 1, color: "#000", whiteSpace: "nowrap" }}>
                  <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "4px 4px" }}>
                    IND
                  </span>
                  <span style={{ padding: "6px 8px 5px", letterSpacing: ".04em" }}>
                    DL 8C AB 1234
                  </span>
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The car comes in
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                Photos, damage marks and a signature, on your phone.
              </p>
            </li>
            <li className="s1">
              <div className="sv" aria-hidden="true">
                <span className="sb" style={{ background: "#146c3a" }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.500l4.500 4.500L19 7.500" />
                  </svg>
                </span>
                <b>
                  ₹2,800
                </b>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The customer says yes
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                They open your link and tick the work they want.
              </p>
            </li>
            <li className="s2">
              <div className="sv" aria-hidden="true">
                <span className="pg">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The work gets done
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                Your mechanic sees the job. The customer sees each step.
              </p>
            </li>
            <li className="s3">
              <div className="sv" aria-hidden="true">
                <b>
                  ₹3,304
                </b>
                <span className="pd">
                  Paid
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The bill is paid
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                A GST bill with a UPI code. The money goes to your bank.
              </p>
            </li>
            <li className="s4">
              <div className="sv" aria-hidden="true">
                <span className="gp">
                  Gate pass
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The car goes home
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                A gate pass at the door, and the history is saved.
              </p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

function Doors() {
  return (
    <section style={{ padding: "clamp(44px,5.5vw,76px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", textAlign: "center", marginBottom: "24px" }}>
          What do you run?
        </h2>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "minmax(0,3fr) minmax(0,2fr)", gap: "20px" }}>
          <div style={{ border: "3px solid #1c1c1c", display: "flex", flexDirection: "column" }}>
            <div className="shut" aria-hidden="true" style={{ height: "50px", transformOrigin: "top", background: "repeating-linear-gradient(180deg,#c8102e 0 17px,#9d0c24 17px 20px)", borderBottom: "6px solid #1c1c1c" }} />
            <div style={{ padding: "22px clamp(18px,2.4vw,30px) 26px" }}>
              <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", fontSize: "34px" }}>
                A garage
              </h2>
              <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", margin: "8px 0 18px" }}>
                Open now. Free for 30 days, and you can send your first estimate today.
              </p>
              <Link className="b br" href="/signup" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "19px", lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#c8102e", color: "#fff", border: "2px solid transparent" }}>
                Open my garage
              </Link>
            </div>
          </div>
          <div style={{ border: "3px solid #1c1c1c", background: "repeating-linear-gradient(180deg,#d9d3d4 0 17px,#b9b1b3 17px 20px)", display: "grid", placeItems: "center", padding: "18px", boxSizing: "border-box" }}>
            <div style={{ background: "#fff", border: "3px solid #1c1c1c", padding: "16px 20px 10px", maxWidth: "320px" }}>
              <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", fontSize: "28px" }}>
                A dealership
              </h2>
              <p style={{ fontSize: "17px", lineHeight: 1.5, margin: "6px 0 2px" }}>
                Coming soon. We are building it after the garage.
              </p>
              <a className="lk" href="mailto:support@keplix.co.in" style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", fontWeight: 600, fontSize: "17px", textUnderlineOffset: "4px" }}>
                Write to us about it
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Plans() {
  return (
    <section id="plans" style={{ padding: "clamp(44px,5.5vw,76px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", maxWidth: "20ch" }}>
          30 days free. Then pick a plan.
        </h2>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: "14px 32px", alignItems: "center", background: "#c8102e", color: "#fff", padding: "20px clamp(18px,2.6vw,32px)", margin: "22px 0 26px" }}>
          <p style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(44px,5vw,64px)", lineHeight: 1 }}>
            ₹0
          </p>
          <p style={{ fontSize: "19px", lineHeight: 1.5, maxWidth: "52ch" }}>
            For your first 30 days you get everything in Workshop Pro. We do not ask for any payment to start.
          </p>
          <Link className="b bw" href="/signup" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "19px", lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#fff", color: "#9d0c24", border: "2px solid #fff" }}>
            Start my 30 days
          </Link>
        </div>
        <div style={{ overflowX: "auto", position: "relative" }}>
          <table className="pt fit" style={{ width: "100%", minWidth: "0px" }}>
            <thead>
              <tr>
                <th scope="col" style={{ verticalAlign: "top", width: "44%", textAlign: "left", padding: "10px 16px 10px 0px", borderBottom: "2px solid #1c1c1c", fontSize: "16px", fontWeight: 600, color: "#5a5557" }}>
                  <br />
                </th>
                <th scope="col" style={{ verticalAlign: "top", width: "28%", textAlign: "left", padding: "10px 16px 10px 16px", borderBottom: "2px solid #1c1c1c", fontSize: "16px", fontWeight: 600, color: "#5a5557" }}>
                  <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", lineHeight: 1.1, color: "#1c1c1c" }}>
                    Workshop Starter
                  </span>
                  <span style={{ display: "block", fontSize: "17px", fontWeight: 600, color: "#1c1c1c", marginTop: "4px" }}>
                    ₹999 a month
                  </span>
                  <span className="tg" style={{ display: "block", fontWeight: 400, fontSize: "16px", lineHeight: 1.35 }}>
                    The daily work and the money
                  </span>
                </th>
                <th scope="col" style={{ verticalAlign: "top", width: "28%", textAlign: "left", padding: "10px 16px 10px 16px", borderBottom: "2px solid #1c1c1c", fontSize: "16px", fontWeight: 600, color: "#5a5557" }}>
                  <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", lineHeight: 1.1, color: "#1c1c1c" }}>
                    Workshop Pro
                  </span>
                  <span style={{ display: "block", fontSize: "17px", fontWeight: 600, color: "#1c1c1c", marginTop: "4px" }}>
                    ₹2,499 a month
                  </span>
                  <span className="tg" style={{ display: "block", fontWeight: 400, fontSize: "16px", lineHeight: 1.35 }}>
                    For garages that keep parts or have a bigger team
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Job cards
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  No limit
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  No limit
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Check-in with car photos, damage marks and signature
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Estimates, customer approval and appointments
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  GST bills, UPI payments, dues and expenses
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Closing the day, and GST and Tally files for your CA
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Staff attendance
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Staff logins besides yours
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  5
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  No limit
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Stock, purchases and suppliers
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Service reminders, reviews and complaints
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Salary, advances and incentives
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Reports on earnings, work and stock
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: "17px", lineHeight: 1.55, color: "#5a5557", marginTop: "14px", maxWidth: "70ch" }}>
          Prices are for one garage and GST at 18% is extra: ₹1,178.82 and ₹2,948.82 with GST. You can move between the two plans.
        </p>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "10px 32px", alignItems: "center", marginTop: "28px", padding: "20px clamp(18px,2.6vw,32px)", border: "3px solid #1c1c1c", borderTop: "18px solid #5a5557", background: "#f7f5f5" }}>
          <div>
            <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", fontSize: "28px" }}>
              Dealership: coming soon
            </h2>
            <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", marginTop: "4px" }}>
              A separate plan for car and bike dealers. The price is not decided yet.
            </p>
          </div>
          <a className="lk" href="mailto:support@keplix.co.in" style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", fontWeight: 600, fontSize: "17px", textUnderlineOffset: "4px" }}>
            Write to us about it
          </a>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="questions" style={{ padding: "clamp(44px,5.5vw,76px) 0", borderTop: "1px solid #e5dfe0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "minmax(0,4fr) minmax(0,8fr)", gap: "20px 48px" }}>
          <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance" }}>
            Questions garages ask
          </h2>
          <div>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Does KEPLIX take a cut of my payments?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                No. The customer pays your own UPI ID, and the money goes straight to your bank. KEPLIX only charges for the plan.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Can my staff use it in Hindi?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                Yes. The app screens switch between English and Hindi. Bills and the pages your customers open are in English.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Do I need a computer?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                No. It runs in the browser on any phone. A computer works too.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                How do mechanics sign in?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                With their mobile number and a 6-digit PIN they choose. They see their own jobs, not your prices or your takings.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                What happens after the 30 free days?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                You pick Workshop Starter or Workshop Pro. Until you do, you can open and download everything you saved, but you cannot add new work. Nothing is deleted because the free days ended.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                How do I pay for a plan?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                By UPI, one month at a time. Nothing is charged automatically.
              </p>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section style={{ background: "#c8102e", color: "#fff", padding: "clamp(40px,5vw,64px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box", textAlign: "center" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", maxWidth: "22ch", margin: "0 auto" }}>
          Put the next car that comes in on KEPLIX
        </h2>
        <p style={{ fontSize: "18px", lineHeight: 1.5, margin: "10px auto 24px", maxWidth: "52ch" }}>
          Sign up with your phone, add the number plate, and send your first estimate today.
        </p>
        <Link className="b bw" href="/signup" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "19px", lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#fff", color: "#9d0c24", border: "2px solid #fff" }}>
          Start free
        </Link>
      </div>
    </section>
  );
}
