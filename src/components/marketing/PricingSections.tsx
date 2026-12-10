import { CompareTable } from "./PricingTable";
import { Faq } from "./Faq";
import { Icon, ICON } from "./shared";
import { GST_PCT, PLANS, rupees, withGstPaise } from "./plans";

const trialSteps = [
  { n: "1", title: "Day 1 to 30.", body: "You get everything in Business. No card, no catch." },
  { n: "2", title: "Day 30.", body: "Pick Starter or Business and pay by UPI, or move to Free. We remind you 5 days before." },
  { n: "3", title: "Nothing is deleted.", body: "Your jobs, bills and udhaar stay. On Free, features your plan does not include are hidden until you upgrade." },
];
const faqs = [
  { q: "Do you take a cut of my payments?", a: "No. Customers pay your own UPI ID. Garage OS only charges the plan price." },
  { q: "How do I pay for my plan?", a: "By UPI to KEPLIX. Enter the 12-digit UTR and your plan is renewed once we check it." },
  { q: "What happens when the 30-day trial ends?", a: "Pick a plan, or move to Free. Nothing is deleted; modules your plan does not include are hidden until you upgrade." },
  { q: "Is GST added to the price?", a: "Yes, prices exclude 18% GST. You get a GST invoice for your plan." },
  { q: "Can I export my data?", a: "Yes, customers, bills and udhaar can be downloaded at any time, on every plan." },
];
export const PRICING_FAQS = faqs;

/** Everything on Pricing.dc.html below the plan cards. */
export function PricingSections() {
  const biz = PLANS.find((p) => p.key === "business")!.monthly!;
  return (
    <>
      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-5 px-6 py-[72px]">
          <div className="flex flex-col gap-3.5 rounded-[20px] bg-[#d8f3e1] p-8 text-ok">
            <span className="grid size-12 place-items-center rounded-[14px] bg-white text-ok-bright"><Icon d={ICON.cash} size={24} stroke={1.8} /></span>
            <h2 className="m-0 font-heading text-[28px] font-bold leading-[1.1] tracking-[-0.03em] text-[#0e3d22] sm:text-[32px]">Garage OS takes ₹0 from your UPI payments.</h2>
            <p className="m-0 text-[17px] leading-[1.6]">Your customer pays your own UPI ID, for example sharmaauto@okicici. The money goes straight to your bank. We never hold it and never charge a cut. You pay only the plan price.</p>
          </div>
          <div className="flex flex-col gap-3.5 rounded-[20px] bg-[#f2efe8] p-8">
            <span className="text-[13px] font-semibold uppercase tracking-[.08em] text-accent-dark">The 30-day Business trial</span>
            <h2 className="m-0 font-heading text-[28px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[32px]">What happens on day 30?</h2>
            <ol className="m-0 flex list-none flex-col gap-3 p-0">
              {trialSteps.map((t) => (
                <li key={t.n} className="flex items-start gap-3 text-base leading-[1.55] text-ink-2">
                  <span className="grid size-7 flex-none place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">{t.n}</span>
                  <span><strong className="text-ink">{t.title}</strong> {t.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-[1200px] flex-col gap-8 px-6 pb-[72px] pt-24">
          <div className="flex max-w-[700px] flex-col gap-3.5">
            <h2 className="m-0 text-balance font-heading text-[32px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">Compare every plan</h2>
            <p className="m-0 text-[17px] leading-[1.6] text-ink-2">Same list as above, side by side. Business is highlighted.</p>
          </div>
          <CompareTable />
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-5 px-6 py-[72px]">
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-7">
            <h3 className="m-0 font-heading text-2xl font-semibold leading-tight tracking-[-0.02em]">How you pay for your plan</h3>
            <p className="m-0 text-base leading-[1.6] text-ink-2">You pay by UPI to KEPLIX. Scan the QR, pay, then type the 12-digit UTR from your UPI app. Your plan is renewed once we check the payment.</p>
            <span className="self-start rounded-lg bg-[#f2efe8] px-3 py-2 font-mono text-sm font-semibold">UTR 412345670281</span>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-7">
            <h3 className="m-0 font-heading text-2xl font-semibold leading-tight tracking-[-0.02em]">GST is extra</h3>
            <p className="m-0 text-base leading-[1.6] text-ink-2">Every price on this page is without GST. {GST_PCT}% GST is added when you pay. You get a proper GST invoice for the plan, so you can claim it in your own returns.</p>
            <span className="self-start rounded-lg bg-[#f2efe8] px-3 py-2 text-sm font-semibold tabular-nums">{rupees(biz)} + {GST_PCT}% GST = {rupees(withGstPaise(biz))}</span>
          </div>
        </div>
      </section>

      <section id="faq">
        <div className="mx-auto flex max-w-[800px] flex-col gap-6 px-6 py-24">
          <h2 className="m-0 text-balance font-heading text-[32px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[44px]">Billing questions</h2>
          <Faq items={faqs} />
          <a href="#faq" className="inline-flex min-h-11 items-center self-start text-base font-semibold text-ink">All questions</a>
        </div>
      </section>
    </>
  );
}
