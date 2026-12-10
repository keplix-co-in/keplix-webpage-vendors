import Link from "next/link";
import { dotsNight, Icon, ICON } from "./shared";
import { Faq } from "./Faq";
import { PLANS, rupees } from "./plans";

const H2 = "m-0 text-balance font-heading text-[30px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[44px]";
const yes = (text: string) => ({ text, ok: true });
const no = (text: string) => ({ text, ok: false });
const roles = [
  { name: "Owner", who: "You", rules: [yes("Everything: money, profit, staff, settings"), yes("Edit what every other role can see"), yes("Every change is in the audit log")] },
  { name: "Manager", who: "Service advisor at the counter", rules: [yes("Jobs, estimates and bills"), yes("Discounts up to 10%"), no("Profit, plan and roles")] },
  { name: "Mechanic", who: "Logs in with a PIN", rules: [yes("Only their own jobs"), yes("Photos, voice notes, ask for parts"), no("No prices, no customer phone numbers")] },
  { name: "Accountant", who: "Your CA or munim", rules: [yes("Bills, UPI checks, udhaar"), yes("GST export for returns"), no("No jobs board")] },
];
const shops = ["Car repair", "Two-wheeler", "Denting and painting", "Tyre and battery", "AC repair", "EV and multi-brand"];
export const HOME_FAQS = [
  { q: "Do I need a computer?", a: "No. Garage OS runs in the browser on any Android phone or laptop. Mechanics use their own phones with a PIN. A laptop at the counter is nice to have, not needed." },
  { q: "Do you take a cut from UPI payments?", a: "No. Customers pay straight to your own UPI ID. Garage OS never touches the money, so there is no payment fee from us." },
  { q: "Can my mechanics see my prices?", a: "Only if you allow it. By default mechanics see their own jobs and the work to do, without amounts or customer phone numbers." },
  { q: "Is my data safe? Can I take it out?", a: "Your data is stored on servers in India (Mumbai) and backed up every day. Customers, jobs and bills are yours, on any plan." },
  { q: "What happens after the 30-day trial?", a: "Pick Starter or Business and pay by UPI, or stay on Free. Nothing is deleted either way." },
];

export function Roles() {
  return (
    <section id="roles" className="text-night-text" style={dotsNight}>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-24">
        <div className="flex max-w-[720px] flex-col gap-3.5">
          <span className="text-[13px] font-semibold uppercase tracking-[.08em] text-[#f4b183]">Staff and roles</span>
          <h2 className={H2}>Each person sees only their part of the garage.</h2>
          <p className="m-0 text-lg leading-[1.6] text-night-muted">You decide who sees money, customer phone numbers and reports. Mechanics log in with a 6-digit PIN on their own phone. Change any rule, any time.</p>
          <a href="#roles" className="inline-flex min-h-11 items-center gap-2 font-semibold text-night-text">How staff and roles work<Icon d={ICON.arrow} stroke={1.8} /></a>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(250px,100%),1fr))] gap-4">
          {roles.map((r) => (
            <div key={r.name} className="flex flex-col gap-3.5 rounded-2xl border border-night-line bg-[#221e17] p-[22px]">
              <div className="flex flex-col gap-1"><h3 className="m-0 font-heading text-[22px] font-bold">{r.name}</h3><span className="text-sm text-night-muted">{r.who}</span></div>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {r.rules.map((x) => (
                  <li key={x.text} className={`flex items-start gap-2.5 text-sm leading-[1.45] ${x.ok ? "text-night-text" : "text-night-muted"}`}>
                    <Icon d={x.ok ? ICON.check : ICON.x} size={16} stroke={2.2} className="mt-0.5 flex-none" /><span>{x.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const billLines = [["Front brake pads (set)", "₹2,400.00"], ["Brake job labour", "₹800.00"], ["Disc skimming × 2", "₹600.00"]];
export function UpiSection() {
  const tick = <Icon d={ICON.check} size={20} stroke={2.2} className="mt-[3px] flex-none text-ok-bright" />;
  return (
    <section id="upi">
      <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] items-center gap-14 px-6 py-24">
        <div className="flex flex-col gap-5">
          <span className="text-[13px] font-semibold uppercase tracking-[.08em] text-accent-dark">GST bill + UPI</span>
          <h2 className={H2}>Money goes straight to your bank. We take ₹0 of it.</h2>
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0 text-[17px] leading-[1.55] text-ink-2">
            <li className="flex gap-3">{tick}<span>The customer gets a GST bill on WhatsApp with a Pay button and a QR for your own UPI ID.</span></li>
            <li className="flex gap-3">{tick}<span>Paid from another app? They type the 12-digit UTR and you confirm with one tap.</span></li>
            <li className="flex gap-3">{tick}<span>Not paid today? It goes into udhaar, with a polite WhatsApp reminder when it’s due.</span></li>
          </ul>
          <a href="#upi" className="inline-flex min-h-11 items-center gap-2 font-semibold text-ink">How UPI payments work<Icon d={ICON.arrow} stroke={1.8} /></a>
        </div>
        <div className="flex justify-center">
          <div role="img" aria-label="Example customer bill on a phone with a UPI pay button" className="w-80 max-w-full rounded-[32px] border border-line bg-white p-3.5 shadow-[0_30px_60px_-30px_rgba(23,20,15,.45)]">
            <div className="flex flex-col overflow-hidden rounded-[22px] border border-line">
              <div className="flex flex-col gap-0.5 bg-night px-4 py-3.5 text-night-text"><span className="font-heading text-base font-bold">Example garage</span><span className="text-[11px] text-night-muted">Tax invoice (example)</span></div>
              <div className="flex flex-col gap-2 px-4 py-3.5 text-[13px]">
                {billLines.map(([k, v]) => <div key={k} className="flex justify-between gap-2"><span>{k}</span><span className="tabular-nums">{v}</span></div>)}
                <div className="flex justify-between border-t border-line pt-2 text-ink-2"><span>CGST + SGST 18%</span><span>₹684.00</span></div>
                <div className="flex justify-between font-heading text-xl font-bold"><span>Total</span><span>₹4,484</span></div>
                <span className="mt-1 flex min-h-[46px] items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-white">Pay ₹4,484 with any UPI app</span>
                <span className="text-center text-xs text-muted">Already paid? Enter UTR</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Shops() {
  return (
    <section id="shops" className="border-y border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-6 py-[72px]">
        <h2 className="m-0 font-heading text-[26px] font-bold tracking-[-0.02em] sm:text-[32px]">Made for your kind of garage</h2>
        <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
          {shops.map((s) => <li key={s} className="inline-flex min-h-12 items-center rounded-full border border-line-strong bg-paper px-[18px] text-base font-semibold">{s}</li>)}
        </ul>
      </div>
    </section>
  );
}

export function HomePlans() {
  return (
    <section>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex max-w-[640px] flex-col gap-3">
            <h2 className={H2}>One price for the garage. Not per mechanic.</h2>
            <p className="m-0 text-lg leading-[1.6] text-ink-2">Every plan starts with a 30-day Business trial. After that, stay on Free or pick a plan. GST extra.</p>
          </div>
          <Link href="/pricing" className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-ink no-underline hover:underline">Compare plans<Icon d={ICON.arrow} /></Link>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-4">
          {PLANS.filter((p) => p.monthly !== null).map((p) => (
            <div key={p.key} className={`flex flex-col gap-3.5 rounded-[20px] bg-white p-[26px] ${p.popular ? "border-2 border-accent" : "border border-line"}`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="m-0 font-heading text-[22px] font-bold">{p.name}</h3>
                {p.popular && <span className="rounded-full bg-[#fff0e6] px-2.5 py-[3px] text-xs font-semibold text-accent-dark">Best for garages with staff</span>}
              </div>
              <div className="flex items-baseline gap-1.5"><span className="font-heading text-[44px] font-bold tracking-[-0.03em] tabular-nums">{p.monthly === 0 ? "₹0" : rupees(p.monthly!)}</span><span className="text-[15px] text-muted">{p.monthly === 0 ? "forever" : "/ month"}</span></div>
              <span className="text-[15px] leading-[1.5] text-ink-2">{p.forHome}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HindiBand() {
  return (
    <section className="border-y border-[#fbd5bd] bg-accent-soft" lang="hi">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-6 py-14">
        <div className="flex flex-col gap-2">
          <span className="text-[34px] font-bold text-ink">हिंदी में भी चलता है।</span>
          <span className="text-[17px] text-ink-2" lang="en">Every screen, every WhatsApp message and every bill can be in Hindi. Your mechanics choose their own language.</span>
        </div>
        <Link href="/signup" className="inline-flex min-h-12 items-center rounded-xl bg-ink px-5 text-base font-semibold text-paper no-underline">हिंदी में देखें</Link>
      </div>
    </section>
  );
}

export function HomeFaq() {
  return (
    <section id="faq">
      <div className="mx-auto flex max-w-[860px] flex-col gap-7 px-6 py-24">
        <h2 className="m-0 font-heading text-[30px] font-bold tracking-[-0.03em] sm:text-[40px]">Questions garage owners ask</h2>
        <Faq items={HOME_FAQS} />
        <Link href="/pricing#faq" className="inline-flex min-h-11 items-center self-start text-base font-semibold text-ink">All questions</Link>
      </div>
    </section>
  );
}
