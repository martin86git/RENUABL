import { normaliseEmail } from "@/lib/domain/accounts";
import { NO_PLAN_FOR_KIND, billsFor, cleanKind } from "@/lib/domain/design/business-kind";
import { ENTERPRISE_FROM, cleanSeats } from "@/lib/domain/design/plans";
import { dbConfigured } from "@/lib/server/db";
import { memberByEmail } from "@/lib/server/design-repo";
import { subscriptionOf } from "@/lib/server/design-billing-repo";
import { allow } from "@/lib/server/rate-limit";
import { createPlanCheckout, stripeClient } from "@/lib/server/stripe";
import { findPlanCode, type FoundCode } from "@/lib/server/stripe-plan-codes";
import { PLAN_CODE_WORDS, cleanPlanCode, freeForGood } from "@/lib/domain/design/plan-codes";
import { ADD_ON_MONTHLY_CENTS, type AddOnKey } from "@/lib/domain/design/add-ons";
import { cleanPlanChoice, firstChargeAt } from "@/lib/domain/design/free-trial";
import { designAccess } from "@/lib/server/design-context";
import { freeTrialOf } from "@/lib/server/design-free-trial";
import { addOnProduct } from "@/lib/server/design-addons";
import type { CheckoutAddOn } from "@/lib/server/stripe";

/**
 * POST { email, seats, interval }: starts a sign-up. Answers with Stripe's own secure page, where the card is taken
 * for the plan, charged there and then; Stripe then sends them back to /design/welcome. Nothing is kept here: the
 * subscription is recorded when Stripe says it was made (the webhook, or the welcome page). An email already in a
 * business that pays no user fee (an installer or inspector, business-kind.ts) is refused: it has no plan to start.
 */
export async function POST(request: Request) {
  if (!allow(request, "design-subscribe", 20))
    return Response.json({ ok: false, message: "Too many tries in the last hour. Please try again shortly." }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  // A code (plan-codes.ts), looked up in Stripe: { do: "code", code } only checks it and says what it gives.
  let code: FoundCode | null = null;
  if (body.code !== undefined && body.code !== "") {
    const typed = cleanPlanCode(body.code);
    if (!typed) return Response.json({ ok: false, message: PLAN_CODE_WORDS.badCode }, { status: 422 });
    const stripeForCode = stripeClient();
    code = stripeForCode ? await findPlanCode(stripeForCode, typed).catch(() => null) : null;
    if (!code) return Response.json({ ok: false, message: PLAN_CODE_WORDS.notFound }, { status: 422 });
  }
  if (body.do === "code")
    return code
      ? Response.json({ ok: true, code: code.code, words: code.words, free: freeForGood(code.coupon) })
      : Response.json({ ok: false, message: PLAN_CODE_WORDS.badCode }, { status: 422 });
  // Signed in (the plan card, free-trial.ts): the plan is the signed-in owner's own, by their own email.
  const access = await designAccess().catch(() => null);
  const signedIn = access?.state === "ready" && !access.locked && !access.member.viewedBy ? access.member : null;
  const email = signedIn ? normaliseEmail(signedIn.email) : normaliseEmail(body.email);
  if (!email) return Response.json({ ok: false, message: "Enter your work email address." }, { status: 422 });
  const member = dbConfigured() ? await memberByEmail(email).catch(() => null) : null;
  if (member && !billsFor(cleanKind(member.businessKind), "plan"))
    return Response.json({ ok: false, message: NO_PLAN_FOR_KIND }, { status: 409 });
  // A business with a plan already isn't sold a second one (3 Nov 2026, a bug review: both billed, and the older one
  // couldn't be cancelled from Billing): its users and term are changed in Billing.
  const current = member ? await subscriptionOf(member.businessId).catch(() => null) : null;
  if (current && !["canceled", "incomplete_expired"].includes(current.status))
    return Response.json(
      { ok: false, message: "Your business already has a plan. Sign in and open Settings, Billing to change it." },
      { status: 409 },
    );
  const seats = cleanSeats(body.seats ?? 1);
  if (!seats)
    return Response.json({ ok: false, message: `For ${ENTERPRISE_FROM} users or more, talk to us about Enterprise.` }, { status: 422 });
  // Monthly only: yearly is no longer sold (plans.ts); the 12-month plan is chosen in Billing.
  const stripe = stripeClient();
  if (!stripe)
    return Response.json(
      { ok: false, message: "Sign-up isn't open just yet. Leave your details under Enterprise and we'll be in touch." },
      { status: 503 },
    );
  try {
    // The plan card's choices: the 12-month plan, and add-ons (Voice AI, Marketing AI) as items of their own.
    const choice = cleanPlanChoice(body);
    const keys: AddOnKey[] = [...(choice.voice ? (["voice"] as const) : []), ...(choice.marketing ? (["marketing"] as const) : [])];
    const addOns: CheckoutAddOn[] = [];
    for (const key of keys) {
      const cents = ADD_ON_MONTHLY_CENTS[key];
      if (cents !== null) addOns.push({ key, cents, product: await addOnProduct(stripe, key) });
    }
    // Chosen in the free month: Stripe's first charge is the day it ends.
    const trial = signedIn ? await freeTrialOf(signedIn.businessId).catch(() => null) : null;
    const url = await createPlanCheckout(stripe, {
      email,
      seats,
      origin: new URL(request.url).origin,
      code,
      year: choice.year,
      addOns,
      trialEnd: firstChargeAt(trial),
      business: signedIn?.businessId ?? null,
    });
    return Response.json({ ok: true, url });
  } catch (e) {
    console.error("trial checkout failed", e instanceof Error ? e.message : e);
    return Response.json({ ok: false, message: "We couldn't open the payment page just now. Please try again." }, { status: 502 });
  }
}
