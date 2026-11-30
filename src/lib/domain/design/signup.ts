/**
 * Get started (30 Nov 2026, Martin: Pylon opens a register page, Stripe the same; "yes" to one page that makes the
 * account first and asks for the plan after). `/get-started`: Continue with Google, or first and last name, company,
 * work email and password with the terms ticked, and the account is made and signed in there and then. An email typed
 * here isn't proven yet, so a confirmation link is sent and, until it is pressed, nothing goes to a customer
 * (`UNCONFIRMED_REFUSAL`, refused on every action that publishes or sends). Google proves the email itself.
 */
import { normaliseEmail } from "../accounts";
import { BUSINESS_NAME_MISSING, cleanBusinessName, readTermsTick, BUSINESS_TERMS_MISSING } from "./account";
import { cleanKind, type BusinessKind } from "./business-kind";
import { passwordProblem } from "./password";
import { NAME_MAX, PROFILE_WORDS } from "./profile";

export interface Signup {
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  password: string;
  kind: BusinessKind;
}

export const SIGNUP_WORDS = {
  title: "Get started",
  intro: "Make your account, then choose your plan. It takes a minute.",
  google: "Continue with Google",
  or: "or",
  create: "Create account",
  creating: "Creating your account…",
  haveAccount: "Already have an account?",
  signIn: "Sign in",
  badEmail: "Enter a valid work email.",
  taken: "That email already has an account. Sign in instead.",
  welcome: (first: string) => `Welcome, ${first}`,
  gettingReady: "Getting things ready…",
} as const;

/** What a person who hasn't confirmed their email is told when they try to send or publish to a customer. */
export const UNCONFIRMED_REFUSAL = "Confirm your email first: press the link we emailed you. Until then nothing can be sent to a customer.";

const cleanName = (raw: unknown): string =>
  typeof raw === "string"
    ? raw
        .replace(/[\u0000-\u001f<>]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, NAME_MAX)
    : "";

/** The form as sent, checked; answers the sign-up or the first thing wrong with it. */
export function cleanSignup(body: Record<string, unknown>): { ok: true; signup: Signup } | { ok: false; message: string } {
  const firstName = cleanName(body.firstName);
  const lastName = cleanName(body.lastName);
  if (!firstName || !lastName) return { ok: false, message: PROFILE_WORDS.missingName };
  const company = cleanBusinessName(body.company);
  if (!company) return { ok: false, message: BUSINESS_NAME_MISSING };
  const email = normaliseEmail(body.email);
  if (!email) return { ok: false, message: SIGNUP_WORDS.badEmail };
  const password = typeof body.password === "string" ? body.password : "";
  const problem = passwordProblem(password);
  if (problem) return { ok: false, message: problem };
  if (!readTermsTick(body.terms)) return { ok: false, message: BUSINESS_TERMS_MISSING };
  return { ok: true, signup: { firstName, lastName, company, email, password, kind: cleanKind(body.kind) } };
}
