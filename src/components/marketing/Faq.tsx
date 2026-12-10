import { Icon } from "./shared";

/** Native details/summary accordion (keyboard accessible by default). */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="border-t border-line">
      {items.map((q) => (
        <details key={q.q} className="group border-b border-line py-[18px]">
          <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
            {q.q}<Icon d="M6 9l6 6 6-6" size={20} className="flex-none transition-transform group-open:rotate-180" />
          </summary>
          <p className="m-0 mt-3 max-w-[720px] text-base leading-[1.65] text-ink-2">{q.a}</p>
        </details>
      ))}
    </div>
  );
}

