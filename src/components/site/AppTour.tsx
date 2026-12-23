"use client";
import { useAppTour } from "./useAppTour";

/** The phone people can try on the home page. Every name and number in it is a sample. The home page design is the "Main" board on the design canvas; keep the two the same. */
export function AppTour() {
  const v = useAppTour();
  return (
    <section id="app" style={{ background: "#fdecef", padding: "clamp(40px,5vw,68px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance" }}>
            What is in the app?
          </h2>
          <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", margin: "10px auto 0" }}>
            Pick one. Then tap inside the phone, it works.
          </p>
        </div>
        <div className="ap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,408px) minmax(0,1fr)", gap: "20px 32px", alignItems: "center" }}>
          <div className="fl" style={{ display: "grid", gap: "14px" }}>
            <button type="button" className="b fx" aria-pressed={v.ta0} onClick={v.tg0} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl0}`, background: v.tb0, color: v.tc0, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M5 4h14v16H5zM9 9l1.500 1.500L13 8M9 15l1.500 1.500L13 14M15.500 9.500H16M15.500 15.500H16" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Take the car in
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  Photos, damage marks, a signature
                </span>
              </span>
            </button>
            <button type="button" className="b fx" aria-pressed={v.ta1} onClick={v.tg1} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl1}`, background: v.tb1, color: v.tc1, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M4 5h16v11H9l-5 4zM8 9h8M8 12h5" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Get the price approved
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  The customer ticks each line
                </span>
              </span>
            </button>
            <button type="button" className="b fx" aria-pressed={v.ta2} onClick={v.tg2} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl2}`, background: v.tb2, color: v.tc2, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Make the GST bill
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  From the approved work
                </span>
              </span>
            </button>
            <button type="button" className="b fx" aria-pressed={v.ta3} onClick={v.tg3} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl3}`, background: v.tb3, color: v.tc3, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Take UPI payments
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  Paid into your own account
                </span>
              </span>
            </button>
          </div>
          <div className="pw">
            <div className="sc" aria-live="polite" style={{ background: "#fff", border: "9px solid #1c1c1c", borderRadius: "38px", minHeight: "650px", boxSizing: "border-box", padding: "12px 2px", display: "grid", alignItems: "center" }}>
              {v.t0 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
                      <div>
                        <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "18px", lineHeight: 1, color: "#000", whiteSpace: "nowrap" }}>
                          <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "4px 4px" }}>
                            IND
                          </span>
                          <span style={{ padding: "6px 8px 5px", letterSpacing: ".04em" }}>
                            DL 8C AB 1234
                          </span>
                        </span>
                        <div style={{ fontSize: "16px", color: "#5a5557", marginTop: "5px", lineHeight: 1.35 }}>
                          Mark what is already damaged. Tap a point.
                        </div>
                      </div>
                    </div>
                    <div style={{ position: "relative", background: "#f7f5f5", borderRadius: "10px", padding: "34px 26px 20px" }}>
                      <svg aria-hidden="true" viewBox="0 0 320 140" style={{ display: "block", width: "100%", height: "auto", overflow: "visible" }}>
                        <ellipse cx="160" cy="135" rx="140" ry="5" fill="#000" opacity=".18" />
                        <path d="M14 112c-6-1-8-6-8-14V84c0-10 6-15 18-17l38-6 40-33c8-6 15-8 26-8h62c12 0 20 3 28 11l32 31 42 7c16 3 22 11 22 25v12c0 5-3 8-8 8z" fill="#cfd6da" />
                        <path d="M14 112c-6-1-8-6-8-14v-6h308v14c0 4-3 6-8 6z" fill="#000" opacity=".09" />
                        <path d="M79 60l30-25c5-4 9-5 16-5h27v30zM162 30h27c9 0 14 2 19 7l24 23h-70z" fill="#23282c" />
                        <path d="M92 56l22-20h10l-20 20zM172 56l12-22h9l-11 22z" fill="#fff" opacity=".22" />
                        <path d="M157 62v46M84 64c-4 16-3 30 2 44M238 64c5 12 4 24 0 30" fill="none" stroke="#000" strokeOpacity=".2" strokeWidth="1.800" />
                        <path d="M168 74h16M96 74h14" stroke="#000" strokeOpacity=".45" strokeWidth="3.500" strokeLinecap="round" />
                        <path d="M284 72l22 5c4 2 6 5 6 9h-14c-8 0-13-6-14-14z" fill="#ffe9a8" />
                        <path d="M7 78h13v12H6z" fill="#e8455c" />
                        <circle cx="72" cy="112" r="29" fill="#111" />
                        <circle cx="248" cy="112" r="29" fill="#111" />
                        <g style={{ transformOrigin: "72px 112px" }}>
                          <circle cx="72" cy="112" r="24" fill="#1c1c1c" />
                          <circle cx="72" cy="112" r="13" fill="#d9d4d5" />
                          <path d="M72 99v26M59 112h26M63 103l18 18M81 103l-18 18" stroke="#6b6668" strokeWidth="2.500" />
                        </g>
                        <g style={{ transformOrigin: "248px 112px" }}>
                          <circle cx="248" cy="112" r="24" fill="#1c1c1c" />
                          <circle cx="248" cy="112" r="13" fill="#d9d4d5" />
                          <path d="M248 99v26M235 112h26M239 103l18 18M257 103l-18 18" stroke="#6b6668" strokeWidth="2.500" />
                        </g>
                      </svg>
                      <button type="button" aria-pressed={v.xa0} aria-label="Front bumper" onClick={v.xf0} className="b" style={{ position: "absolute", left: "72%", top: "56%", width: "46px", height: "46px", borderRadius: "50%", border: "3px solid #c8102e", background: v.xc0, color: v.xt0, display: "grid", placeItems: "center", cursor: "pointer", padding: "0" }}>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                      <button type="button" aria-pressed={v.xa1} aria-label="Windscreen" onClick={v.xf1} className="b" style={{ position: "absolute", left: "59%", top: "27%", width: "46px", height: "46px", borderRadius: "50%", border: "3px solid #c8102e", background: v.xc1, color: v.xt1, display: "grid", placeItems: "center", cursor: "pointer", padding: "0" }}>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                      <button type="button" aria-pressed={v.xa2} aria-label="Rear left door" onClick={v.xf2} className="b" style={{ position: "absolute", left: "32%", top: "54%", width: "46px", height: "46px", borderRadius: "50%", border: "3px solid #c8102e", background: v.xc2, color: v.xt2, display: "grid", placeItems: "center", cursor: "pointer", padding: "0" }}>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                      </button>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Damage
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        {v.xN}
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Belongings
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        Spare wheel, papers
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Photos
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        6
                      </span>
                    </div>
                    {v.xq && (
                      <button type="button" className="b" onClick={v.xS} style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #1c1c1c", background: "#1c1c1c", color: "#fff", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", width: "100%", marginTop: "16px" }}>
                        Customer signs here
                      </button>
                    )}
                    {" "}
                    {v.xs && (
                      <button type="button" onClick={v.xR} aria-label="Signed. Tap to clear" style={{ display: "block", width: "100%", height: "64px", marginTop: "12px", background: "#fff", border: "2px dashed #146c3a", borderRadius: "8px", cursor: "pointer", padding: "4px" }}>
                        <svg aria-hidden="true" viewBox="0 0 220 50" width="180" height="44">
                          <path className="sig" pathLength="1" d="M10 34c10-26 18-28 20-14s-12 22-4 20 14-18 20-16-4 14 4 14 10-16 16-15 0 14 7 13 8-24 14-28 2 34 8 28 12-16 18-14 2 12 10 10 22-10 60-12" fill="none" stroke="#0b3d91" strokeWidth="2.600" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              )}
              {v.t1 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ position: "relative" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
                        <div>
                          <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "18px", lineHeight: 1, color: "#000", whiteSpace: "nowrap" }}>
                            <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "4px 4px" }}>
                              IND
                            </span>
                            <span style={{ padding: "6px 8px 5px", letterSpacing: ".04em" }}>
                              DL 8C AB 1234
                            </span>
                          </span>
                          <div style={{ fontSize: "16px", color: "#5a5557", marginTop: "5px", lineHeight: 1.35 }}>
                            The estimate, on the customer’s phone
                          </div>
                        </div>
                      </div>
                      <p style={{ fontSize: "17px", lineHeight: 1.45, marginBottom: "6px" }}>
                        Tick the work you want done.
                      </p>
                      <button type="button" role="checkbox" aria-checked={v.eA0} onClick={v.eT0} style={{ display: "flex", width: "100%", alignItems: "center", gap: "12px", minHeight: "54px", background: "none", border: "0", borderBottom: "1px solid #e5dfe0", padding: "4px 0", fontSize: "18px", textAlign: "left", color: "#1c1c1c", cursor: "pointer" }}>
                        <span style={{ width: "26px", height: "26px", borderRadius: "6px", border: "2px solid #146c3a", background: v.eC0, display: "grid", placeItems: "center", boxSizing: "border-box", flex: "none" }}>
                          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M5 12.500l4.500 4.500L19 7" />
                          </svg>
                        </span>
                        <span style={{ flex: 1, minWidth: "0" }}>
                          Front brake pads
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          ₹2,000
                        </span>
                      </button>
                      <button type="button" role="checkbox" aria-checked={v.eA1} onClick={v.eT1} style={{ display: "flex", width: "100%", alignItems: "center", gap: "12px", minHeight: "54px", background: "none", border: "0", borderBottom: "1px solid #e5dfe0", padding: "4px 0", fontSize: "18px", textAlign: "left", color: "#1c1c1c", cursor: "pointer" }}>
                        <span style={{ width: "26px", height: "26px", borderRadius: "6px", border: "2px solid #146c3a", background: v.eC1, display: "grid", placeItems: "center", boxSizing: "border-box", flex: "none" }}>
                          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M5 12.500l4.500 4.500L19 7" />
                          </svg>
                        </span>
                        <span style={{ flex: 1, minWidth: "0" }}>
                          Fitting the pads
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          ₹800
                        </span>
                      </button>
                      <button type="button" role="checkbox" aria-checked={v.eA2} onClick={v.eT2} style={{ display: "flex", width: "100%", alignItems: "center", gap: "12px", minHeight: "54px", background: "none", border: "0", borderBottom: "1px solid #e5dfe0", padding: "4px 0", fontSize: "18px", textAlign: "left", color: "#1c1c1c", cursor: "pointer" }}>
                        <span style={{ width: "26px", height: "26px", borderRadius: "6px", border: "2px solid #146c3a", background: v.eC2, display: "grid", placeItems: "center", boxSizing: "border-box", flex: "none" }}>
                          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M5 12.500l4.500 4.500L19 7" />
                          </svg>
                        </span>
                        <span style={{ flex: 1, minWidth: "0" }}>
                          Wiper blades
                        </span>
                        <span style={{ fontWeight: 600 }}>
                          ₹450
                        </span>
                      </button>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "16px", paddingTop: "12px", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "26px", lineHeight: 1.1 }}>
                        <span>
                          Total before GST
                        </span>
                        <span>
                          {v.eSum}
                        </span>
                      </div>
                      {v.eNo && (
                        <button type="button" className="b" onClick={v.eGo} style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #146c3a", background: "#146c3a", color: "#fff", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", width: "100%", marginTop: "16px" }}>
                          Approve this work
                        </button>
                      )}
                      {" "}
                      {v.eOk && (
                        <div>
                          <div className="stamp" style={{ position: "absolute", right: "14px", bottom: "86px", transform: "rotate(-8deg)", border: "4px solid #146c3a", color: "#146c3a", background: "rgba(255,255,255,.9)", borderRadius: "8px", padding: "4px 14px 0", fontFamily: "var(--kx-head)", fontWeight: 800, fontStretch: "115%", fontSize: "30px", lineHeight: 1.25 }}>
                            Approved
                          </div>
                          <button type="button" className="b" onClick={v.eBack} style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", width: "100%", marginTop: "16px", borderColor: "#1c1c1c" }}>
                            Change it
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {v.t2 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", borderBottom: "2px solid #1c1c1c", paddingBottom: "10px", marginBottom: "4px" }}>
                      <div style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.15 }}>
                        Tax invoice
                        <div style={{ fontFamily: "Mukta,sans-serif", fontWeight: 400, fontSize: "16px", color: "#5a5557", marginTop: "4px" }}>
                          Sample bill
                        </div>
                      </div>
                      <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "15px", lineHeight: 1, color: "#000", whiteSpace: "nowrap", alignSelf: "flex-start" }}>
                        <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "3px 3px" }}>
                          IND
                        </span>
                        <span style={{ padding: "5px 7px 4px", letterSpacing: ".04em" }}>
                          DL 8C AB 1234
                        </span>
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Front brake pads
                        <br />
                        <span style={{ fontSize: "15px", color: "#5a5557" }}>
                          HSN 8708
                        </span>
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        ₹2,000
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Fitting the pads
                        <br />
                        <span style={{ fontSize: "15px", color: "#5a5557" }}>
                          SAC 9987
                        </span>
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        ₹800
                      </span>
                    </div>
                    {v.bS && (
                      <div className="pop">
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                          <span style={{ minWidth: "0" }}>
                            CGST 9%
                          </span>
                          <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                            ₹252
                          </span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                          <span style={{ minWidth: "0" }}>
                            SGST 9%
                          </span>
                          <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                            ₹252
                          </span>
                        </div>
                      </div>
                    )}
                    {v.bI && (
                      <div className="pop">
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                          <span style={{ minWidth: "0" }}>
                            IGST 18%
                          </span>
                          <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                            ₹504
                          </span>
                        </div>
                      </div>
                    )}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "16px", paddingTop: "12px", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "26px", lineHeight: 1.1 }}>
                      <span>
                        Total
                      </span>
                      <span>
                        ₹3,304
                      </span>
                    </div>
                    <p style={{ fontSize: "16px", margin: "16px 0 8px", color: "#5a5557" }}>
                      Where is the customer registered?
                    </p>
                    <div role="group" className="" style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                      <button type="button" className="b" onClick={v.bSet} aria-pressed={v.bs.on} style={{ flex: "1 1 auto", minHeight: "44px", borderRadius: "8px", border: `2px solid ${v.bs.bd}`, background: v.bs.bg, color: v.bs.fg, fontWeight: 600, fontSize: "16px", padding: "2px 12px", cursor: "pointer" }}>
                        Same state
                      </button>
                      <button type="button" className="b" onClick={v.bIet} aria-pressed={v.bo.on} style={{ flex: "1 1 auto", minHeight: "44px", borderRadius: "8px", border: `2px solid ${v.bo.bd}`, background: v.bo.bg, color: v.bo.fg, fontWeight: 600, fontSize: "16px", padding: "2px 12px", cursor: "pointer" }}>
                        Another state
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {v.t3 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ position: "relative", minHeight: "392px", display: "flex", flexDirection: "column" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
                        <div>
                          <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "18px", lineHeight: 1, color: "#000", whiteSpace: "nowrap" }}>
                            <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "4px 4px" }}>
                              IND
                            </span>
                            <span style={{ padding: "6px 8px 5px", letterSpacing: ".04em" }}>
                              DL 8C AB 1234
                            </span>
                          </span>
                          <div style={{ fontSize: "16px", color: "#5a5557", marginTop: "5px", lineHeight: 1.35 }}>
                            Bill to pay
                          </div>
                        </div>
                        <span style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "30px", lineHeight: 1 }}>
                          ₹3,304
                        </span>
                      </div>
                      {v.u0 && (
                        <div className="pop" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                          <svg role="img" aria-label="Sample QR code" viewBox="0 0 25 25" width="196" height="196" shapeRendering="crispEdges" style={{ display: "block", margin: "0 auto", border: "10px solid #fff", outline: "1px solid #e5dfe0" }}>
                            <path fill="#000" fillRule="evenodd" d="M8 0h1v1h-1zM10 0h6v1h-6zM8 1h1v1h-1zM11 1h1v1h-1zM16 1h1v1h-1zM8 2h3v1h-3zM12 2h1v1h-1zM15 2h1v1h-1zM8 3h1v1h-1zM11 3h6v1h-6zM11 4h1v1h-1zM14 4h1v1h-1zM16 4h1v1h-1zM8 5h1v1h-1zM11 5h1v1h-1zM14 5h2v1h-2zM8 6h2v1h-2zM11 6h1v1h-1zM14 6h2v1h-2zM11 7h1v1h-1zM14 7h3v1h-3zM0 8h1v1h-1zM4 8h2v1h-2zM8 8h1v1h-1zM11 8h2v1h-2zM18 8h1v1h-1zM20 8h1v1h-1zM22 8h2v1h-2zM1 9h1v1h-1zM5 9h1v1h-1zM10 9h1v1h-1zM12 9h5v1h-5zM21 9h1v1h-1zM23 9h2v1h-2zM1 10h1v1h-1zM3 10h2v1h-2zM7 10h3v1h-3zM15 10h2v1h-2zM18 10h1v1h-1zM21 10h4v1h-4zM1 11h1v1h-1zM3 11h1v1h-1zM6 11h1v1h-1zM8 11h1v1h-1zM11 11h1v1h-1zM13 11h2v1h-2zM16 11h1v1h-1zM18 11h2v1h-2zM21 11h3v1h-3zM0 12h1v1h-1zM3 12h2v1h-2zM6 12h1v1h-1zM11 12h3v1h-3zM16 12h1v1h-1zM21 12h2v1h-2zM24 12h1v1h-1zM1 13h1v1h-1zM3 13h1v1h-1zM7 13h1v1h-1zM9 13h1v1h-1zM16 13h1v1h-1zM23 13h2v1h-2zM0 14h1v1h-1zM3 14h2v1h-2zM7 14h2v1h-2zM14 14h5v1h-5zM21 14h1v1h-1zM23 14h2v1h-2zM0 15h4v1h-4zM5 15h1v1h-1zM7 15h5v1h-5zM13 15h1v1h-1zM15 15h1v1h-1zM17 15h1v1h-1zM19 15h2v1h-2zM4 16h3v1h-3zM8 16h2v1h-2zM12 16h2v1h-2zM20 16h5v1h-5zM8 17h4v1h-4zM15 17h2v1h-2zM19 17h4v1h-4zM9 18h2v1h-2zM12 18h1v1h-1zM16 18h2v1h-2zM21 18h2v1h-2zM9 19h1v1h-1zM12 19h1v1h-1zM14 19h10v1h-10zM10 20h4v1h-4zM15 20h1v1h-1zM17 20h2v1h-2zM20 20h1v1h-1zM23 20h1v1h-1zM10 21h2v1h-2zM13 21h3v1h-3zM20 21h1v1h-1zM24 21h1v1h-1zM9 22h3v1h-3zM13 22h1v1h-1zM17 22h1v1h-1zM22 22h3v1h-3zM9 23h1v1h-1zM13 23h1v1h-1zM15 23h4v1h-4zM8 24h1v1h-1zM12 24h1v1h-1zM16 24h2v1h-2zM20 24h1v1h-1zM23 24h2v1h-2zM0 0h7v7h-7zM1 1v5h5v-5zM2 2h3v3h-3zM18 0h7v7h-7zM19 1v5h5v-5zM20 2h3v3h-3zM0 18h7v7h-7zM1 19v5h5v-5zM2 20h3v3h-3z" />
                          </svg>
                          <p style={{ textAlign: "center", fontSize: "17px", lineHeight: 1.45, margin: "12px 0 14px" }}>
                            Scan with any UPI app. The money goes straight to the garage.
                          </p>
                          <button type="button" className="b" onClick={v.uN} style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #1c1c1c", background: "#1c1c1c", color: "#fff", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", width: "100%", marginTop: "auto" }}>
                            I have paid
                          </button>
                        </div>
                      )}
                      {" "}
                      {v.u1 && (
                        <div className="pop" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                          <p style={{ fontSize: "18px", lineHeight: 1.5, margin: "8px 0 14px" }}>
                            The customer sends the 12-digit UTR number from their UPI app:
                          </p>
                          <div style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "30px", letterSpacing: ".06em", border: "2px solid #1c1c1c", borderRadius: "8px", padding: "14px 12px 8px", textAlign: "center" }}>
                            4123 4567 0281
                          </div>
                          <p style={{ fontSize: "17px", lineHeight: 1.5, margin: "14px 0" }}>
                            Now you find the same amount and number in your bank app, and confirm.
                          </p>
                          <button type="button" className="b" onClick={v.uN} style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #146c3a", background: "#146c3a", color: "#fff", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", width: "100%", marginTop: "auto" }}>
                            Confirm payment
                          </button>
                        </div>
                      )}
                      {" "}
                      {v.u2 && (
                        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                            <span style={{ minWidth: "0" }}>
                              Bill
                            </span>
                            <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                              ₹3,304
                            </span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                            <span style={{ minWidth: "0" }}>
                              Received by UPI
                            </span>
                            <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                              ₹3,304
                            </span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                            <span style={{ minWidth: "0" }}>
                              Left to pay
                            </span>
                            <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                              ₹0
                            </span>
                          </div>
                          <div className="stamp" style={{ position: "absolute", right: "14px", bottom: "86px", transform: "rotate(-8deg)", border: "4px solid #146c3a", color: "#146c3a", background: "rgba(255,255,255,.9)", borderRadius: "8px", padding: "4px 14px 0", fontFamily: "var(--kx-head)", fontWeight: 800, fontStretch: "115%", fontSize: "30px", lineHeight: 1.25 }}>
                            Paid
                          </div>
                          <button type="button" className="b" onClick={v.uN} style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", width: "100%", marginTop: "auto", borderColor: "#1c1c1c" }}>
                            See it again
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {v.t4 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", paddingBottom: "8px", borderBottom: "2px solid #1c1c1c" }}>
                      <span>
                        Customer dues
                      </span>
                      <span>
                        ₹6,650
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "9px 0", borderBottom: "1px solid #e5dfe0" }}>
                      <span style={{ flex: 1, minWidth: "0", fontSize: "18px", lineHeight: 1.3, fontWeight: 600 }}>
                        Sunita Rao
                        <span style={{ display: "block", fontWeight: 400, fontSize: "16px", color: "#5a5557" }}>
                          ₹1,200, 12 days
                        </span>
                      </span>
                      <button type="button" className="b" onClick={v.d0} aria-label="Remind Sunita Rao" style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", borderColor: "#1c1c1c" }}>
                        Remind
                      </button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "9px 0", borderBottom: "1px solid #e5dfe0" }}>
                      <span style={{ flex: 1, minWidth: "0", fontSize: "18px", lineHeight: 1.3, fontWeight: 600 }}>
                        Harpreet Singh
                        <span style={{ display: "block", fontWeight: 400, fontSize: "16px", color: "#5a5557" }}>
                          ₹4,850, 31 days
                        </span>
                      </span>
                      <button type="button" className="b" onClick={v.d1} aria-label="Remind Harpreet Singh" style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", borderColor: "#1c1c1c" }}>
                        Remind
                      </button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "9px 0", borderBottom: "1px solid #e5dfe0" }}>
                      <span style={{ flex: 1, minWidth: "0", fontSize: "18px", lineHeight: 1.3, fontWeight: 600 }}>
                        Anil Verma
                        <span style={{ display: "block", fontWeight: 400, fontSize: "16px", color: "#5a5557" }}>
                          ₹600, 3 days
                        </span>
                      </span>
                      <button type="button" className="b" onClick={v.d2} aria-label="Remind Anil Verma" style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", borderColor: "#1c1c1c" }}>
                        Remind
                      </button>
                    </div>
                    <div style={{ minHeight: "138px", paddingTop: "14px" }}>
                      {v.dZ && (
                        <p style={{ fontSize: "17px", lineHeight: 1.5, color: "#5a5557" }}>
                          Tap Remind. WhatsApp opens with the message ready, and you press send.
                        </p>
                      )}
                      {" "}
                      {v.dA && (
                        <div className="pop" style={{ background: "#dcf8c6", borderRadius: "12px 2px 12px 12px", padding: "10px 14px", fontSize: "17px", lineHeight: 1.45, marginLeft: "auto", maxWidth: "92%", boxSizing: "border-box" }}>
                          Hello Sunita Rao, ₹1,200 is left to pay on your bill. Please pay by UPI or cash when you can. Thank you.
                        </div>
                      )}
                      {v.dB && (
                        <div className="pop" style={{ background: "#dcf8c6", borderRadius: "12px 2px 12px 12px", padding: "10px 14px", fontSize: "17px", lineHeight: 1.45, marginLeft: "auto", maxWidth: "92%", boxSizing: "border-box" }}>
                          Hello Harpreet Singh, ₹4,850 is left to pay on your bill. Please pay by UPI or cash when you can. Thank you.
                        </div>
                      )}
                      {v.dC && (
                        <div className="pop" style={{ background: "#dcf8c6", borderRadius: "12px 2px 12px 12px", padding: "10px 14px", fontSize: "17px", lineHeight: 1.45, marginLeft: "auto", maxWidth: "92%", boxSizing: "border-box" }}>
                          Hello Anil Verma, ₹600 is left to pay on your bill. Please pay by UPI or cash when you can. Thank you.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {v.t5 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", paddingBottom: "8px", borderBottom: "2px solid #1c1c1c" }}>
                      Close the day
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        In the drawer this morning
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        ₹1,500
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Cash received
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        ₹3,200
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35 }}>
                      <span style={{ minWidth: "0" }}>
                        Cash spent
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        ₹1,200
                      </span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: "16px", padding: "9px 0", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.35, fontWeight: 600 }}>
                      <span style={{ minWidth: "0" }}>
                        Should be there
                      </span>
                      <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                        ₹3,500
                      </span>
                    </div>
                    <label style={{ display: "block", fontSize: "17px", fontWeight: 600, marginTop: "14px" }}>
                      How much did you count?
                      <input inputMode="numeric" value={v.cv} onChange={v.cIn} style={{ display: "block", width: "100%", boxSizing: "border-box", height: "54px", marginTop: "6px", border: "2px solid #1c1c1c", borderRadius: "8px", padding: "0 14px", fontSize: "24px", fontWeight: 600, color: "#1c1c1c", background: "#fff" }} />
                    </label>
                    <div role="status" style={{ marginTop: "12px", padding: "12px 14px", borderRadius: "8px", background: v.cB, color: v.cF, fontWeight: 700, fontSize: "18px", transition: "background .2s" }}>
                      {v.cT}
                    </div>
                  </div>
                </div>
              )}
              {v.t6 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", paddingBottom: "8px", borderBottom: "2px solid #1c1c1c" }}>
                      Parts stock
                    </div>
                    <div style={{ padding: "12px 0", borderBottom: "1px solid #e5dfe0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "18px", fontWeight: 600 }}>
                        <span>
                          Front brake pads, Swift
                        </span>
                        <span>
                          {v.k0}{" left"}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginTop: "6px" }}>
                        {v.kO0 && (
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "99px", background: "#e4f3ea", color: "#146c3a", fontWeight: 600, fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap" }}>
                            Enough
                          </span>
                        )}
                        {v.kL0 && (
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "99px", background: "#fdecef", color: "#9d0c24", fontWeight: 600, fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap" }}>
                            Low, minimum is 2
                          </span>
                        )}
                        <button type="button" className="b" onClick={v.kf0} aria-label="Use one Front brake pads, Swift" style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", borderColor: "#1c1c1c" }}>
                          Use one on a job
                        </button>
                      </div>
                    </div>
                    <div style={{ padding: "12px 0", borderBottom: "1px solid #e5dfe0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "18px", fontWeight: 600 }}>
                        <span>
                          Engine oil 5W-30, 1 L
                        </span>
                        <span>
                          {v.k1}{" left"}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginTop: "6px" }}>
                        {v.kO1 && (
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "99px", background: "#e4f3ea", color: "#146c3a", fontWeight: 600, fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap" }}>
                            Enough
                          </span>
                        )}
                        {v.kL1 && (
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "99px", background: "#fdecef", color: "#9d0c24", fontWeight: 600, fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap" }}>
                            Low, minimum is 6
                          </span>
                        )}
                        <button type="button" className="b" onClick={v.kf1} aria-label="Use one Engine oil 5W-30, 1 L" style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", borderColor: "#1c1c1c" }}>
                          Use one on a job
                        </button>
                      </div>
                    </div>
                    <div style={{ padding: "12px 0", borderBottom: "1px solid #e5dfe0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontSize: "18px", fontWeight: 600 }}>
                        <span>
                          Wiper blades, pair
                        </span>
                        <span>
                          {v.k2}{" left"}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", marginTop: "6px" }}>
                        {v.kO2 && (
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "99px", background: "#e4f3ea", color: "#146c3a", fontWeight: 600, fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap" }}>
                            Enough
                          </span>
                        )}
                        {v.kL2 && (
                          <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: "99px", background: "#fdecef", color: "#9d0c24", fontWeight: 600, fontSize: "15px", lineHeight: 1.4, whiteSpace: "nowrap" }}>
                            Low, minimum is 3
                          </span>
                        )}
                        <button type="button" className="b" onClick={v.kf2} aria-label="Use one Wiper blades, pair" style={{ minHeight: "46px", boxSizing: "border-box", borderRadius: "8px", border: "2px solid #fff", background: "#fff", color: "#1c1c1c", fontWeight: 600, fontSize: "17px", padding: "4px 16px", cursor: "pointer", borderColor: "#1c1c1c" }}>
                          Use one on a job
                        </button>
                      </div>
                    </div>
                    <button type="button" onClick={v.kR} className="lk" style={{ minHeight: "44px", background: "none", border: "0", padding: "8px 0 0", fontSize: "16px", fontWeight: 600, color: "#1c1c1c", cursor: "pointer" }}>
                      Fill the shelf again
                    </button>
                  </div>
                </div>
              )}
              {v.t7 && (
                <div className="pop" style={{ width: "100%", minWidth: "0" }}>
                  <div style={{ background: "#fff", color: "#1c1c1c", borderRadius: "10px", border: "1px solid #e5dfe0", boxShadow: "0 18px 40px -18px rgba(60,0,12,.45)", padding: "clamp(16px,2.2vw,24px)", width: "100%", maxWidth: "460px", boxSizing: "border-box", margin: "0 auto" }}>
                    <div role="group" className="sg4" style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "16px" }}>
                      <button type="button" className="b" onClick={v.rf0} aria-pressed={v.rs0.on} style={{ flex: "1 1 auto", minHeight: "44px", borderRadius: "8px", border: `2px solid ${v.rs0.bd}`, background: v.rs0.bg, color: v.rs0.fg, fontWeight: 600, fontSize: "16px", padding: "2px 12px", cursor: "pointer" }}>
                        Owner
                      </button>
                      <button type="button" className="b" onClick={v.rf1} aria-pressed={v.rs1.on} style={{ flex: "1 1 auto", minHeight: "44px", borderRadius: "8px", border: `2px solid ${v.rs1.bd}`, background: v.rs1.bg, color: v.rs1.fg, fontWeight: 600, fontSize: "16px", padding: "2px 12px", cursor: "pointer" }}>
                        Manager
                      </button>
                      <button type="button" className="b" onClick={v.rf2} aria-pressed={v.rs2.on} style={{ flex: "1 1 auto", minHeight: "44px", borderRadius: "8px", border: `2px solid ${v.rs2.bd}`, background: v.rs2.bg, color: v.rs2.fg, fontWeight: 600, fontSize: "16px", padding: "2px 12px", cursor: "pointer" }}>
                        Mechanic
                      </button>
                      <button type="button" className="b" onClick={v.rf3} aria-pressed={v.rs3.on} style={{ flex: "1 1 auto", minHeight: "44px", borderRadius: "8px", border: `2px solid ${v.rs3.bd}`, background: v.rs3.bg, color: v.rs3.fg, fontWeight: 600, fontSize: "16px", padding: "2px 12px", cursor: "pointer" }}>
                        Customer
                      </button>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", marginBottom: "12px" }}>
                      <div>
                        <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "18px", lineHeight: 1, color: "#000", whiteSpace: "nowrap" }}>
                          <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "4px 4px" }}>
                            IND
                          </span>
                          <span style={{ padding: "6px 8px 5px", letterSpacing: ".04em" }}>
                            DL 8C AB 1234
                          </span>
                        </span>
                        <div style={{ fontSize: "16px", color: "#5a5557", marginTop: "5px", lineHeight: 1.35 }}>
                          One job, seen by different people
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", minHeight: "50px", borderBottom: "1px solid #e5dfe0", fontSize: "17px" }}>
                      <span>
                        The work and photos
                      </span>
                      {v.ry0 && (
                        <span className="pop" style={{ fontWeight: 600, textAlign: "right" }}>
                          Brake pads, 6 photos
                        </span>
                      )}
                      {v.rn0 && (
                        <span className="pop" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#9d0c24", background: "#fdecef", borderRadius: "6px", padding: "3px 10px" }}>
                          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" />
                          </svg>
                          Hidden
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", minHeight: "50px", borderBottom: "1px solid #e5dfe0", fontSize: "17px" }}>
                      <span>
                        Customer’s phone
                      </span>
                      {v.ry1 && (
                        <span className="pop" style={{ fontWeight: 600, textAlign: "right" }}>
                          98xxx xx210
                        </span>
                      )}
                      {v.rn1 && (
                        <span className="pop" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#9d0c24", background: "#fdecef", borderRadius: "6px", padding: "3px 10px" }}>
                          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" />
                          </svg>
                          Hidden
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", minHeight: "50px", borderBottom: "1px solid #e5dfe0", fontSize: "17px" }}>
                      <span>
                        The customer’s bill
                      </span>
                      {v.ry2 && (
                        <span className="pop" style={{ fontWeight: 600, textAlign: "right" }}>
                          ₹3,304
                        </span>
                      )}
                      {v.rn2 && (
                        <span className="pop" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#9d0c24", background: "#fdecef", borderRadius: "6px", padding: "3px 10px" }}>
                          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" />
                          </svg>
                          Hidden
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", minHeight: "50px", borderBottom: "1px solid #e5dfe0", fontSize: "17px" }}>
                      <span>
                        What the part cost you
                      </span>
                      {v.ry3 && (
                        <span className="pop" style={{ fontWeight: 600, textAlign: "right" }}>
                          ₹1,450
                        </span>
                      )}
                      {v.rn3 && (
                        <span className="pop" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#9d0c24", background: "#fdecef", borderRadius: "6px", padding: "3px 10px" }}>
                          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" />
                          </svg>
                          Hidden
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "14px", minHeight: "50px", borderBottom: "1px solid #e5dfe0", fontSize: "17px" }}>
                      <span>
                        Plan and new staff
                      </span>
                      {v.ry4 && (
                        <span className="pop" style={{ fontWeight: 600, textAlign: "right" }}>
                          Settings
                        </span>
                      )}
                      {v.rn4 && (
                        <span className="pop" style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#9d0c24", background: "#fdecef", borderRadius: "6px", padding: "3px 10px" }}>
                          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                            <path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3" />
                          </svg>
                          Hidden
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="fr" style={{ display: "grid", gap: "14px" }}>
            <button type="button" className="b fx" aria-pressed={v.ta4} onClick={v.tg4} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl4}`, background: v.tb4, color: v.tc4, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Collect what is due
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  A polite message, ready to send
                </span>
              </span>
            </button>
            <button type="button" className="b fx" aria-pressed={v.ta5} onClick={v.tg5} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl5}`, background: v.tb5, color: v.tc5, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M3 7h18v11H3zM3 11h18M16 15h2" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Close the day
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  Count the drawer, see the difference
                </span>
              </span>
            </button>
            <button type="button" className="b fx" aria-pressed={v.ta6} onClick={v.tg6} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl6}`, background: v.tb6, color: v.tc6, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Watch your parts
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  Know what is running low
                </span>
              </span>
            </button>
            <button type="button" className="b fx" aria-pressed={v.ta7} onClick={v.tg7} style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%", minHeight: "92px", textAlign: "left", padding: "12px 16px", borderRadius: "14px", border: `2px solid ${v.tl7}`, background: v.tb7, color: v.tc7, cursor: "pointer", boxSizing: "border-box" }}>
              <span className="fi" style={{ display: "inline-flex", flex: "none" }}>
                <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                  <path d="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 5a3 3 0 0 1 0 6M18 14c2 .8 3 3 3 6" />
                </svg>
              </span>
              <span style={{ minWidth: "0" }}>
                <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(18px,1.6vw,22px)", lineHeight: 1.2 }}>
                  Give staff their part
                </span>
                <span className="dk" style={{ display: "block", fontSize: "16px", lineHeight: 1.35, marginTop: "3px" }}>
                  Mechanics never see your prices
                </span>
              </span>
            </button>
          </div>
        </div>
        <p style={{ textAlign: "center", fontSize: "16px", color: "#5a5557", marginTop: "16px" }}>
          Sample jobs and names.
        </p>
      </div>
    </section>
  );
}
