"use client";

/**
 * The plan card (3 Dec 2026, Martin): $49 a user a month with Sol's credits included, a switch for the 12-month plan at
 * $39, and switches for Voice AI ($49 a month, calls and texts beyond the free ones by the minute and text) and
 * Marketing AI ($49 a month). Opened from the free month's banner (trial-banner.tsx) and shown as the plan step once the
 * free month is over. Continue opens Stripe's own page for the card; chosen in the free month, nothing is charged until
 * it ends (free-trial.ts `firstChargeAt`).
 */
import { useState } from "react";
import clsx from "clsx";
import { Megaphone, Phone, Sparkles } from "lucide-react";
import { MAX_SELF_SERVE_SEATS, dollars } from "@/lib/domain/design/plans";
import { PLAN_CARD, planMonthCents, type PlanChoice } from "@/lib/domain/design/free-trial";
import { VOICE_FREE } from "@/lib/domain/design/voice-usage";
import { PLAN_CODE_WORDS } from "@/lib/domain/design/plan-codes";
import { choosePlan } from "@/lib/services/design-account";
import { flushAnalytics, trackEvent } from "@/lib/services/site-analytics";
import { PlanCodeField, type AppliedCode } from "./plan-code-field";

const cents = (c: number) => (c < 100 ? `${c}c` : dollars(c));

function Switch({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      aria-hidden
      title={label}
      className={clsx("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-sun-line" : "bg-line")}
    >
      <span
        className={clsx("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", on ? "left-[1.375rem]" : "left-0.5")}
      />
    </span>
  );
}

function Row({
  on,
  onToggle,
  title,
  price,
  note,
  icon,
}: {
  on: boolean;
  onToggle: () => void;
  title: string;
  price: string;
  note: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={clsx(
        "flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left ring-1 transition-colors",
        on ? "bg-sun/30 ring-sun-line/60" : "bg-surface ring-line hover:bg-canvas",
      )}
    >
      {icon && (
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sun-line">{icon}</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">{title}</span>
        <span className="block text-[13px] font-medium tabular-nums text-ink">{price}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-ink-2">{note}</span>
      </span>
      <Switch on={on} label={title} />
    </button>
  );
}

export function PlanCard({
  email,
  trial,
  startWith,
}: {
  email: string;
  /** The free month while it runs. */
  trial?: { endsAt: string; daysLeft: number } | null;
  /** What is switched on to start (the add-ons the free month had). */
  startWith?: Partial<PlanChoice>;
}) {
  const [seats, setSeats] = useState(startWith?.seats ?? 1);
  const [year, setYear] = useState(startWith?.year ?? false);
  const [voice, setVoice] = useState(startWith?.voice ?? false);
  const [marketing, setMarketing] = useState(startWith?.marketing ?? false);
  const [code, setCode] = useState<AppliedCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const monthly = planMonthCents({ seats, year, voice, marketing });
  const seat = year ? PLAN_CARD.yearCents : PLAN_CARD.monthCents;
  const endDay = trial
    ? new Date(trial.endsAt).toLocaleDateString("en-AU", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "Australia/Melbourne",
      })
    : null;
  // Stripe needs the first charge two days off at least (free-trial.ts firstChargeAt): closer than that, it is today.
  const later = Boolean(trial && trial.daysLeft > 2);
  const go = async () => {
    setBusy(true);
    setProblem(null);
    trackEvent("checkout-open");
    flushAnalytics();
    const failed = await choosePlan(email, seats, code?.code, { year, voice, marketing });
    if (failed) {
      setBusy(false);
      setProblem(failed);
    }
  };
  const step = (by: number) => setSeats((n) => Math.min(MAX_SELF_SERVE_SEATS, Math.max(1, n + by)));
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-surface p-4 ring-1 ring-line">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[15px] font-semibold text-ink">RENUABL Business</p>
            <p className="mt-0.5 text-[26px] font-semibold leading-none tabular-nums text-ink">
              {dollars(seat)}
              <span className="text-sm font-normal text-muted"> a user a month</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 p-1">
            <button
              type="button"
              className="h-8 w-8 rounded-full text-lg text-ink-2 hover:bg-canvas"
              onClick={() => step(-1)}
              aria-label="One fewer user"
            >
              −
            </button>
            <span className="w-14 text-center text-[13px] font-medium tabular-nums text-ink" aria-live="polite">
              {seats} {seats === 1 ? "user" : "users"}
            </span>
            <button
              type="button"
              className="h-8 w-8 rounded-full text-lg text-ink-2 hover:bg-canvas"
              onClick={() => step(1)}
              aria-label="One more user"
            >
              +
            </button>
          </span>
        </div>
        <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-2">
          <Sparkles className="size-4 shrink-0 text-sun-line" aria-hidden />
          Includes {PLAN_CARD.solCredits} Sol credits a user every month, the CRM, proposals and the designer.
        </p>
        <div className="mt-3">
          <Row
            on={year}
            onToggle={() => setYear((y) => !y)}
            title="Sign up for 1 year"
            price={`${dollars(PLAN_CARD.yearCents)} a user a month, for 12 months`}
            note={`Save ${dollars(PLAN_CARD.monthCents - PLAN_CARD.yearCents)} a user each month. Leaving early pays back what it saved.`}
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Add-ons</p>
        <div className="space-y-2">
          <Row
            on={voice}
            onToggle={() => setVoice((v) => !v)}
            icon={<Phone className="size-4" aria-hidden />}
            title="Voice AI"
            price={`${dollars(PLAN_CARD.voiceCents)} a month + ${cents(PLAN_CARD.minuteCents)} a minute`}
            note={`Your business number and voice agents. ${VOICE_FREE.minutes} minutes and ${VOICE_FREE.texts} texts free each month, then ${cents(PLAN_CARD.minuteCents)} a minute and ${cents(PLAN_CARD.textCents)} a text, up to a spending cap you set.`}
          />
          <Row
            on={marketing}
            onToggle={() => setMarketing((m) => !m)}
            icon={<Megaphone className="size-4" aria-hidden />}
            title="Marketing AI"
            price={`${dollars(PLAN_CARD.marketingCents)} a month`}
            note="Marketing emails to your contacts, written with Sol, and custom proposals in your own design."
          />
        </div>
      </div>

      <dl className="space-y-1.5 rounded-xl bg-surface-2 px-4 py-3 text-[14px]">
        <div className="flex justify-between gap-3">
          <dt className="font-medium text-ink">Each month</dt>
          <dd className="text-[18px] font-semibold tabular-nums text-ink">{dollars(monthly)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-ink-2">Due today</dt>
          <dd className={clsx("font-semibold tabular-nums", later ? "text-positive" : "text-ink")}>
            {later ? "$0" : code ? "See next page" : dollars(monthly)}
          </dd>
        </div>
        {later && endDay && <p className="text-[12px] text-ink-2">Your first bill is on {endDay}, when your free month ends.</p>}
        <p className="text-[12px] text-muted">
          Prices include GST.{voice ? " Calls and texts beyond the free ones are on the next bill." : ""}
        </p>
      </dl>

      <PlanCodeField applied={code} onApply={setCode} />
      {code && <p className="text-[13px] text-ink">{code.free ? PLAN_CODE_WORDS.forever : code.words}</p>}
      {problem && (
        <p className="text-[13px] text-danger" role="alert">
          {problem}
        </p>
      )}
      <button
        type="button"
        onClick={() => void go()}
        disabled={busy}
        className="h-12 w-full rounded-full bg-primary text-[15px] font-semibold text-white disabled:bg-muted"
      >
        {busy ? "Opening the secure payment page…" : "Continue to card details"}
      </button>
      <p className="text-center text-[12px] text-muted">Your card is taken on Stripe&apos;s secure page. RENUABL never sees it.</p>
    </div>
  );
}
