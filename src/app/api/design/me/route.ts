import { BUSINESS_TERMS_VERSION, can } from "@/lib/domain/design/account";
import { cleanKind, needsPlan, planLive } from "@/lib/domain/design/business-kind";
import { freeTrialOf } from "@/lib/server/design-free-trial";
import { isDemoEmail } from "@/lib/domain/design/demo";
import { sampleByEmail } from "@/lib/domain/design/staff-view";
import { subscriptionOf } from "@/lib/server/design-billing-repo";
import { renewSessionCookie } from "@/lib/server/accounts";
import { answer, designAccess } from "@/lib/server/design-context";
import { staffBehind } from "@/lib/server/design-staff-view";
import { marketingOn } from "@/lib/server/marketing-access";
import { isUnconfirmed } from "@/lib/server/design-email-confirm";
import { isNotBilled } from "@/lib/server/design-not-billed";
import { existingSignInPage, rememberSignInPage } from "@/lib/server/design-sign-in-page";

/**
 * GET: who the roof designer is being used by. Signed out, the designer keeps
 * its work on the device. `state` says what a signed-in person still has to
 * do before their work is kept for a business: name one ("no-business") or
 * accept the terms ("needs-terms").
 */
export async function GET() {
  return answer(async () => {
    // Strict (23 Nov 2026, Martin: signed out far too quickly): a database that is slow to wake answers 503 and the
    // page asks again, instead of reading as signed out.
    const access = await designAccess(true);
    if (access.state === "signed-out") return Response.json({ signedIn: false });
    await renewSessionCookie();
    const member = access.state === "no-business" ? null : access.member;
    const staff = await staffBehind().catch(() => null);
    // A new retailer's owner chooses a plan and pays before going in (needsPlan). Not RENUABL's own business, nor the
    // sample businesses staff look through.
    const demo = isDemoEmail(member?.email);
    // Nor a business RENUABL doesn't bill (design-not-billed.ts), set by staff on /admin.
    const notBilled = member ? await isNotBilled(member.businessId).catch(() => false) : false;
    const exempt =
      !member ||
      notBilled ||
      demo ||
      Boolean(sampleByEmail(access.email)) ||
      access.email.toLowerCase() === process.env.RENUABL_CRM_EMAIL?.trim().toLowerCase();
    const plan = exempt ? null : await subscriptionOf(member.businessId).catch(() => undefined);
    // The free month (free-trial.ts): no plan is asked for while it runs; its owner sees a banner in its last days.
    const trial = exempt || planLive(plan?.status) ? null : await freeTrialOf(member.businessId).catch(() => null);
    const planDue =
      !exempt &&
      plan !== undefined &&
      needsPlan(cleanKind(member.businessKind), member.role, plan?.status ?? null, Boolean(trial?.running));
    const trialShown = trial?.running && member?.role === "owner" && !member.viewedBy ? trial : null;
    // Marketing (domain/marketing/access.ts): a retailer's add-on (add-ons.ts), RENUABL's own business always.
    const marketing = member ? await marketingOn(member.businessId).catch(() => false) : false;
    // The business's own sign-in page, remembered on this device so signing in again starts there (not while
    // viewing as someone, a demo or a staff sample).
    if (member && !member.viewedBy && !demo && !staff) {
      const page = await existingSignInPage(member.businessId).catch(() => null);
      if (page) await rememberSignInPage(page);
    }
    // Get started (signup.ts): an email not yet confirmed, so the shell offers to resend the link.
    const unconfirmed = member && !member.viewedBy ? await isUnconfirmed(member.email).catch(() => false) : false;
    return Response.json({
      signedIn: true,
      ...(unconfirmed ? { unconfirmed: true } : {}),
      state: access.state,
      email: access.email,
      business: member && { id: member.businessId, name: member.businessName, role: member.role, kind: member.businessKind },
      // What this person may do, as the server will enforce it: the screens only use it to show or hide.
      may: member && {
        costs: can(member.role, "costs", member.permissions),
        prices: can(member.role, "prices", member.permissions),
        publish: can(member.role, "publish", member.permissions),
        members: can(member.role, "members", member.permissions),
      },
      termsVersion: BUSINESS_TERMS_VERSION,
      // The screen lock (screen-lock.ts): the shell covers itself until it is unlocked.
      ...(access.state === "ready" && access.locked ? { locked: true } : {}),
      ...(planDue ? { needsPlan: true } : {}),
      ...(trialShown ? { trial: { endsAt: trialShown.endsAt, daysLeft: trialShown.daysLeft, remind: trialShown.remind } } : {}),
      ...(marketing ? { marketing: true } : {}),
      // A demo account (demo.ts): no plan asked for, and the shell says it is a demo.
      ...(demo ? { demo: true, ...(member?.firstName ? {} : { demoNeedsDetails: true }) } : {}),
      // About you (profile.ts): their own first name to greet them by, or, until given, that it is still to ask. Not
      // while viewing as someone, nor in the sample businesses staff look through.
      ...(member?.firstName ? { firstName: member.firstName } : {}),
      // The welcome on Today (welcome.ts), until they finish or skip it. Not while viewing as someone.
      ...(member && member.welcomed === false && !member.viewedBy ? { welcome: true } : {}),
      // The tour of a deal (deal-tour.ts) has been seen by this person, on any device.
      ...(member?.dealTourSeen || member?.viewedBy ? { dealTourSeen: true } : {}),
      ...(member && !member.firstName && !member.viewedBy && !demo && !sampleByEmail(access.email) ? { needsProfile: true } : {}),
      // The owner viewing as this member: whose own view it really is.
      ...(member?.viewedBy ? { viewedBy: member.viewedBy } : {}),
      // RENUABL staff: Settings offers View as a retailer, installer or inspector; while in a sample, which one.
      ...(staff ? { staff: true, ...(sampleByEmail(access.email) ? { staffViewing: sampleByEmail(access.email)!.kind } : {}) } : {}),
    });
  });
}
