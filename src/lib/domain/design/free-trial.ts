/**
 * The free month (3 Dec 2026, Martin: "Sign up - first month free with access to Sol, Voice ai and marketing. 5 days
 * away from the end of the free trial period a reminder banner appears at the top of the page. Engaging with it brings
 * up the sign up by card: $49 per month with the minimum sol credits included, a toggle underneath to sign up for 1 year
 * at $39 per month… a toggle on for Voice AI - $49 per month + calls at whatever we had set per minute, Marketing AI -
 * $49 per month"). Pure, tested.
 *
 * A retailer signs up with no card. For its first calendar month from the day the business was made it has everything:
 * Sol (the trial's credits), Voice AI (Calls & Texts) and Marketing AI (Growth). From `REMIND_DAYS` before the end the
 * owner sees a banner opening the plan card; choosing a plan before the end bills from the day the free month ends
 * (nothing is charged early). Once it ends, the owner is asked to choose a plan before going in (business-kind.ts
 * `needsPlan`), and the add-ons are only what is on the plan.
 */
import { ADD_ON_MONTHLY_CENTS } from "./add-ons";
import { COMMIT_SEAT_CENTS, SEAT_MONTHLY_CENTS, addMonthsISO } from "./plans";
import { SOL_PER_USER } from "./sol-credits";
import { VOICE_PRICES } from "./voice-usage";

/** How long before the free month ends the banner shows. */
export const REMIND_DAYS = 5;

const DAY = 86_400_000;

/** When the free month of a business made at `createdAt` ends: the same moment a calendar month on. */
export function trialEndsAt(createdAt: string | Date): Date {
  const made = new Date(createdAt);
  const iso = made.toISOString();
  const day = addMonthsISO(iso.slice(0, 10), 1);
  return new Date(`${day}${iso.slice(10)}`);
}

export interface FreeTrial {
  /** When the free month ends (ISO). */
  endsAt: string;
  /** Whole days left, counted up (0 once ended). */
  daysLeft: number;
  /** Whether it is still running. */
  running: boolean;
  /** Whether the banner should show: running and within `REMIND_DAYS` of its end. */
  remind: boolean;
}

export function freeTrial(createdAt: string | Date, now: Date = new Date()): FreeTrial {
  const end = trialEndsAt(createdAt);
  const left = end.getTime() - now.getTime();
  const running = left > 0;
  const daysLeft = running ? Math.ceil(left / DAY) : 0;
  return { endsAt: end.toISOString(), daysLeft, running, remind: running && daysLeft <= REMIND_DAYS };
}

/** The banner's words: "Your free month ends in 3 days." */
export function trialBannerWords(t: Pick<FreeTrial, "daysLeft">): string {
  if (t.daysLeft <= 1) return "Your free month ends tomorrow.";
  return `Your free month ends in ${t.daysLeft} days.`;
}

/** What the plan card offers, its prices read from plans.ts, add-ons.ts and voice-usage.ts. */
export const PLAN_CARD = {
  monthCents: SEAT_MONTHLY_CENTS,
  yearCents: COMMIT_SEAT_CENTS,
  solCredits: SOL_PER_USER,
  voiceCents: ADD_ON_MONTHLY_CENTS.voice ?? 0,
  marketingCents: ADD_ON_MONTHLY_CENTS.marketing ?? 0,
  minuteCents: VOICE_PRICES.minuteCents,
  textCents: VOICE_PRICES.textCents,
} as const;

export interface PlanChoice {
  seats: number;
  /** The 12-month plan at $39 a user a month. */
  year: boolean;
  voice: boolean;
  marketing: boolean;
}

/** What the plan chosen comes to each month, cents, before any calls or texts beyond the free ones. */
export function planMonthCents(c: PlanChoice): number {
  const seat = c.year ? PLAN_CARD.yearCents : PLAN_CARD.monthCents;
  return seat * Math.max(1, c.seats) + (c.voice ? PLAN_CARD.voiceCents : 0) + (c.marketing ? PLAN_CARD.marketingCents : 0);
}

/** A choice sent from the browser, cleaned: only true booleans count. */
export function cleanPlanChoice(raw: Record<string, unknown>): Omit<PlanChoice, "seats"> {
  return { year: raw.year === true, voice: raw.voice === true, marketing: raw.marketing === true };
}

/**
 * When Stripe should first charge a plan chosen during the free month: the day it ends, when that is far enough off for
 * Stripe (a trial end must be at least two days away), else now (null).
 */
export function firstChargeAt(trial: Pick<FreeTrial, "endsAt" | "running"> | null, now: Date = new Date()): number | null {
  if (!trial?.running) return null;
  const end = new Date(trial.endsAt).getTime();
  return end - now.getTime() >= 2 * DAY + 3_600_000 ? Math.floor(end / 1000) : null;
}
