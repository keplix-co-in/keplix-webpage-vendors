import { CtaLink, dotsNight, whatsappHref } from "./shared";

/** Dark closing band used on Home and Pricing. The demo button needs a WhatsApp number from env; hidden otherwise. */
export function NightCta({ title, body, size = "56" }: { title: string; body: string; size?: "56" | "48" }) {
  const wa = whatsappHref();
  return (
    <section className="text-night-text" style={dotsNight}>
      <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-[22px] px-6 py-24 text-center">
        <h2 className={`m-0 max-w-[820px] text-balance font-heading font-bold tracking-[-0.035em] ${size === "56" ? "text-[34px] leading-[1.04] sm:text-[56px]" : "text-[32px] leading-[1.05] sm:text-5xl"}`}>{title}</h2>
        <p className="m-0 max-w-[560px] text-[19px] leading-[1.55] text-night-muted">{body}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <CtaLink href="/signup" size="lg">Start free</CtaLink>
          {wa && <CtaLink href={wa} size="lg" variant="night-ghost">Book a 15-minute demo</CtaLink>}
        </div>
      </div>
    </section>
  );
}
