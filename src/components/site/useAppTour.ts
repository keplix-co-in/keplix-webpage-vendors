import { useEffect, useState, type ChangeEvent } from "react";

const RED = "#c8102e", GREEN = "#146c3a", INK = "#1c1c1c";
const START = {
  tb: 1, x0: true, x1: false, x2: false, xs: false, e0: true, e1: true, e2: false, eOk: false,
  bi: false, us: 0, dw: -1, cv: "3500", k0: 3, k1: 18, k2: 4, rr: 0,
};
/** What the till should hold, and the smallest stock before an item counts as low, in the sample. */
const EXPECTED_CASH = 3500, LOW = [2, 6, 3];
/** The five sample rows of the staff screen, for owner, manager, accountant and mechanic. */
const ROLES = [[1, 1, 1, 1], [1, 1, 0, 0], [1, 1, 0, 1], [1, 1, 0, 0], [1, 0, 0, 0]];

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const choice = (on: boolean) => ({ on, bd: on ? INK : "#e5dfe0", bg: on ? INK : "#fff", fg: on ? "#fff" : INK });

/** State of the phone people can try on the home page. The short names match the holes in the design board. */
export function useAppTour() {
  const [s, setS] = useState(START);
  const set = (o: Partial<typeof START>) => () => setS((p) => ({ ...p, ...o }));

  // Shows each screen once while the phone is in view, and stops for good at the first touch.
  useEffect(() => {
    const el = document.getElementById("app");
    if (!el || !window.IntersectionObserver || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let n = 0, inView = false;
    const io = new IntersectionObserver((e) => { inView = e[e.length - 1].isIntersecting; }, { threshold: 0.5 });
    const timer = setInterval(() => {
      if (!inView) return;
      if (++n > 8) return stop();
      setS((p) => ({ ...p, tb: (p.tb + 1) % 8 }));
    }, 3200);
    const touches = ["pointerdown", "focusin", "click"] as const;
    function stop() {
      clearInterval(timer);
      io.disconnect();
      touches.forEach((t) => el!.removeEventListener(t, stop));
    }
    touches.forEach((t) => el.addEventListener(t, stop));
    io.observe(el);
    return stop;
  }, []);

  const marks = [s.x0, s.x1, s.x2].filter(Boolean).length;
  const total = (s.e0 ? 2000 : 0) + (s.e1 ? 800 : 0) + (s.e2 ? 450 : 0);
  const diff = (parseInt(s.cv, 10) || 0) - EXPECTED_CASH;
  const tab = (i: number) => s.tb === i;
  const fill = (on: boolean) => (on ? RED : "#fff"), text = (on: boolean) => (on ? "#fff" : INK);
  const role = (i: number) => !!ROLES[i][s.rr];
  const takeOne = (k: "k0" | "k1" | "k2") => () => setS((p) => ({ ...p, [k]: Math.max(0, p[k] - 1) }));

  return {
    t0: tab(0), tg0: set({ tb: 0 }), ta0: tab(0), tb0: fill(tab(0)), tc0: text(tab(0)), tl0: fill(tab(0)),
    t1: tab(1), tg1: set({ tb: 1 }), ta1: tab(1), tb1: fill(tab(1)), tc1: text(tab(1)), tl1: fill(tab(1)),
    t2: tab(2), tg2: set({ tb: 2 }), ta2: tab(2), tb2: fill(tab(2)), tc2: text(tab(2)), tl2: fill(tab(2)),
    t3: tab(3), tg3: set({ tb: 3 }), ta3: tab(3), tb3: fill(tab(3)), tc3: text(tab(3)), tl3: fill(tab(3)),
    t4: tab(4), tg4: set({ tb: 4 }), ta4: tab(4), tb4: fill(tab(4)), tc4: text(tab(4)), tl4: fill(tab(4)),
    t5: tab(5), tg5: set({ tb: 5 }), ta5: tab(5), tb5: fill(tab(5)), tc5: text(tab(5)), tl5: fill(tab(5)),
    t6: tab(6), tg6: set({ tb: 6 }), ta6: tab(6), tb6: fill(tab(6)), tc6: text(tab(6)), tl6: fill(tab(6)),
    t7: tab(7), tg7: set({ tb: 7 }), ta7: tab(7), tb7: fill(tab(7)), tc7: text(tab(7)), tl7: fill(tab(7)),
    xf0: () => setS((p) => ({ ...p, x0: !p.x0 })), xc0: fill(s.x0), xt0: text(s.x0), xa0: s.x0,
    xf1: () => setS((p) => ({ ...p, x1: !p.x1 })), xc1: fill(s.x1), xt1: text(s.x1), xa1: s.x1,
    xf2: () => setS((p) => ({ ...p, x2: !p.x2 })), xc2: fill(s.x2), xt2: text(s.x2), xa2: s.x2,
    xN: marks === 1 ? "1 mark noted" : marks + " marks noted", xs: s.xs, xq: !s.xs, xS: set({ xs: true }), xR: set({ xs: false }),
    e0: s.e0, eT0: () => setS((p) => ({ ...p, e0: !p.e0, eOk: false })), eC0: s.e0 ? GREEN : "#fff", eA0: s.e0,
    e1: s.e1, eT1: () => setS((p) => ({ ...p, e1: !p.e1, eOk: false })), eC1: s.e1 ? GREEN : "#fff", eA1: s.e1,
    e2: s.e2, eT2: () => setS((p) => ({ ...p, e2: !p.e2, eOk: false })), eC2: s.e2 ? GREEN : "#fff", eA2: s.e2,
    eSum: inr(total), eOk: s.eOk, eNo: !s.eOk, eGo: () => setS((p) => ({ ...p, eOk: total > 0 })), eBack: set({ eOk: false }),
    bS: !s.bi, bI: s.bi, bs: choice(!s.bi), bo: choice(s.bi), bSet: set({ bi: false }), bIet: set({ bi: true }),
    u0: s.us === 0, u1: s.us === 1, u2: s.us === 2, uN: () => setS((p) => ({ ...p, us: (p.us + 1) % 3 })),
    d0: set({ dw: 0 }), d1: set({ dw: 1 }), d2: set({ dw: 2 }), dA: s.dw === 0, dB: s.dw === 1, dC: s.dw === 2, dZ: s.dw < 0,
    cv: s.cv, cIn: (e: ChangeEvent<HTMLInputElement>) => setS((p) => ({ ...p, cv: e.target.value.replace(/[^0-9]/g, "").slice(0, 6) })),
    cT: diff === 0 ? "The cash matches" : diff < 0 ? inr(-diff) + " short" : inr(diff) + " extra", cB: diff === 0 ? "#e4f3ea" : "#fdecef", cF: diff === 0 ? GREEN : "#9d0c24",
    k0: s.k0, kf0: takeOne("k0"), kL0: s.k0 <= LOW[0], kO0: s.k0 > LOW[0],
    k1: s.k1, kf1: takeOne("k1"), kL1: s.k1 <= LOW[1], kO1: s.k1 > LOW[1],
    k2: s.k2, kf2: takeOne("k2"), kL2: s.k2 <= LOW[2], kO2: s.k2 > LOW[2],
    kR: set({ k0: 3, k1: 18, k2: 4 }),
    rs0: choice(s.rr === 0), rf0: set({ rr: 0 }),
    rs1: choice(s.rr === 1), rf1: set({ rr: 1 }),
    rs2: choice(s.rr === 2), rf2: set({ rr: 2 }),
    rs3: choice(s.rr === 3), rf3: set({ rr: 3 }),
    ry0: role(0), rn0: !role(0),
    ry1: role(1), rn1: !role(1),
    ry2: role(2), rn2: !role(2),
    ry3: role(3), rn3: !role(3),
    ry4: role(4), rn4: !role(4),
  };
}
