/**
 * Server only. Emails not yet confirmed (signup.ts): an account made at /get-started with an email and password is
 * kept here until its owner presses the link we email (redeemLoginToken) or signs in with Google, both of which prove
 * the email. While kept, `requireMember` refuses everything that publishes or sends to a customer. Every account made
 * before 30 Nov 2026, and every one made through Google or a sign-in link, was never here, so it is confirmed.
 */
import { LOGIN_LINK_MINUTES } from "@/lib/domain/accounts";
import { confirmBusinessEmail } from "@/lib/domain/emails";
import { siteUrl } from "@/lib/domain/sms";
import { createLoginToken } from "./accounts";
import { query } from "./db";
import { sendEmail } from "./email";

let ready: Promise<unknown> | null = null;
const ensure = () =>
  (ready ??= query(`create table if not exists design_unconfirmed (
    email text primary key,
    since timestamptz not null default now()
  )`).catch((e) => {
    ready = null;
    throw e;
  }));

export async function markUnconfirmed(email: string): Promise<void> {
  await ensure();
  await query(`insert into design_unconfirmed (email) values ($1) on conflict (email) do nothing`, [email.toLowerCase()]);
}

/** The email is proven: a sign-in link pressed, or Google. Never fails the sign-in it comes with. */
export async function markConfirmed(email: string): Promise<void> {
  try {
    await ensure();
    await query(`delete from design_unconfirmed where email = $1`, [email.toLowerCase()]);
  } catch (e) {
    console.error("email confirmation not kept", e instanceof Error ? e.message : e);
  }
}

export async function isUnconfirmed(email: string): Promise<boolean> {
  await ensure();
  const rows = await query<{ email: string }>(`select email from design_unconfirmed where email = $1`, [email.toLowerCase()]);
  return rows.length > 0;
}

/**
 * Emails the link that confirms the address (a one-time sign-in link, so pressing it also signs them in). Answers
 * whether it went. Never throws. On a developer's own computer with no email service the link is printed instead.
 */
export async function sendConfirmLink(email: string, firstName: string): Promise<boolean> {
  try {
    const site = siteUrl();
    if (!site) return false;
    const token = await createLoginToken(email, "business", "/design");
    const link = `${site}/api/auth/callback?token=${token}&for=design`;
    if (process.env.NODE_ENV !== "production" && !process.env.VERCEL && !process.env.SENDGRID_API_KEY && !process.env.RESEND_API_KEY) {
      console.info(`\nConfirm link for ${email}, printed because no email service is set up on this computer:\n  ${link}\n`);
      return true;
    }
    await sendEmail({ to: email, ...confirmBusinessEmail({ link, minutes: LOGIN_LINK_MINUTES, firstName }) });
    return true;
  } catch (e) {
    console.error("confirm email not sent", e instanceof Error ? e.message : e);
    return false;
  }
}
