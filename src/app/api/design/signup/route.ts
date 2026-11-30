import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/domain/accounts";
import { BUSINESS_TERMS_VERSION } from "@/lib/domain/design/account";
import { cleanSignup, SIGNUP_WORDS } from "@/lib/domain/design/signup";
import { openSession, SESSION_COOKIE_OPTIONS } from "@/lib/server/accounts";
import { dbConfigured } from "@/lib/server/db";
import { designAccess } from "@/lib/server/design-context";
import { isUnconfirmed, markUnconfirmed, sendConfirmLink } from "@/lib/server/design-email-confirm";
import { createBusiness, memberByEmail, saveProfile } from "@/lib/server/design-repo";
import { hasPassword, setPassword } from "@/lib/server/design-passwords";
import { allow } from "@/lib/server/rate-limit";

/**
 * POST { firstName, lastName, company, email, password, terms, kind? }: Get started (signup.ts). Makes the business
 * with this person as its owner, their name and password, signs them in, and emails a link to confirm the address.
 * Until it is pressed nothing goes to a customer (requireMember). An email already in a business, or one that already
 * has a password, is told to sign in instead. Limited per visitor, since it sends email and makes accounts.
 */
export async function POST(request: Request) {
  if (!dbConfigured()) return Response.json({ ok: false, message: "Sign-up isn't available just now." }, { status: 503 });
  if (!allow(request, "design-signup", 8))
    return Response.json({ ok: false, message: "Too many sign-ups from here. Wait a few minutes and try again." }, { status: 429 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const clean = cleanSignup(body ?? {});
  if (!clean.ok) return Response.json({ ok: false, message: clean.message }, { status: 422 });
  const s = clean.signup;
  try {
    if ((await memberByEmail(s.email)) || (await hasPassword(s.email)))
      return Response.json({ ok: false, taken: true, message: SIGNUP_WORDS.taken }, { status: 409 });
    const member = await createBusiness(s.email, s.company, BUSINESS_TERMS_VERSION, s.kind);
    await saveProfile(member.businessId, s.email, { firstName: s.firstName, lastName: s.lastName, mobile: "" });
    await setPassword(s.email, s.password);
    await markUnconfirmed(s.email);
    (await cookies()).set(SESSION_COOKIE, await openSession(s.email, "business"), SESSION_COOKIE_OPTIONS);
    const sent = await sendConfirmLink(s.email, s.firstName);
    return Response.json({ ok: true, firstName: s.firstName, confirmSent: sent });
  } catch (e) {
    console.error("sign-up failed", e instanceof Error ? e.message : e);
    return Response.json({ ok: false, message: "We couldn't make your account just now. Try again in a moment." }, { status: 503 });
  }
}

/** PUT: sends the confirmation link again to the signed-in person whose email isn't confirmed yet. */
export async function PUT(request: Request) {
  if (!allow(request, "design-confirm-resend", 5))
    return Response.json(
      { ok: false, message: "We've sent a few already. Check your inbox and spam, or wait a few minutes." },
      { status: 429 },
    );
  const access = await designAccess(true).catch(() => null);
  if (!access || access.state !== "ready") return Response.json({ ok: false, message: "Sign in first." }, { status: 401 });
  if (!(await isUnconfirmed(access.member.email))) return Response.json({ ok: true, already: true });
  const sent = await sendConfirmLink(access.member.email, access.member.firstName ?? "");
  return sent
    ? Response.json({ ok: true, message: `We've sent the link to ${access.member.email}.` })
    : Response.json({ ok: false, message: "We couldn't send the email just now. Try again in a moment." }, { status: 503 });
}
