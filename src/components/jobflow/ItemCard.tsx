import { useT } from "@/lib/i18n";
import type { ReactNode } from "react";
import { formatPaise } from "@/lib/money";
import type { JobLine } from "@/lib/api";

/** One item on a job as its own block: name and total on top, what it is made of under it, then the customer's answer and stock. */
export function ItemCard({ line, labour, tick, status, stock, extra, ask, onRemove }: { line: JobLine; labour?: JobLine; tick?: ReactNode; status: ReactNode; stock?: ReactNode; extra?: ReactNode; ask?: ReactNode; onRemove?: () => void }) {
  const tr = useT();
  const total = line.totalPaise === undefined ? undefined : line.totalPaise + (labour?.totalPaise ?? 0);
  const parts = line.kind === "labour"
    ? tr("Labour {a}", { a: formatPaise(line.totalPaise) })
    : tr("Part {a} × {b}", { a: formatPaise(line.unitPaise), b: line.qty }) + `${labour ? tr("  +  Labour {a}", { a: formatPaise(labour.totalPaise) }) : ""}`;
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="flex min-w-0 items-center gap-3">{tick}<span className={`text-[17px] font-bold ${line.done ? "line-through opacity-60" : ""}`}>{line.name}</span>{extra}</span>
        <b className="flex-none text-[19px] tabular-nums">{formatPaise(total)}</b>
      </div>
      <span className="whitespace-pre-wrap text-sm text-ink-2">{parts}</span>
      <span className="flex flex-wrap items-center gap-2">{status}</span>
      {(stock || onRemove) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-line pt-2">
          <span>{stock}</span>
          {onRemove && <button type="button" aria-label={tr("Remove {a}", { a: line.name })} className="ml-auto min-h-9 cursor-pointer border-0 bg-transparent px-1 text-sm font-semibold text-bad" onClick={onRemove}>{tr("Remove")}</button>}
        </div>
      )}
      {ask}
    </li>
  );
}
