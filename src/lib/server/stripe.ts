/** Server only. Stripe Checkout (embedded payment form) for the refundable deposit. */
import Stripe from "stripe";
import { DEPOSIT, depositCents } from "@/lib/domain/deposit";
import {
  COMMIT_MONTHS,
  COMMIT_SEAT_CENTS,
  addMonthsISO,
  SEAT_MONTHLY_CENTS,
  dollars,
  packDollars,
  packPriceCents,
  type BillingInterval,
  type TokenPack,
} from "@/lib/domain/design/plans";
import { PLAN_CODE_WORDS, freeForGood } from "@/lib/domain/design/plan-codes";
import type { FoundCode } from "./stripe-plan-codes";
import { INVOICE_FOOTER, gstTaxRate, packInvoice, portalWithoutCancel, seatItem, termOf } from "./stripe-billing";

/** The API version and beta flag Stripe's embedded checkout form needs. */
export const STRIPE_API_VERSION = "2026-03-25.dahlia; custom_checkout_payment_form_preview=v1";

export function stripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  return key ? new Stripe(key, { apiVersion: STRIPE_API_VERSION as Stripe.LatestApiVersion }) : null;
}

function depositParams(opts: { reference: string; email?: string | null }) {
  return {
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: DEPOSIT.currency,
          unit_amount: depositCents(),
          product_data: {
            name: DEPOSIT.description,
            description: `Reservation ${opts.reference}. Fully refundable until your installation partner confirms the site visit.`,
          },
        },
      },
    ],
    billing_address_collection: "auto",
    phone_number_collection: { enabled: false },
    automatic_tax: { enabled: false },
    submit_type: "book",
    shipping_address_collection: { allowed_countries: ["AU"] },
    locale: "en-GB",
    customer_email: opts.email || undefined,
    client_reference_id: opts.reference,
    metadata: { reference: opts.reference, kind: "deposit" },
    payment_intent_data: {
      metadata: { reference: opts.reference, kind: "deposit" },
      description: `${DEPOSIT.description} ${opts.reference}`,
    },
  } satisfies Stripe.Checkout.SessionCreateParams;
}

/**
 * A Checkout Session for the deposit, shown as Stripe's embedded payment form
 * on our deposit page (cards, Apple Pay, Google Pay). Returns its client secret.
 * The reservation reference, receipt email and metadata stay attached so the
 * webhook can note the payment on the customer's HubSpot contact.
 */
export async function createDepositCheckout(stripe: Stripe, opts: { reference: string; email?: string | null; origin: string }) {
  const session = await stripe.checkout.sessions.create({
    ...depositParams(opts),
    ui_mode: "form",
    integration_identifier: "custom_embedded_web_0002",
    return_url: `${opts.origin}/deposit/paid?ref=${encodeURIComponent(opts.reference)}&session_id={CHECKOUT_SESSION_ID}`,
  });
  if (!session.client_secret) throw new Error("Stripe returned no client secret");
  return session.client_secret;
}

/** The backup: the same deposit on Stripe's own hosted payment page, when the embedded form can't load. Returns its URL. */
export async function createHostedDepositCheckout(stripe: Stripe, opts: { reference: string; email?: string | null; origin: string }) {
  const session = await stripe.checkout.sessions.create({
    ...depositParams(opts),
    success_url: `${opts.origin}/deposit/paid?ref=${encodeURIComponent(opts.reference)}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.origin}/deposit?ref=${encodeURIComponent(opts.reference)}`,
  });
  if (!session.url) throw new Error("Stripe returned no checkout URL");
  return session.url;
}

/*
 * RENUABL's own plans for solar businesses (`domain/design/plans.ts`): a subscription a user a month or year, charged
 * at checkout (no free trial since 3 Nov 2026), and design-token packs. Prices go up as `price_data`, so nothing has to be set up in Stripe's Dashboard
 * first; they include GST, as the page says, so Stripe adds no tax. Hosted Checkout: Stripe's own secure page.
 */

/** What Stripe's page and the receipts call the plan. */
const PLAN_NAME = "RENUABL for solar businesses";

/** An add-on chosen on the plan card: its Stripe product and price a month, cents. */
export interface CheckoutAddOn {
  key: string;
  product: string;
  cents: number;
}

/**
 * A sign-up (3 Dec 2026, Martin: the free month first, then the card): the plan for `seats` users at $49 a user a month,
 * or $39 on the 12-month plan (`year`), and any add-ons chosen on the plan card as items of their own. Chosen during the
 * free month (free-trial.ts), Stripe's first charge is the day it ends (`trialEnd`), so nothing is charged early; after
 * it, the first month is charged now. A code (plan-codes.ts) is a discount on top. Returns the page's URL.
 */
export async function createPlanCheckout(
  stripe: Stripe,
  opts: {
    email: string;
    seats: number;
    interval?: BillingInterval;
    origin: string;
    code?: FoundCode | null;
    year?: boolean;
    addOns?: CheckoutAddOn[];
    /** Unix seconds: when the free month ends and the first charge is made. */
    trialEnd?: number | null;
    business?: string | null;
  },
): Promise<string> {
  const code = opts.code ?? null;
  const tax = await gstTaxRate(stripe);
  const seatCents = opts.year ? COMMIT_SEAT_CENTS : SEAT_MONTHLY_CENTS;
  const firstBill = new Date((opts.trialEnd ?? Math.floor(Date.now() / 1000)) * 1000).toISOString().slice(0, 10);
  const term: Record<string, string> = opts.year
    ? { term: "commit", commit_from: firstBill, commit_until: addMonthsISO(firstBill, COMMIT_MONTHS) }
    : {};
  const addOns = opts.addOns ?? [];
  const extras = addOns.reduce((n, a) => n + a.cents, 0);
  const monthly = seatCents * opts.seats + extras;
  const when = opts.trialEnd
    ? `Nothing is charged today. Your first bill is on ${new Date(opts.trialEnd * 1000).toLocaleDateString("en-AU", { day: "numeric", month: "long", timeZone: "Australia/Melbourne" })}, when your free month ends.`
    : "Your first month is charged today.";
  const session = await stripe.checkout.sessions.create({
    ...(code ? { discounts: [{ promotion_code: code.id }] } : {}),
    mode: "subscription",
    customer_email: opts.email,
    payment_method_collection: code && freeForGood(code.coupon) ? "if_required" : "always",
    billing_address_collection: "auto",
    automatic_tax: { enabled: false },
    locale: "en-GB",
    line_items: [
      {
        quantity: opts.seats,
        tax_rates: [tax],
        price_data: {
          currency: "aud",
          unit_amount: seatCents,
          recurring: { interval: "month" },
          product_data: {
            name: PLAN_NAME,
            description: opts.year ? "A user, on the 12-month plan. Includes GST." : "A user. Includes GST.",
          },
        },
      },
      ...addOns.map((a) => ({
        quantity: 1,
        tax_rates: [tax],
        price_data: { currency: "aud", product: a.product, unit_amount: a.cents, recurring: { interval: "month" as const } },
      })),
    ],
    subscription_data: {
      description: INVOICE_FOOTER,
      ...(opts.trialEnd ? { trial_end: opts.trialEnd } : {}),
      metadata: {
        kind: "design-plan",
        email: opts.email,
        ...term,
        ...(addOns.length ? { addons: addOns.map((a) => a.key).join(",") } : {}),
        ...(opts.business ? { business: opts.business } : {}),
      },
    },
    metadata: { kind: "design-plan", email: opts.email, ...(code ? { code: code.code } : {}) },
    custom_text: {
      submit: {
        message: code
          ? freeForGood(code.coupon)
            ? `Code ${code.code}: ${PLAN_CODE_WORDS.forever}`
            : `Code ${code.code}: ${code.words}. ${when}`
          : `${when} Then ${dollars(monthly)} a month, including GST${addOns.some((a) => a.key === "voice") ? ", plus calls and texts beyond the free ones" : ""}.${opts.year ? " The 12-month plan runs for 12 months." : " Cancel any time."}`,
      },
    },
    success_url: `${opts.origin}/design/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.origin}/design`,
  });
  if (!session.url) throw new Error("Stripe returned no checkout URL");
  return session.url;
}

/** A pack of design tokens for a business, paid now. Returns the page's URL. */
export async function createTokenCheckout(
  stripe: Stripe,
  opts: { businessId: string; email: string; pack: TokenPack; customer: string | null; origin: string; form?: string },
): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    ...(opts.customer ? { customer: opts.customer } : { customer_email: opts.email, customer_creation: "always" as const }),
    automatic_tax: { enabled: false },
    locale: "en-GB",
    line_items: [
      {
        quantity: 1,
        tax_rates: [await gstTaxRate(stripe)],
        price_data: {
          currency: "aud",
          unit_amount: packPriceCents(opts.pack),
          product_data: {
            name: `${packDollars(opts.pack)} design credits`,
            description: `RENUABL designer credits: 3 a site, 7 with a battery. Includes GST.`,
          },
        },
      },
    ],
    invoice_creation: packInvoice(opts.businessId),
    metadata: { kind: "design-tokens", business: opts.businessId, tokens: String(opts.pack), email: opts.email },
    // Stripe's card form inside the usage box (23 Nov 2026, Martin): it comes back to the page it was opened on.
    ...(opts.form
      ? {
          ui_mode: "form" as const,
          return_url: `${opts.origin}${opts.form}${opts.form.includes("?") ? "&" : "?"}usage=bought&bought={CHECKOUT_SESSION_ID}`,
        }
      : {
          success_url: `${opts.origin}/design/settings/billing?bought={CHECKOUT_SESSION_ID}`,
          cancel_url: `${opts.origin}/design/settings/billing`,
        }),
  });
  const answer = opts.form ? session.client_secret : session.url;
  if (!answer) throw new Error("Stripe returned no checkout to open");
  return answer;
}

/** Stripe's own page for the card, details and invoices (cancelling is in Billing, `cancelPlan`). Returns its URL. */
export async function billingPortalUrl(stripe: Stripe, customer: string, origin: string): Promise<string> {
  const portal = await stripe.billingPortal.sessions.create({
    customer,
    configuration: await portalWithoutCancel(stripe),
    return_url: `${origin}/design/settings/billing`,
  });
  return portal.url;
}

/** What we keep of a subscription Stripe sends: its status, seats, interval, trial and period end, and its term. */
export function subscriptionFacts(sub: Stripe.Subscription) {
  const item = seatItem(sub);
  const interval: BillingInterval = item?.price?.recurring?.interval === "year" ? "year" : "month";
  const term = termOf(sub);
  return {
    term: term.term,
    commitFrom: term.from,
    commitUntil: term.until,
    stripeSubscription: sub.id,
    stripeCustomer: typeof sub.customer === "string" ? sub.customer : (sub.customer?.id ?? null),
    status: sub.status,
    interval,
    seats: item?.quantity ?? 1,
    trialEnd: sub.trial_end,
    periodEnd: item?.current_period_end ?? null,
  };
}
