import { CtaLink, dotsLight, Icon, ICON, Plate, whatsappHref } from "./shared";

const H2 = "m-0 text-balance font-heading text-[30px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[44px]";
const EYEBROW = "text-[13px] font-semibold uppercase tracking-[.08em] text-accent-dark";

/** Product illustration only: values are example data, labelled as such on the page. */
const heroTiles = [["Cars in garage", "9"], ["Ready for pickup", "3"], ["Collected today", "₹18,240"]];
const heroCols = [
  { title: "Waiting approval", cards: [["HR 51 BK 7730", "AC not cooling"]] },
  { title: "In work", cards: [["DL 8C AF 4421", "Service 40,000 km"], ["PB 10 HF 2290", "Clutch plate"]] },
  { title: "Ready", cards: [["HR 55 AL 6612", "Service + brake shoes"], ["HR 26 CJ 8804", "Bumper dent + paint"]] },
];
const replaces = ["Paper job register", "Carbon bill book", "Udhaar diary", "Car photos lost in WhatsApp chats"];
const steps = [
  ["1", "Car comes in", "Type the plate. Old customer? Their phone, car and last visit fill in.", "HR 26 EB 1092 · Neha · 3 visits", true],
  ["2", "Job card in 30 seconds", "Complaints, photos and a voice note from the mechanic.", "Brake noise · 4 photos · 0:42 voice", false],
  ["3", "Estimate on WhatsApp", "Parts and labour, line by line, sent from the job card.", "5 items · ₹6,950", false],
  ["4", "Customer approves", "They tick what to do on their phone. No calls back and forth.", "3 approved · 1 no · 1 later", false],
  ["5", "GST bill", "Only approved work goes on the bill. CGST and SGST done for you.", "GOS/26-27/0412", true],
  ["6", "Paid or udhaar", "UPI to your bank, cash, or udhaar with a reminder date.", "UPI ₹4,484 · paid", false],
] as const;
export const features = [
  ["Job cards", "Every car, complaint, photo and mechanic on one card. Find any job by plate.", "M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7V21h3.3l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z"],
  ["Estimates and approval", "Send on WhatsApp. The customer approves line by line from their phone.", "M5 12l5 5 9-10"],
  ["GST billing", "Tax invoice or bill of supply, HSN and SAC codes, ready for your CA.", "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4"],
  ["UPI payments", "Pay button and QR for your own UPI ID. No payment fee from us.", "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"],
  ["Udhaar", "Who owes what, since when. One-tap WhatsApp reminders.", "M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM4 17a3 3 0 0 1 3-3h11"],
  ["Daily hisab", "Cash, UPI and expenses for the day. Close the counter in 2 minutes.", "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  ["Staff and roles", "PIN login for mechanics. You choose who sees money and phone numbers.", "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4"],
  ["Parts and stock", "Parts on every job, low-stock alerts and supplier bills.", "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"],
] as const;

export function Hero() {
  const wa = whatsappHref();
  return (
    <section className="border-b border-line" style={dotsLight}>
      <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(480px,100%),1fr))] items-center gap-14 px-6 pb-24 pt-[72px]">
        <div className="flex flex-col gap-6">
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-[#fbd5bd] bg-[#fff0e6] px-3.5 py-1.5 text-sm font-semibold text-accent-dark">For car and bike garages in India · English + हिंदी</span>
          <h1 className="m-0 text-balance font-heading text-[40px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[64px]">Run your whole garage from one screen.</h1>
          <p className="m-0 max-w-[540px] text-pretty text-lg leading-[1.55] text-ink-2 sm:text-xl">Job cards, WhatsApp estimates, GST bills, UPI payments and udhaar, for workshops with 1 to 50 mechanics. Works on any phone. No training needed.</p>
          <div className="flex flex-wrap gap-3">
            <CtaLink href="/signup" size="lg">Start free: 30-day Business trial<Icon d={ICON.arrow} /></CtaLink>
            {wa && <CtaLink href={wa} size="lg" variant="white"><Icon d={ICON.chat} stroke={1.8} />Talk on WhatsApp</CtaLink>}
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-sm text-ink-2">
            {["No card needed", "Set up in 2 minutes", "Export your data any time"].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><Icon d={ICON.check} size={16} stroke={2.4} className="text-ok-bright" />{t}</li>
            ))}
          </ul>
        </div>
        <HeroPreview />
      </div>
    </section>
  );
}

function HeroPreview() {
  return (
    <div className="flex flex-col" role="img" aria-label="Garage OS app preview with example data">
      <div className="flex flex-col gap-3.5 rounded-[20px] bg-night px-[18px] pb-[84px] pt-[18px] text-night-text shadow-[0_30px_60px_-30px_rgba(23,20,15,.55)]">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-heading text-lg font-bold">Today</span>
          <span className="text-xs text-night-muted">Example data</span>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {heroTiles.map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5 rounded-xl border border-night-line bg-[#221e17] px-3 py-2.5">
              <span className="text-[11px] text-night-muted">{k}</span>
              <span className="font-heading text-lg font-bold tabular-nums sm:text-[22px]">{v}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {heroCols.map((c) => (
            <div key={c.title} className="flex min-w-0 flex-col gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-night-muted">{c.title}</span>
              {c.cards.map(([plate, work]) => (
                <div key={plate} className="flex flex-col gap-1.5 rounded-[10px] bg-[#f7f4ee] p-2 text-ink">
                  <span className="self-start"><Plate plate={plate} size="sm" /></span>
                  <span className="text-xs font-semibold leading-[1.3]">{work}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mx-4 -mt-[60px] grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_16px_32px_-18px_rgba(23,20,15,.3)]">
          <span className="text-xs text-muted">WhatsApp · Neha Gupta</span>
          <span className="text-sm font-semibold leading-[1.35]">Approved 3 of 4 items on the estimate</span>
          <span className="text-[13px] font-semibold text-ok">₹4,484 · brake job can start</span>
        </div>
        <div className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-3.5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_16px_32px_-18px_rgba(23,20,15,.3)]">
          <span className="text-xs text-muted">UPI · straight to your bank</span>
          <span className="font-heading text-2xl font-bold tabular-nums text-ok-bright">+ ₹4,484</span>
          <span className="font-mono text-xs text-ink-2">UTR …0281 · fee ₹0</span>
        </div>
      </div>
    </div>
  );
}

export function Replaces() {
  return (
    <section className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-4 px-6 py-7">
        <span className="text-sm font-semibold text-ink-2">What it replaces:</span>
        {replaces.map((r) => <span key={r} className="inline-flex items-center gap-2 text-[15px] text-ink-2"><Icon d={ICON.x} size={16} stroke={2.2} className="text-bad" />{r}</span>)}
      </div>
    </section>
  );
}

export function Steps() {
  return (
    <section>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-12 px-6 py-24">
        <div className="flex max-w-[760px] flex-col gap-3.5">
          <span className={EYEBROW}>How a car moves through your garage</span>
          <h2 className={H2}>From the gate to “UPI paid”, every step lives on one job card.</h2>
        </div>
        <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(180px,100%),1fr))] gap-4 p-0">
          {steps.map(([n, title, body, mini, mono]) => (
            <li key={n} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[18px]">
              <span className="grid size-8 place-items-center rounded-full bg-ink text-sm font-bold tabular-nums text-paper">{n}</span>
              <span className="font-heading text-[19px] font-bold leading-[1.2] tracking-[-0.01em]">{title}</span>
              <span className="text-sm leading-[1.5] text-ink-2">{body}</span>
              <span className={`mt-auto rounded-[10px] bg-[#f2efe8] p-2.5 text-[13px] font-semibold text-ink ${mono ? "font-mono" : ""}`}>{mini}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section id="features" className="border-y border-line bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 py-24">
        <div className="flex flex-wrap items-end justify-between gap-4"><h2 className={`${H2} max-w-[640px]`}>Everything the garage counter needs. Nothing it doesn’t.</h2><a href="#features" className="inline-flex min-h-11 items-center gap-2 font-semibold text-ink">See all features<Icon d={ICON.arrow} stroke={1.8} /></a></div>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-4 p-0">
          {features.map(([title, body, icon]) => (
            <li key={title} className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-[22px]">
              <span className="grid size-11 place-items-center rounded-xl border border-line bg-white text-accent"><Icon d={icon} size={22} stroke={1.8} /></span>
              <h3 className="m-0 font-heading text-xl font-bold tracking-[-0.01em]">{title}</h3>
              <p className="m-0 text-[15px] leading-[1.55] text-ink-2">{body}</p>
              <a href="/signup" className="mt-auto text-sm font-semibold text-accent-dark">Learn more</a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
