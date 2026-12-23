import type { ReactNode } from "react";
import { SiteFrame } from "./Frame";

/** Plain page for Terms and Privacy: title, date, numbered sections and a list of them at the side. */
export function LegalPage({ title, lead, sections }: { title: string; lead: ReactNode; sections: [string, ReactNode][] }) {
  return (
    <SiteFrame>
      <main className="mx-auto max-w-[1160px] px-4 py-10 sm:px-6">
        <h1 className="m-0 font-heading text-[38px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[52px]">{title}</h1>
        <p className="mb-0 mt-3 max-w-[68ch] text-[17px] leading-relaxed">{lead}</p>
        <p className="mb-0 mt-2 text-[15px] text-ink-2">In force from 1 January 2027</p>
        <div className="mt-8 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[250px_1fr]">
          <nav aria-label="On this page" className="lg:sticky lg:top-20">
            <ol className="m-0 list-decimal pl-5 text-[15px] leading-relaxed">
              {sections.map(([h], i) => <li key={h}><a href={`#s${i + 1}`} className="inline-flex min-h-11 items-center text-ink no-underline hover:text-brand hover:underline">{h}</a></li>)}
            </ol>
          </nav>
          <div className="min-w-0 max-w-[72ch] text-base leading-relaxed [&_a]:text-brand [&_li]:mt-1.5 [&_p]:mb-0 [&_p]:mt-3 [&_table]:mt-3 [&_table]:w-full [&_table]:border-collapse [&_td]:border-b [&_td]:border-line [&_td]:py-2.5 [&_td]:pr-3 [&_td]:align-top [&_th]:border-b [&_th]:border-line [&_th]:py-2.5 [&_th]:pr-4 [&_th]:text-left [&_th]:align-top [&_ul]:mb-0 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
            {sections.map(([h, body], i) => (
              <section key={h} id={`s${i + 1}`} className="scroll-mt-20 border-t border-line py-6 first:border-0 first:pt-0">
                <h2 className="m-0 font-heading text-2xl font-bold tracking-[-0.015em]">{i + 1}. {h}</h2>
                {body}
              </section>
            ))}
          </div>
        </div>
      </main>
    </SiteFrame>
  );
}

export const Rows = ({ rows }: { rows: [string, ReactNode][] }) => (
  <table><tbody>{rows.map(([a, b]) => <tr key={a}><th scope="row" className="w-[34%]">{a}</th><td>{b}</td></tr>)}</tbody></table>
);
