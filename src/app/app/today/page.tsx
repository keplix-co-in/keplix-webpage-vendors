"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type TodayCard } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, Page, Plate, Section, TILE_GRID, Tile, TitleBlock, carName, dayAge, jobNo } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { useLang, useT } from "@/lib/i18n";
import { STAGES, jobHref, stageOf } from "@/lib/stages";

/** Today (Today board, desktop) and Ph-Today (phone). One data call: GET /today/summary, each block already scoped to the role. */

const ICON = {
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2",
  box: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10",
  car: "M3 16v-4l2.2-5.2A2 2 0 0 1 7 5.5h10a2 2 0 0 1 1.8 1.3L21 12v4M3 16h18M6 16v3M18 16v3",
  book: "M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3zM4 17a3 3 0 0 1 3-3h11",
} as const;
const TONE = { amber: ["#fdf0c8", "#7a4b05"], blue: ["#dde8fd", "#1d3f99"], grey: ["#efece5", "#4a443b"], green: ["#d8f3e1", "#135c32"], red: ["#fde0dc", "#9b1c1c"] } as const;

const PHONE_LABEL: Record<string, string> = { received: "Received", inspecting: "Received", estimate_sent: "Waiting", approved: "Approved", in_progress: "In work", qc: "In work", ready: "Ready", delivered: "Delivered" };
const PHONE_TONE: Record<string, keyof typeof TONE> = { received: "grey", inspecting: "grey", estimate_sent: "amber", approved: "blue", in_progress: "blue", qc: "blue", ready: "green", delivered: "green" };

const greeting = (d = new Date()) => { const h = d.getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const hoursSince = (iso?: string) => (iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 3_600_000)) : 0);
type Tr = ReturnType<typeof useT>;
const hText = (h: number, tr: Tr) => (h < 1 ? tr("just now") : h < 48 ? tr("{n} h", { n: h }) : tr("{n} days", { n: Math.floor(h / 24) }));
// phone numbers the server masked contain x and are never offered as a call
const callable = (p?: string | null) => (p && !/x/i.test(p) && p.replace(/\D/g, "").length >= 10 ? p.replace(/\D/g, "").slice(-10) : "");
const ago = (days: number | null, tr: Tr) => (days === null ? "—" : days === 0 ? tr("Today") : days === 1 ? tr("1 day") : tr("{n} days", { n: days }));
const wa = (phone: string | null | undefined, text: string) => {
  const p = (phone ?? "").replace(/\D/g, "");
  return p && !/x/i.test(phone ?? "") ? `https://wa.me/${p.length === 10 ? "91" + p : p}?text=${encodeURIComponent(text)}` : null;
};
const firstName = (n?: string | null) => (n ?? "").trim().split(/\s+/)[0] ?? "";

type Need = { key: string; title: string; note?: string; cta: string; href: string; external?: boolean; icon: keyof typeof ICON; tone: keyof typeof TONE; phoneTitle?: string; phoneNote?: string; phoneCta?: string };
type TileData = { label: string; phoneLabel: string; value: string | number; note?: string; phoneNote?: string; href: string; color?: string };

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
}

function BoardCard({ j, showAmt }: { j: TodayCard; showAmt: boolean }) {
  const openBills = useCan()("bills.create");
  const tr = useT();
  const waited = j.status === "estimate_sent" ? hoursSince(j.estimateSentAt ?? j.createdAt) : 0;
  return (
    <Link href={jobHref(j, openBills)} className="flex flex-col gap-2 rounded-xl border border-line bg-white p-3 text-ink no-underline">
      <div className="flex flex-wrap items-center justify-between gap-1.5"><Plate plate={j.plate} size="sm" /><span className="whitespace-nowrap font-mono text-[11px] text-muted">{jobNo(j.number)}</span></div>
      <span className="text-sm font-[650] leading-[1.3]">{carName(j)}</span>
      <span className="text-[13px] leading-[1.35] text-ink-2">{j.complaint}</span>
      <span><Chip status={j.status} /></span>
      <div className="flex items-center justify-between gap-1.5 text-xs"><span className="text-ink-2">{j.assignedTo?.name ?? tr("Not given")}</span><span className="font-[650] tabular-nums">{showAmt && j.estimatePaise !== undefined ? (j.estimatePaise > 0 ? formatPaise(j.estimatePaise) : "—") : ""}</span></div>
      {waited > 0 && <span className="text-xs font-semibold text-[#7a4b05]">{tr("Waiting {t}", { t: hText(waited, tr) })}</span>}
    </Link>
  );
}

export default function Today() {
  const tr = useT();
  // "1 bill" / "2 bills": both wordings are looked up whole, so Hindi reads properly
  const plural = (n: number, w: string) => tr(`{n} ${w}${n === 1 ? "" : "s"}`, { n });
  const { data: me } = useMe();
  const lang = useLang();
  const can = useCan();
  const canBill = can("bills.create");
  const q = useQuery({ queryKey: ["today", "summary"], queryFn: api.todaySummary, refetchInterval: 60_000 });
  const d = q.data;
  const counter = can("jobs.view_all");
  const isMech = !counter && can("jobs.view_own");
  const money = d?.money;
  const jobs = (d?.jobs ?? []).filter((j) => j.status !== "cancelled");
  const open = jobs.filter((j) => j.status !== "delivered");
  const by = (s: string[]) => open.filter((j) => s.includes(j.status));
  const waiting = by(["estimate_sent"]);
  const ready = by(["ready"]);
  const inWork = by(["approved", "in_progress", "qc"]);
  const received = by(["received", "inspecting"]);
  const pays = d?.payments ?? [];
  const ud = d?.udhaar;
  const first = firstName(me?.user.name);
  const dateText = new Date().toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long" });
  const garage = me?.garage.name ?? "our garage";

  const subtitle = isMech ? `${dateText} · ${tr("{jobs} given to you", { jobs: plural(open.length, "job") })}`
    : counter ? `${dateText} · ${tr("{cars} in the garage", { cars: plural(open.length, "car") })}${ready.length ? `, ${tr("{n} ready to go", { n: ready.length })}` : ""}`
      : `${dateText}${pays.length ? ` · ${tr("{payments} to check", { payments: plural(pays.length, "UPI payment") })}` : ""}`;

  // ---- tiles (Today board: tileSets per role)
  const tiles: TileData[] = [];
  const names = (l: TodayCard[]) => l.slice(0, 3).map((j) => j.model ?? carName(j)).join(", ");
  if (counter) {
    tiles.push({ label: "Cars in the garage", phoneLabel: "Cars in garage", value: open.length, note: tr("{a} waiting, {b} in work", { a: received.length + waiting.length, b: inWork.length }), href: "/app/jobs", color: "#17140f" });
    tiles.push({ label: "Waiting for approval", phoneLabel: "Waiting for OK", value: waiting.length, note: waiting[0] ? `${carName(waiting[0])} · ${hText(hoursSince(waiting[0].estimateSentAt ?? waiting[0].createdAt), tr)}` : tr("Nothing waiting"), href: "/app/jobs?status=estimate_sent", color: "#7a4b05" });
    tiles.push({ label: "Ready for pickup", phoneLabel: "Ready for pickup", value: ready.length, note: names(ready) || tr("No car is ready"), href: "/app/jobs?status=ready", color: "#135c32" });
  } else if (isMech) {
    const asks = d?.partAsks ?? [];
    tiles.push({ label: "My jobs today", phoneLabel: "My jobs today", value: open.length, note: open.slice(0, 2).map((j) => j.model ?? carName(j)).join(", ") || tr("Nothing given yet"), phoneNote: open.slice(0, 2).map((j) => j.model ?? carName(j)).join(", "), href: "/app/jobs", color: "#17140f" });
    tiles.push({ label: "Parts I asked for", phoneLabel: "Parts I asked for", value: asks.length, note: asks[0] ? tr("{part} · waiting", { part: asks[0].part }) : tr("No part waiting"), phoneNote: asks[0]?.part, href: "/app/jobs", color: "#7a4b05" });
    if (d?.doneThisWeek !== undefined) tiles.push({ label: "Done this week", phoneLabel: "Done this week", value: d.doneThisWeek, note: tr("Jobs marked done"), href: "/app/jobs", color: "#135c32" });
  }
  if (money && !isMech) tiles.push({ label: "Collected today", phoneLabel: "Collected today", value: formatPaise(money.collectedPaise), note: tr("UPI {u} · cash {c}", { u: formatPaise(money.upiPaise), c: formatPaise(money.cashPaise) }), phoneNote: counter ? tr("UPI {u} · cash {c}", { u: formatPaise(money.upiPaise), c: formatPaise(money.cashPaise) }) : tr("UPI + cash"), href: "/app/cash", color: "#15803d" });
  if (!counter && !isMech) {
    if (d?.payments) tiles.push({ label: "UPI to confirm", phoneLabel: "UTR to check", value: pays.length, note: tr("Customers typed a UTR"), phoneNote: tr("Customers typed it"), href: "/app/bills", color: "#7a4b05" });
    if (ud) tiles.push({ label: "Udhaar outstanding", phoneLabel: "Udhaar due", value: formatPaise(ud.totalPaise), note: plural(ud.customerCount, "customer"), href: "/app/udhaar", color: "#b42318" });
    if (d?.bills) tiles.push({ label: "Bills today", phoneLabel: "Bills today", value: d.bills.todayCount, note: d.bills.todayTotalPaise !== undefined ? tr("{amount} billed", { amount: formatPaise(d.bills.todayTotalPaise) }) : undefined, href: "/app/bills", color: "#17140f" });
  }

  // ---- needs you now
  const needs: Need[] = [];
  if (counter) {
    for (const j of waiting.slice(0, 2)) {
      const h = hoursSince(j.estimateSentAt ?? j.createdAt);
      // the same link the customer answers on (only there when the estimate was sent and the server lets this role see it)
      const total = j.estimateTotalPaise ? ` of ${formatPaise(j.estimateTotalPaise)}` : "";
      const ask = j.estimateToken ? `See it and approve here: ${window.location.origin}/e/${j.estimateToken}` : "Please reply to approve.";
      const link = wa(j.customerPhone, `Namaste ${j.customerName ?? ""}, your estimate${total} for ${carName(j)} is ready at ${garage}. ${ask}`);
      needs.push({ key: `w${j.id}`, title: tr("{name} has not answered the estimate: {job}", { name: j.customerName ?? tr("The customer"), job: j.complaint.slice(0, 40) }), note: `${carName(j)}${j.estimatePaise !== undefined ? ` · ${formatPaise(j.estimatePaise)}` : ""} · ${tr("sent {t} ago", { t: hText(h, tr) })}`, cta: "Send reminder", href: link ?? `/app/jobs/${j.id}`, external: !!link, icon: "clock", tone: "amber", phoneTitle: tr("{name} has not replied", { name: firstName(j.customerName) || tr("Customer") }), phoneNote: `${carName(j)} · ${tr("sent {t} ago", { t: hText(h, tr) })}`, phoneCta: "Remind" });
    }
  }
  if (counter && pays.length) {
    needs.push({ key: "pays", title: tr("{payments} to check", { payments: plural(pays.length, "UPI payment") }), note: pays.slice(0, 3).map((p) => `${p.customerName} ${formatPaise(p.amountPaise)}`).join(" · "), cta: "Check UTRs", href: "/app/bills", icon: "qr", tone: "blue", phoneNote: pays.slice(0, 2).map((p) => p.customerName).join(", "), phoneCta: "Check" });
  }
  if (counter) {
    // only someone who may price a part can approve it
    for (const a of (can("jobs.prices") ? d?.partAsks ?? [] : []).slice(0, 2)) {
      needs.push({ key: `a${a.jobId}${a.part}`, title: tr("{name} asked for {part}", { name: a.by ? firstName(a.by) : tr("A mechanic"), part: a.part }), note: `${tr("For {a}", { a: jobNo(a.number) })} ${a.car}${a.amountPaise !== undefined ? ` · ${formatPaise(a.amountPaise)}` : ""}`, cta: "Approve part", href: `/app/jobs/${a.jobId}`, icon: "box", tone: "grey", phoneTitle: tr("{name} asked for {part}", { name: a.by ? firstName(a.by) : tr("A mechanic"), part: a.part }), phoneNote: `${jobNo(a.number)} ${a.car.split(" ").slice(-1)[0]}`, phoneCta: "Approve" });
    }
    // one row per car, so each WhatsApp message goes to that car's customer
    for (const j of ready.slice(0, 5)) {
      const link = wa(j.customerPhone, `Namaste ${j.customerName ?? ""}, your ${carName(j)} is ready at ${garage}. Please collect it when you can.`);
      needs.push({ key: `r${j.id}`, title: tr("Ready: {cars}", { cars: `${carName(j)} · ${j.customerName ?? jobNo(j.number)}` }), note: tr("Tell the customer the car is ready"), cta: link ? "Send WhatsApp" : "Open", href: link ?? `/app/jobs/${j.id}`, external: !!link, icon: "car", tone: "green", phoneNote: j.customerName ?? jobNo(j.number), phoneCta: link ? "Send" : "Open" });
    }
  }
  if (!counter && !isMech) {
    for (const p of pays.slice(0, 3)) {
      needs.push({ key: `p${p.id}`, title: tr("{name} says they paid {amount} by UPI", { name: p.customerName, amount: formatPaise(p.amountPaise) }), note: `UTR ${p.utr ?? "—"} · ${p.car ?? tr("Bill #{a}", { a: p.billNumber ?? "" })} · ${new Date(p.at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata", hour12: false })}`, cta: "Check UTR", href: "/app/bills", icon: "qr", tone: "amber", phoneTitle: tr("{name} says they paid {amount} by UPI", { name: p.customerName, amount: formatPaise(p.amountPaise) }), phoneNote: `UTR ${p.utr ?? "—"}`, phoneCta: "Check" });
    }
    const old = ud?.rows.slice().sort((a, b) => a.oldestIssuedAt.localeCompare(b.oldestIssuedAt))[0];
    if (old) needs.push({ key: "old", title: tr("{name} has owed {amount} for {time}", { name: old.customer.name, amount: formatPaise(old.balancePaise), time: ago(dayAge(old.oldestIssuedAt), tr) }), note: old.lastReminderAt ? tr("Last reminder: {time}", { time: ago(dayAge(old.lastReminderAt), tr) }) : tr("No reminder sent yet"), cta: "Open ledger", href: `/app/customers/${old.customer.id}`, icon: "book", tone: "red", phoneCta: "Open" });
  }

  const showMoneyBlock = !!money && !isMech;
  const moneyRows: { k: string; v: string; color: string; w: number }[] = [];
  if (money) {
    moneyRows.push({ k: "UPI received", v: formatPaise(money.upiPaise), color: "#15803d", w: 400 });
    moneyRows.push({ k: "Cash received", v: formatPaise(money.cashPaise), color: "#17140f", w: 400 });
    if (money.expensesPaise !== undefined) moneyRows.push({ k: "Expenses paid", v: `− ${formatPaise(money.expensesPaise)}`, color: "#b42318", w: 400 });
    if (money.drawerPaise !== undefined) moneyRows.push({ k: "Cash in drawer", v: formatPaise(money.drawerPaise), color: "#17140f", w: 650 });
  }
  const showAmt = can("jobs.prices");

  const udhaarCard = ud && ud.rows.length > 0 && (
    <Section id="udhaar-h" title={<>{tr("Udhaar due")} · <span className="tabular-nums text-bad">{formatPaise(ud.totalPaise)}</span></>} aside={<Link href="/app/udhaar">{tr("See all udhaar")}</Link>} className="gap-1">
      {!!ud.pendingPaise && <p className="m-0 text-[13px] text-muted">{tr("{amount} waiting for check", { amount: formatPaise(ud.pendingPaise) })}</p>}
      <div role="table" aria-label={tr("Udhaar due")} className="flex flex-col">
        <div role="row" className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_120px] gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2"><span role="columnheader">{tr("Customer")}</span><span role="columnheader">{tr("Since")}</span><span role="columnheader" className="text-right">{tr("Amount")}</span><span role="columnheader">{tr("Action")}</span></div>
        {ud.rows.map((u) => {
          const age = dayAge(u.oldestIssuedAt);
          const link = wa(u.customer.phone, `Namaste ${u.customer.name}, a gentle reminder: ${formatPaise(u.balancePaise)} is pending at ${garage}. Thank you.`);
          const cls = "inline-flex min-h-10 items-center justify-center rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink no-underline hover:bg-paper";
          return (
            <div role="row" key={u.customer.id} className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_120px] items-center gap-3 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]">
              <span role="cell" className="flex min-w-0 flex-col"><Link href={`/app/customers/${u.customer.id}`} className="truncate font-semibold no-underline">{u.customer.name}</Link><span className="truncate text-[13px] text-muted">{[u.note, u.billCount > 1 ? plural(u.billCount, "bill") : ""].filter(Boolean).join(" · ") || plural(u.billCount, "bill")}</span></span>
              <span role="cell" className={(age ?? 0) > 30 ? "font-[650] text-bad" : "text-ink-2"}>{ago(age, tr)}</span>
              <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(u.balancePaise)}</span>
              <span role="cell" className="text-right">{link ? <a href={link} target="_blank" rel="noreferrer" className={cls}>{tr("Remind")}</a> : <Link href={`/app/customers/${u.customer.id}`} className={cls}>{tr("Remind")}</Link>}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );

  const loading = q.isLoading && <Loading />;

  return (
    <>
      {/* ---------------------------------------------------------------- desktop / tablet */}
      <div className="hidden md:block">
        <Page>
          <TitleBlock title={`${tr(greeting())}${first ? `, ${first}` : ""}`} subtitle={subtitle}>
            {money && !isMech && <ALink href="/app/cash"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" /></svg>{tr("Close today’s hisab")}</ALink>}
          </TitleBlock>
          {loading}
          <ErrorNote error={q.error} />
          {tiles.length > 0 && <div className={TILE_GRID}>{tiles.map((t) => <Tile key={t.label} label={tr(t.label)} value={t.value} note={t.note} href={t.href} color={t.color} />)}</div>}

          {isMech && d?.jobs && (
            <section aria-labelledby="mine-h" className="flex flex-col gap-3.5">
              <h2 id="mine-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("My jobs today")}</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-3.5">
                {open.map((j) => (
                  <article key={j.id} className="flex flex-col gap-3.5 rounded-2xl border border-line bg-white p-[18px]">
                    <div className="flex flex-wrap items-center justify-between gap-2.5"><Plate plate={j.plate} /><Chip status={j.status} /></div>
                    <div className="flex flex-col gap-1"><span className="font-heading text-xl font-bold">{carName(j)} · {jobNo(j.number)}</span><span className="text-[15px] text-ink-2">{j.complaint}</span></div>
                    {j.tasks.length > 0 && <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">{j.tasks.map((t) => <li key={t} className="flex items-center gap-2"><span aria-hidden className="size-[18px] flex-none rounded-[5px] border-[1.5px] border-muted" />{t}</li>)}</ul>}
                    <div className="flex flex-wrap gap-2">
                      <ALink kind="primary" href={jobHref(j, canBill)}>{["approved", "received"].includes(j.status) ? tr("Start work") : tr("Open job")}</ALink>
                      <ALink href={`/app/jobs/${j.id}`}><Icon d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" size={18} />{tr("Photos")}</ALink>
                      <ALink href={`/app/jobs/${j.id}`}>{tr("Ask for a part")}</ALink>
                      {callable(j.customerPhone) && <a href={`tel:+91${callable(j.customerPhone)}`} className="inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-white px-4 font-semibold text-ink no-underline">{tr("Call customer")}</a>}
                    </div>
                  </article>
                ))}
              </div>
              {q.data && open.length === 0 && <p className="m-0 text-sm text-muted">{tr("No jobs are given to you right now.")}</p>}
              <p className="m-0 text-[13px] text-muted">{tr("You see only the jobs given to you.")}</p>
            </section>
          )}

          {(!isMech && needs.length > 0) || showMoneyBlock ? (
            <div className="flex flex-wrap items-start gap-5">
              {!isMech && needs.length > 0 && (
                <Section id="needs-h" title={tr("Needs you now")} aside={<span className="font-normal text-muted">{tr("{n} things", { n: needs.length })}</span>} className="flex-[999_1_460px]">
                  {needs.map((n) => {
                    const [bg, fg] = TONE[n.tone];
                    const btn = "inline-flex min-h-10 items-center rounded-[10px] border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink no-underline hover:bg-paper";
                    return (
                      <div key={n.key} className="flex flex-wrap items-center gap-3.5 rounded-xl border border-[#efece5] bg-paper p-3">
                        <span aria-hidden className="grid size-10 flex-none place-items-center rounded-[10px]" style={{ background: bg, color: fg }}><Icon d={ICON[n.icon]} /></span>
                        <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5"><span className="text-[15px] font-semibold">{n.title}</span>{n.note && <span className="text-[13px] text-muted">{n.note}</span>}</div>
                        {n.external ? <a href={n.href} target="_blank" rel="noreferrer" className={btn}>{tr(n.cta)}</a> : <Link href={n.href} className={btn}>{tr(n.cta)}</Link>}
                      </div>
                    );
                  })}
                </Section>
              )}
              {showMoneyBlock && (
                <Section id="money-h" title={tr("Money today")} aside={<Link href="/app/cash">{tr("Daily hisab")}</Link>} className="flex-[1_1_320px] gap-2.5">
                  {moneyRows.map((m) => <div key={m.k} className="flex justify-between gap-3 border-b border-[#f0ece4] py-2 text-[15px]" style={{ fontWeight: m.w }}><span>{tr(m.k)}</span><span className="tabular-nums" style={{ color: m.color }}>{m.v}</span></div>)}
                  <span className="text-[13px] text-muted">{d?.upiId ? `${tr("UPI goes straight to {id}.", { id: d.upiId })} ` : ""}{tr("KEPLIX takes ₹0.")}</span>
                </Section>
              )}
            </div>
          ) : null}

          {counter && d?.jobs && (
            <section aria-labelledby="board-h" className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="board-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Cars in the garage")}</h2><Link href="/app/jobs" className="text-sm font-semibold">{tr("Open jobs board")}</Link></div>
              <div className="overflow-x-auto pb-1">
                <div className="grid min-w-[860px] grid-cols-4 gap-3">
                  {STAGES.map((stage) => {
                    // a delivered car has left the garage: the board shows the same cars the tiles count
                    const cards = open.filter((j) => stageOf(j) === stage);
                    return (
                      <div key={stage} className="flex flex-col gap-2.5 rounded-2xl bg-[#f2efe8] p-3">
                        <div className="flex items-center justify-between px-1 py-0.5"><span className="text-[13px] font-[650]">{tr(stage)}</span><span className="rounded-full bg-white px-2 py-px text-xs font-[650] text-ink-2">{cards.length}</span></div>
                        {cards.map((j) => <BoardCard key={j.id} j={j} showAmt={showAmt} />)}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {udhaarCard}
        </Page>
      </div>

      {/* ---------------------------------------------------------------- phone (Ph-Today) */}
      <div className="flex flex-col gap-4 md:hidden">
        <div className="flex flex-col gap-1"><span className="text-[13px] text-muted">{dateText}</span><h1 className="m-0 font-heading text-[26px] font-bold tracking-[-0.025em]">{tr(greeting())}{first ? `, ${first}` : ""}</h1></div>
        {loading}
        <ErrorNote error={q.error} />
        {tiles.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {tiles.slice(0, isMech ? 2 : 4).map((t) => (
              <Link key={t.label} href={t.href} className="box-border flex min-h-[92px] flex-col gap-1 rounded-2xl border border-line bg-white px-3.5 py-3 text-ink no-underline">
                <span className="text-[13px] font-semibold text-ink-2">{tr(t.phoneLabel)}</span>
                <span className="font-heading text-[26px] font-bold tabular-nums" style={{ color: t.color }}>{t.value}</span>
                <span className="text-xs text-ink-2">{t.phoneNote ?? t.note}</span>
              </Link>
            ))}
          </div>
        )}
        {isMech && (
          <section className="flex flex-col gap-2.5">
            <h2 className="m-0 font-sans text-base font-[650] tracking-normal">{tr("My jobs")}</h2>
            {open.map((j) => (
              <article key={j.id} className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5">
                <div className="flex items-center justify-between"><Plate plate={j.plate} /><Chip status={j.status} /></div>
                <span className="text-[15px] font-[650]">{carName(j)} · {jobNo(j.number)}</span>
                <span className="text-sm text-ink-2">{j.complaint}</span>
                <Link href={jobHref(j, canBill)} className="flex min-h-12 items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-white no-underline">{["approved", "received"].includes(j.status) ? tr("Start work") : tr("Open job")}</Link>
                {callable(j.customerPhone) && <a href={`tel:+91${callable(j.customerPhone)}`} className="flex min-h-12 items-center justify-center rounded-xl border border-line-strong bg-white text-[15px] font-semibold text-ink no-underline">{tr("Call customer")}</a>}
              </article>
            ))}
          </section>
        )}
        {!isMech && needs.length > 0 && (
          <section className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-3.5">
            <h2 className="m-0 font-sans text-base font-[650] tracking-normal">{tr(!counter ? "UTRs to check" : "Needs you now")}</h2>
            {needs.map((n) => {
              const inner = (
                <>
                  <span className="flex min-w-0 flex-col gap-0.5"><span className="text-sm font-semibold">{n.phoneTitle ?? n.title}</span><span className="text-xs text-ink-2">{n.phoneNote ?? n.note}</span></span>
                  <span className="flex-none text-[13px] font-semibold text-accent">{tr(n.phoneCta ?? n.cta)}</span>
                </>
              );
              const cls = "flex min-h-[52px] items-center justify-between gap-2.5 border-t border-[#f0ece4] py-1.5 text-ink no-underline";
              return n.external ? <a key={n.key} href={n.href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <Link key={n.key} href={n.href} className={cls}>{inner}</Link>;
            })}
          </section>
        )}
        {counter && open.length > 0 && (
          <section className="flex flex-col rounded-2xl border border-line bg-white pb-1 pt-3.5">
            <div className="flex items-center justify-between px-3.5 pb-2.5"><h2 className="m-0 font-sans text-base font-[650] tracking-normal">{tr("Cars in the garage")}</h2><Link href="/app/jobs" className="inline-flex min-h-8 items-center text-[13px] font-semibold">{tr("See all")}</Link></div>
            {open.slice(0, 6).map((j) => {
              const [bg, fg] = TONE[PHONE_TONE[j.status] ?? "grey"];
              return (
                <Link key={j.id} href={jobHref(j, canBill)} className="flex min-h-14 items-center justify-between gap-2.5 border-t border-[#f0ece4] px-3 py-2 text-ink no-underline">
                  <span className="flex min-w-0 flex-col gap-1"><Plate plate={j.plate} size="sm" /><span className="truncate text-[13px] text-ink-2">{j.model ?? carName(j)} · {j.complaint}</span></span>
                  <span className="whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-[650]" style={{ background: bg, color: fg }}>{tr(PHONE_LABEL[j.status] ?? j.status)}</span>
                </Link>
              );
            })}
          </section>
        )}
      </div>
    </>
  );
}
