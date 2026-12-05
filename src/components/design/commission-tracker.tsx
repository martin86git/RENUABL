"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Period, Statement } from "@/lib/domain/design/commission-statement";
import { PATHS, PageHead, ui } from "./design-shell";

interface Tracker {
  set: boolean;
  rule: string[];
  period: Period;
  mine: Statement;
  out: { jobId: string; customer: string; title: string; commission: number }[];
  team: Statement[] | null;
}

const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;
const dayWords = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });

/** A fine bar for how far along something is, 0 to 1. */
function Bar({ share, done }: { share: number; done?: boolean }) {
  return (
    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-canvas">
      <span
        className={clsx("block h-full rounded-full transition-[width] duration-700", done ? "bg-positive" : "bg-sun-line")}
        style={{ width: `${Math.round(share * 100)}%` }}
      />
    </span>
  );
}

/** A statement's deals, each with what it pays and why. */
function Deals({ s }: { s: Statement }) {
  if (!s.rows.length) return <p className="px-5 py-4 text-sm text-muted">No sales in this period yet.</p>;
  return (
    <ul className="divide-y divide-line">
      {s.rows.map((r) => (
        <li key={r.sale.jobId} className="flex items-start gap-3 px-5 py-3 text-sm">
          <span className="w-14 shrink-0 tabular-nums text-muted">{dayWords(r.sale.wonOn)}</span>
          <span className="min-w-0 flex-1">
            <Link href={`${PATHS.deals}/${r.sale.jobId}`} className="block truncate text-ink hover:underline">
              {r.sale.customer}
            </Link>
            <span className="block truncate text-xs text-muted">
              {r.sale.title} · {dollars(r.sale.value)}
              {r.note ? ` · ${r.note}` : ""}
            </span>
          </span>
          <span className="shrink-0 tabular-nums text-ink">{r.pays === null ? "–" : dollars(r.pays)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Sales → Commission (5 Dec 2026, Martin: "Build a commission tracker so sales people can see it"): each salesperson's
 * own commission for the period, how far to the hurdle and the cap, what their proposals out would add, their sales
 * and how the business pays. Someone who sees costs also sees the team's.
 */
export function CommissionTracker() {
  const [back, setBack] = useState(0);
  const [got, setGot] = useState<{ back: number; data: Tracker } | { back: number; problem: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let gone = false;
    fetch(`/api/design/commission/mine?back=${back}`)
      .then(async (r) => {
        const j = (await r.json()) as ({ ok: true } & Tracker) | { ok: false; message?: string };
        if (gone) return;
        setGot(j.ok ? { back, data: j } : { back, problem: j.message ?? "Your commission couldn't be read." });
      })
      .catch(() => !gone && setGot({ back, problem: "We couldn't reach the server. Try again in a moment." }));
    return () => {
      gone = true;
    };
  }, [back]);

  const ready = got && got.back === back ? got : null;
  const t = ready && "data" in ready ? ready.data : null;
  const s = t?.mine;
  const outTotal = t ? t.out.reduce((sum, o) => sum + o.commission, 0) : 0;

  return (
    <div className={ui.page}>
      <PageHead eyebrow="Sales" title="Commission" />

      <div className="mt-4 flex items-center gap-1 text-sm text-ink">
        <button
          type="button"
          aria-label="Earlier period"
          onClick={() => setBack((b) => b + 1)}
          className="grid size-8 place-items-center rounded-full bg-surface ring-1 ring-line hover:ring-ink-2"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="min-w-44 text-center font-medium tabular-nums">{t?.period.label ?? "…"}</span>
        <button
          type="button"
          aria-label="Later period"
          disabled={back === 0}
          onClick={() => setBack((b) => Math.max(0, b - 1))}
          className="grid size-8 place-items-center rounded-full bg-surface ring-1 ring-line hover:ring-ink-2 disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
        {back > 0 && (
          <button type="button" onClick={() => setBack(0)} className="ml-2 text-xs text-muted underline underline-offset-2">
            Back to now
          </button>
        )}
      </div>

      {ready && "problem" in ready && <p className={clsx(ui.card, "mt-4 p-5 text-sm text-ink-2")}>{ready.problem}</p>}
      {!ready && <p className="mt-6 text-sm text-muted">Working out your commission…</p>}

      {t && s && (
        <>
          {!t.set && (
            <p className={clsx(ui.card, "mt-4 p-5 text-sm text-ink-2")}>
              Commission isn&apos;t set up for your business yet. Whoever looks after settings can set it in{" "}
              <Link className={ui.link} href="/design/settings/commission">
                Settings → Sales commission
              </Link>
              .
            </p>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className={clsx(ui.card, "p-5 sm:p-6")} aria-label="Your commission">
              <p className={ui.eyebrow}>Your commission</p>
              <p className="mt-2 text-[44px] leading-none tracking-tight text-ink tabular-nums">{dollars(s.total)}</p>
              <p className="mt-2 text-sm text-ink-2">
                {s.sales} {s.sales === 1 ? "sale" : "sales"} · {dollars(s.salesValue)} sold
              </p>
              {s.waiting > 0 && <p className="mt-1 text-sm text-sun-ink">{dollars(s.waiting)} more is waiting on the hurdle.</p>}

              {(s.hurdleShare !== null || s.capShare !== null) && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {s.hurdleShare !== null && (
                    <div>
                      <p className="flex justify-between gap-2 text-sm">
                        <span className="text-ink">Hurdle</span>
                        <span className="text-muted tabular-nums">{s.hurdleWords?.replace(": unlocked", "")}</span>
                      </p>
                      <Bar share={s.hurdleShare} done={s.unlocked} />
                      <p className={clsx("mt-1.5 text-xs", s.unlocked ? "text-positive" : "text-sun-ink")}>
                        {s.unlocked ? "Commission unlocked." : s.toUnlock}
                      </p>
                    </div>
                  )}
                  {s.capShare !== null && (
                    <div>
                      <p className="flex justify-between gap-2 text-sm">
                        <span className="text-ink">Cap</span>
                        <span className="text-muted tabular-nums">{s.capWords}</span>
                      </p>
                      <Bar share={s.capShare} />
                      <p className="mt-1.5 text-xs text-muted">{s.capShare >= 1 ? "Cap reached for this period." : " "}</p>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className={clsx(ui.card, "p-5 sm:p-6")} aria-label="In play">
              <p className={ui.eyebrow}>In play</p>
              {back > 0 ? (
                <p className="mt-2 text-sm text-muted">Shown for the period now.</p>
              ) : (
                <>
                  <p className="mt-2 text-[28px] leading-none tracking-tight text-ink tabular-nums">{dollars(outTotal)}</p>
                  <p className="mt-2 text-sm text-ink-2">
                    {t.out.length
                      ? `If your ${t.out.length === 1 ? "proposal" : `${t.out.length} proposals`} out ${t.out.length === 1 ? "signs" : "sign"}, before any hurdle or cap.`
                      : "No proposals out on your deals carry commission yet."}
                  </p>
                  {t.out.length > 0 && (
                    <ul className="mt-3 divide-y divide-line text-sm">
                      {t.out.slice(0, 6).map((o) => (
                        <li key={o.jobId} className="flex justify-between gap-3 py-2">
                          <Link href={`${PATHS.deals}/${o.jobId}`} className="min-w-0 truncate text-ink hover:underline">
                            {o.customer}
                            <span className="text-muted"> · {o.title}</span>
                          </Link>
                          <span className="shrink-0 tabular-nums text-ink">{dollars(o.commission)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </section>
          </div>

          <section className={clsx(ui.card, "mt-4")} aria-label="Your sales">
            <h2 className="px-5 pt-4 text-[17px] tracking-tight text-ink">Your sales</h2>
            <Deals s={s} />
          </section>

          {t.team && t.team.length > 0 && (
            <section className={clsx(ui.card, "mt-4")} aria-label="Your team">
              <h2 className="px-5 pt-4 text-[17px] tracking-tight text-ink">Your team</h2>
              <p className="px-5 text-xs text-muted">Shown to you because you see costs.</p>
              <ul className="mt-2 divide-y divide-line">
                {t.team.map((m) => {
                  const id = m.owner ?? "none";
                  const shut = open !== id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => setOpen(shut ? id : null)}
                        aria-expanded={!shut}
                        className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-canvas"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm text-ink">{m.owner ?? "No owner"}</span>
                          <span className="block text-xs text-muted">
                            {m.sales} {m.sales === 1 ? "sale" : "sales"} · {dollars(m.salesValue)}
                            {m.hurdleWords ? ` · ${m.hurdleWords}` : ""}
                            {m.capWords ? ` · ${m.capWords}` : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm tabular-nums text-ink">{dollars(m.total)}</span>
                          {m.waiting > 0 && <span className="block text-xs text-sun-ink">{dollars(m.waiting)} waiting</span>}
                        </span>
                      </button>
                      {!shut && (
                        <div className="bg-canvas/60">
                          <Deals s={m} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {t.set && (
            <section className={clsx(ui.card, "mt-4 p-5")} aria-label="How you're paid">
              <h2 className="text-[17px] tracking-tight text-ink">How you&apos;re paid</h2>
              <ul className="mt-2 space-y-1 text-sm text-ink-2">
                {t.rule.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">
                Worked out from each deal&apos;s signed proposal, by the deal&apos;s owner and the day it was won. A guide, not a payslip:
                check anything that looks wrong with whoever pays commission.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
