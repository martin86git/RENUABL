"use client";

import Link from "next/link";
import { Check, Mail, Mic, SquareKanban } from "lucide-react";
import { Wordmark } from "@/components/ui/primitives";
import { ACTION_EXAMPLES, GUIDE_SCOPE, SOL_GUIDE, guideSteps, type ActionExample } from "@/lib/domain/design/sol-setup-guide";
import { SolMarkFlat } from "./sol-icon";
import { DemoRequestButton } from "./demo-request";

/**
 * How to set Sol up, and Sol at work (3 Dec 2026, Martin). A public page at /sol: his questions answered in an example
 * run, each with what he keeps and what it changes, then his cards on the deal feed drawn as the product draws them.
 */
export function SolGuidePage() {
  const steps = guideSteps();
  return (
    <main className="theme-studio min-h-dvh bg-canvas text-ink">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-5">
        <Link href="/" aria-label="RENUABL home">
          <Wordmark />
        </Link>
        <Link
          href="/get-started"
          className="inline-flex h-10 items-center rounded-full bg-sun-line px-5 text-[14px] font-semibold text-white"
        >
          {SOL_GUIDE.getStarted}
        </Link>
      </header>

      <section className="mx-auto max-w-3xl px-5 pb-10 pt-10 text-center sm:pt-16">
        <SolMarkFlat className="mx-auto size-16" />
        <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.16em] text-sun-line">{SOL_GUIDE.eyebrow}</p>
        <h1 className="mt-3 text-balance text-[clamp(32px,4.4vw,56px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          {SOL_GUIDE.title}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-balance text-[17px] leading-snug text-ink-2">{SOL_GUIDE.sub}</p>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-14" aria-labelledby="start-head">
        <h2 id="start-head" className="text-[22px] font-semibold tracking-[-0.02em]">
          {SOL_GUIDE.startTitle}
        </h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SOL_GUIDE.start.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-surface p-5 ring-1 ring-line">
              <span className="grid size-8 place-items-center rounded-full bg-primary text-[13px] font-semibold text-white">{i + 1}</span>
              <p className="mt-3 text-[15px] font-semibold">{s.title}</p>
              <p className="mt-1 text-[14px] leading-snug text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-16" aria-labelledby="setup-head">
        <h2 id="setup-head" className="text-[22px] font-semibold tracking-[-0.02em]">
          {SOL_GUIDE.setupTitle}
        </h2>
        <p className="mt-1 text-[15px] text-ink-2">{SOL_GUIDE.setupSub}</p>
        <ol className="mt-6 grid gap-4 lg:grid-cols-2">
          {steps.map((s, i) => (
            <li key={s.question.key} className="flex flex-col rounded-2xl bg-surface p-5 ring-1 ring-line">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                <span>{s.part}</span>
                <span className="font-mono">
                  {i + 1} of {steps.length}
                </span>
              </div>
              <p className="mt-3 text-[16px] leading-snug">{s.question.ask}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(s.question.options.length ? s.question.options : s.answer).map((o) => {
                  const on = s.answer.includes(o);
                  return (
                    <span
                      key={o}
                      className={
                        on
                          ? "inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-medium text-white"
                          : "rounded-full bg-canvas px-3.5 py-1.5 text-[13px] text-ink-2 ring-1 ring-line"
                      }
                    >
                      {on && <Check className="size-3.5" aria-hidden />}
                      {o}
                      {on && <span className="sr-only"> (chosen)</span>}
                    </span>
                  );
                })}
              </div>
              {s.question.key === "tone" && (
                <p className="mt-4 rounded-xl bg-canvas px-3.5 py-2.5 text-[13px] leading-snug text-ink-2">
                  <span className="font-medium text-ink">{GUIDE_SCOPE.chosen}. </span>
                  {SOL_GUIDE.scopeNote}
                </p>
              )}
              <dl className="mt-auto grid gap-2 border-t border-line pt-4 text-[13px] leading-snug">
                <div className="mt-4">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{SOL_GUIDE.keeps}</dt>
                  <dd className="mt-0.5 font-mono text-[12.5px] text-ink">{s.kept}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{SOL_GUIDE.changes}</dt>
                  <dd className="mt-0.5 text-ink-2">{s.changes}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-surface-2 py-16" aria-labelledby="action-head">
        <div className="mx-auto max-w-5xl px-5">
          <h2 id="action-head" className="text-[22px] font-semibold tracking-[-0.02em]">
            {SOL_GUIDE.actionTitle}
          </h2>
          <p className="mt-1 text-[15px] text-ink-2">{SOL_GUIDE.actionSub}</p>
          <div className="mt-6 grid gap-5">
            {ACTION_EXAMPLES.map((a, i) => (
              <ActionCard key={i} a={a} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-16 text-center">
        <h2 className="text-balance text-[clamp(28px,3.4vw,44px)] font-semibold tracking-[-0.035em]">{SOL_GUIDE.closeTitle}</h2>
        <p className="mx-auto mt-3 max-w-lg text-[16px] text-ink-2">{SOL_GUIDE.closeSub}</p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/get-started"
            className="inline-flex h-12 items-center rounded-full bg-sun-line px-7 text-[16px] font-semibold text-white shadow-lift"
          >
            {SOL_GUIDE.getStarted}
          </Link>
          <DemoRequestButton />
        </div>
        <p className="mt-8 text-[12.5px] text-muted">{SOL_GUIDE.note}</p>
      </section>
    </main>
  );
}

/** Sol's card as the deal feed draws it: whose deal, his line in the orange-edged box, his move, and the box to tell him. */
function ActionCard({ a }: { a: ActionExample }) {
  const because =
    "because" in a ? (
      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-muted">
        <span>{SOL_GUIDE.because}:</span>
        {a.because.map((b) => (
          <span key={b} className="rounded-full bg-surface px-2.5 py-0.5 text-ink-2 ring-1 ring-line">
            {b}
          </span>
        ))}
      </p>
    ) : (
      <p className="mt-3 text-[12px] text-muted">{a.note}</p>
    );
  if (a.kind === "learn")
    return (
      <div>
        <div className="rounded-2xl bg-surface p-5 ring-1 ring-line">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-muted">
            <SolMarkFlat className="size-5" /> Sol learning how you work
          </div>
          <p className="mt-3 text-[13px] text-muted">{a.when}</p>
          <p className="mt-0.5 text-[15px]">{a.question}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {a.options.map((o) => (
              <span key={o} className="rounded-full bg-canvas px-3.5 py-1.5 text-[13px] text-ink ring-1 ring-line">
                {o}
              </span>
            ))}
          </div>
        </div>
        {because}
      </div>
    );
  return (
    <div>
      <div className="rounded-2xl bg-surface p-4 ring-1 ring-line sm:p-5">
        <p className="text-[13px] text-muted">
          <span className="font-semibold text-ink">{a.customer}</span> · {a.what} · {a.address}
        </p>
        <div
          className={
            a.kind === "draft"
              ? "mt-3 grid gap-4 rounded-2xl p-4 ring-1 ring-sun-line/70 lg:grid-cols-2"
              : "mt-3 rounded-2xl p-4 ring-1 ring-sun-line/70"
          }
        >
          <div className="min-w-0">
            <p className="text-[14.5px] leading-snug text-ink">{a.says}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary px-3.5 py-1.5 text-[13px] font-medium text-white">{a.move}</span>
              <span className="rounded-full bg-surface px-3.5 py-1.5 text-[13px] text-ink ring-1 ring-line">Not now</span>
              <span className="rounded-full bg-surface px-3.5 py-1.5 text-[13px] text-ink ring-1 ring-line">Something else</span>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-[13px] text-ink ring-1 ring-line">
                Open deal <SquareKanban className="size-3.5" aria-hidden />
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] text-muted ring-1 ring-line">
              <span>&gt; Or tell Sol what to do for {a.customer.split(" ")[0]}…</span>
              <Mic className="size-4" aria-hidden />
            </div>
          </div>
          {a.kind === "draft" && (
            <div className="min-w-0 rounded-xl text-[12.5px] ring-1 ring-line">
              <p className="flex items-center gap-1.5 border-b border-line px-3 py-2 text-muted">
                <Mail className="size-3.5" aria-hidden /> Email to {a.customer.split(" ")[0]}
              </p>
              <dl className="divide-y divide-line">
                {[
                  ["Send from", a.email.from],
                  ["To", a.email.to],
                  ["Subject", a.email.subject],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[5.5rem_minmax(0,1fr)] px-3 py-1.5">
                    <dt className="text-muted">{k}</dt>
                    <dd className={k === "Subject" ? "truncate font-medium text-ink" : "truncate text-ink"}>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="whitespace-pre-line border-t border-line px-3 py-2.5 leading-relaxed text-ink">{a.email.body}</p>
            </div>
          )}
        </div>
      </div>
      {because}
    </div>
  );
}
