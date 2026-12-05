/**
 * Server only. Sol's mailbox (domain/design/sol-mailbox.ts): the emails in a business's lead inbox mailbox that aren't
 * new leads, read by Sol and either answered after a countdown, flagged for the team, or left. Under the tenant rule:
 * business id first. Replies go from the mailbox itself through Gmail, in the email's own thread; a demo sends nothing.
 */
import { randomBytes } from "node:crypto";
import { STAGE_LABELS, type JobStage } from "@/lib/domain/design/crm";
import { suburbOfAddress } from "@/lib/domain/design/deal-feed";
import type { LeadEmail } from "@/lib/domain/design/lead-inbox";
import { nextOpen, sendAt, withinHours } from "@/lib/domain/design/sol-agents";
import {
  REPLY_MAX,
  REPLY_SCHEMA,
  cleanMailReading,
  keptWords,
  mayReplyAgain,
  replyPrompt,
  replySubject,
  signedReply,
  cleanMessageId,
  type MailContext,
  type MailItem,
  type MailMove,
  type MailReading,
} from "@/lib/domain/design/sol-mailbox";
import { tidyWords } from "@/lib/domain/design/lead-inbox";
import { siteUrl } from "@/lib/domain/sms";
import { parseApiKey, redactSecrets } from "./bill-reader";
import { readWithClaude } from "./claude-reader";
import { query, transaction } from "./db";
import { record } from "./design-crm-repo";
import { isDemoBusiness } from "./design-demo-check";
import { agentSettings } from "./design-routine-settings";
import { sendEmail, emailProvider } from "./email";
import { changeEmail, replyFromGmail } from "./gmail";
import { withSolCredit } from "./sol-credits";

/** Who writes Sol's mailbox lines on a deal's record. */
export const SOL_MAILBOX_BY = "sol";

const moment = (column: string) => `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** What answering can be given in place of Claude and Gmail (tests). */
export interface MailDeps {
  read?: (e: LeadEmail, ctx: MailContext) => Promise<MailReading | "out" | null>;
  send?: (item: SendRow) => Promise<void>;
  now?: Date;
}

async function readWithSol(businessId: string, e: LeadEmail, ctx: MailContext): Promise<MailReading | "out" | null> {
  const apiKey = parseApiKey(process.env.ANTHROPIC_API_KEY);
  if (!apiKey) return null;
  try {
    // A reply someone will read is deep work (sol-routing.ts).
    const out = await withSolCredit(
      businessId,
      "inbox",
      null,
      (ai) => readWithClaude<unknown>([], REPLY_SCHEMA, replyPrompt(e, ctx), apiKey, ai),
      "deep",
      "sol mailbox",
    );
    return out === "out" ? "out" : cleanMailReading(out);
  } catch (err) {
    console.error("sol mailbox: Sol couldn't read an email", redactSecrets(err instanceof Error ? err.message : String(err)));
    return null;
  }
}

/** The customer with this email and their newest deal that isn't lost, for Sol's reading and the deal's record. */
async function customerOf(
  businessId: string,
  email: string,
): Promise<{ customerId: string; jobId: string | null; name: string; deal: string; stage: string; suburb: string } | null> {
  const rows = await query<{
    customerId: string;
    name: string;
    jobId: string | null;
    title: string | null;
    stage: string | null;
    address: string | null;
  }>(
    `select c.id as "customerId", c.name, j.id as "jobId", j.title, j.stage, j.address
       from design_customers c
       left join lateral (select id, title, stage, address from design_jobs
                           where business_id = c.business_id and customer_id = c.id and stage <> 'lost'
                           order by created_at desc limit 1) j on true
      where c.business_id = $1 and lower(c.email) = $2 order by c.created_at limit 1`,
    [businessId, email.toLowerCase()],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    customerId: r.customerId,
    jobId: r.jobId,
    name: r.name,
    deal: r.title ?? "",
    stage: r.stage ? (STAGE_LABELS[r.stage as JobStage] ?? r.stage) : "",
    suburb: r.address ? suburbOfAddress(r.address) : "",
  };
}

/** Replies Sol has sent, or has lined up, to this address in the last day. */
async function repliesToday(businessId: string, to: string): Promise<number> {
  const rows = await query<{ n: string }>(
    `select count(*) as n from design_sol_mail where business_id = $1 and to_email = $2 and state in ('counting','held','sent')
        and created_at > now() - interval '1 day'`,
    [businessId, to.toLowerCase()],
  );
  return Number(rows[0]?.n ?? 0);
}

/** What answering one email came to, for the lead inbox's list. */
export type Answered = { said: string } | "out" | null;

/**
 * Sol's answer to one email from a person that isn't a new lead: read once; a reply lined up with its countdown, or
 * flagged for the team (the mailbox's owner told), or left. A customer's email is written on their deal's record
 * either way. Null when Sol couldn't read it (busy, no key): the lead inbox lets the email go for the next check.
 */
export async function answerEmail(
  business: { id: string; name: string },
  e: LeadEmail,
  contact: { name: string; email: string },
  box: { owner: string; address: string; wait: number; sends?: boolean },
  deps: MailDeps = {},
): Promise<Answered> {
  const now = deps.now ?? new Date();
  const customer = await customerOf(business.id, contact.email);
  const ctx: MailContext = {
    business: business.name,
    mailbox: box.address,
    customer:
      customer && customer.jobId ? { name: customer.name, deal: customer.deal, stage: customer.stage, suburb: customer.suburb } : null,
  };
  const reading = await (deps.read ?? ((x, c) => readWithSol(business.id, x, c)))(e, ctx);
  if (reading === "out" || reading === null) return reading;

  if (customer) {
    await transaction((q) =>
      record(q, business.id, {
        customerId: customer.customerId,
        jobId: customer.jobId,
        kind: "note",
        text: [
          `Email to ${box.address} from ${contact.name || contact.email} <${contact.email}>: ${e.subject}`,
          ...(reading.about ? [`Sol read it as: ${reading.about}`] : []),
          ...(reading.action === "reply"
            ? ["Sol has a reply lined up in Sol's mailbox."]
            : reading.action === "team"
              ? ["Sol says the team should answer it."]
              : []),
          "",
          tidyWords(e.words, 3_000),
        ].join("\n"),
        by: SOL_MAILBOX_BY,
      }),
    ).catch((err) => console.error("sol mailbox: the email couldn't go on the deal", err instanceof Error ? err.message : err));
  }

  if (reading.action === "none") return { said: `No reply needed · ${reading.why || reading.about}` };

  let action = reading.action;
  let problem: string | null = null;
  if (action === "reply" && !mayReplyAgain(await repliesToday(business.id, contact.email))) {
    action = "team";
    problem = "Sol has answered this address a few times today, so he left this one for you.";
  }
  const hours = (await agentSettings(business.id)).hours;
  const id = randomBytes(12).toString("hex");
  // Drafting (the default) leaves the reply held for a person; sending himself counts it down.
  const sends = box.sends === true;
  const firesAt = action === "reply" && sends ? sendAt(now.toISOString(), hours, now, box.wait) : null;
  const made = await query<{ id: string }>(
    `insert into design_sol_mail (id, business_id, message_id, thread_id, rfc_id, address, owner_email, to_email, to_name, subject, words,
                                  about, reply, state, fires_at, customer_id, job_id, problem)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     on conflict (business_id, message_id) do nothing returning id`,
    [
      id,
      business.id,
      e.id,
      e.threadId,
      cleanMessageId(e.messageId),
      box.address,
      box.owner,
      contact.email.toLowerCase(),
      contact.name.slice(0, 120),
      replySubject(e.subject),
      keptWords(e),
      reading.about,
      reading.reply.slice(0, REPLY_MAX),
      action === "reply" ? (sends ? "counting" : "held") : "team",
      firesAt,
      customer?.customerId ?? null,
      customer?.jobId ?? null,
      problem,
    ],
  );
  if (!made.length) return { said: "Already answered" };
  if (action === "team") {
    await tellOwner(business, box, contact, e.subject, reading.about || reading.why).catch((err) =>
      console.error("sol mailbox: the team couldn't be told", err instanceof Error ? err.message : err),
    );
    return { said: `For your team · ${reading.about || reading.why}` };
  }
  if (!sends) {
    await tellOwner(business, box, contact, e.subject, reading.about, reading.reply).catch((err) =>
      console.error("sol mailbox: the draft couldn't be told", err instanceof Error ? err.message : err),
    );
    return { said: `Sol drafted a reply · ${reading.about}` };
  }
  return { said: `Sol has a reply lined up · ${reading.about}` };
}

/**
 * Tells whoever connected the mailbox that an email needs a person, from RENUABL's sender: one for the team, or (with
 * `draft`) a reply Sol has drafted and left ready to send.
 */
async function tellOwner(
  business: { id: string; name: string },
  box: { owner: string; address: string },
  contact: { name: string; email: string },
  subject: string,
  about: string,
  draft?: string,
): Promise<void> {
  if (!emailProvider() || box.owner.endsWith(".example") || (await isDemoBusiness(business.id))) return;
  const site = siteUrl();
  const link = site ? `${site}/design/settings/lead-inbox` : null;
  const text = [
    draft
      ? `Sol has drafted a reply to an email to ${box.address}. It is ready for you to read and send.`
      : `An email to ${box.address} needs someone from ${business.name} to answer it. Sol hasn't replied.`,
    "",
    `From: ${contact.name ? `${contact.name} <${contact.email}>` : contact.email}`,
    `Subject: ${subject}`,
    ...(about ? [`What it's about: ${about}`] : []),
    ...(draft ? ["", "Sol's draft:", draft] : []),
    "",
    link ? `${draft ? "Send, change or drop it" : "See it"} in Sol's mailbox: ${link}` : "See it in Settings → Sol's mailbox.",
  ].join("\n");
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  await sendEmail({
    to: box.owner,
    subject: `${draft ? "Sol drafted a reply" : "Sol needs you on an email"}: ${subject}`.slice(0, 160),
    text,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1d1d1f">${esc(text).replace(/\n/g, "<br>")}</div>`,
  });
}

/** Sol's mailbox queue, newest first. */
export async function mailQueue(businessId: string, limit = 40): Promise<MailItem[]> {
  return query<MailItem>(
    `select m.id, m.state, m.to_email as "to", m.to_name as "toName", m.subject, m.about, m.reply,
            ${moment("m.fires_at")} as "firesAt", ${moment("m.created_at")} as at, m.job_id as "jobId", c.name as customer,
            m.problem, m.done_by as "doneBy"
       from design_sol_mail m
       left join design_customers c on c.business_id = m.business_id and c.id = m.customer_id
      where m.business_id = $1
      order by case when m.state in ('counting','held','team','failed') then 0 else 1 end, m.created_at desc
      limit $2`,
    [businessId, limit],
  );
}

/** One row as sending needs it. */
export interface SendRow {
  id: string;
  businessId: string;
  owner: string;
  address: string;
  to: string;
  subject: string;
  reply: string;
  threadId: string;
  messageId: string;
  rfcId: string | null;
  customerId: string | null;
  jobId: string | null;
}

async function gmailSend(row: SendRow, business: string): Promise<void> {
  await replyFromGmail(
    { businessId: row.businessId, email: row.owner },
    row.address,
    { to: [row.to], cc: [], subject: row.subject, body: signedReply(row.reply, business), size: "normal" },
    { threadId: row.threadId, inReplyTo: row.rfcId },
  );
}

/** Sends one item now, claimed first so it goes once. "gone" when it isn't there to send. */
export async function sendMailItem(
  business: { id: string; name: string },
  id: string,
  by: string,
  from: readonly string[] = ["counting"],
  deps: MailDeps = {},
): Promise<"sent" | "gone" | "failed"> {
  if (await isDemoBusiness(business.id)) return "failed";
  const rows = await query<SendRow & { was: string }>(
    `with old as (select id, state as was from design_sol_mail where business_id = $1 and id = $2 and state = any($4) for update)
     update design_sol_mail m set state = 'sent', done_at = now(), done_by = $3, problem = null
       from old where m.business_id = $1 and m.id = old.id
      returning m.id, m.business_id as "businessId", m.owner_email as owner, m.address, m.to_email as "to", m.subject, m.reply,
                m.thread_id as "threadId", m.message_id as "messageId", m.rfc_id as "rfcId", m.customer_id as "customerId",
                m.job_id as "jobId", old.was`,
    [business.id, id, by.toLowerCase(), [...from]],
  );
  const row = rows[0];
  if (!row) return "gone";
  try {
    await (deps.send ?? ((r) => gmailSend(r, business.name)))(row);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("sol mailbox: a reply couldn't be sent", redactSecrets(message));
    await query(
      `update design_sol_mail set state = 'failed', done_at = null, done_by = null, problem = $3 where business_id = $1 and id = $2`,
      [business.id, id, /connect it again|isn't connected/i.test(message) ? message.slice(0, 200) : "Gmail couldn't send it just now."],
    );
    return "failed";
  }
  if (!deps.send)
    await changeEmail({ businessId: row.businessId, email: row.owner }, row.address, row.messageId, "read").catch(() => undefined);
  if (row.customerId) {
    const customerId = row.customerId;
    await transaction((q) =>
      record(q, business.id, {
        customerId,
        jobId: row.jobId,
        kind: "email",
        text: `To: ${row.to}\nSubject: ${row.subject}\n\n${signedReply(row.reply, business.name)}`.slice(0, 2000),
        by: SOL_MAILBOX_BY,
      }),
    ).catch(() => console.error("sol mailbox: a sent reply couldn't go on the deal"));
  }
  return "sent";
}

/** A person's move on an item. False when the item isn't in a state that takes it. */
export async function moveMailItem(
  business: { id: string; name: string },
  id: string,
  move: MailMove,
  by: string,
  reply?: string,
  now = new Date(),
): Promise<"done" | "sent" | "gone" | "failed"> {
  const who = by.toLowerCase();
  if (move === "send") return sendMailItem(business, id, who, ["counting", "held", "failed"]);
  if (move === "edit") {
    const words = tidyWords(reply ?? "", REPLY_MAX);
    if (!words) return "gone";
    // A reply a person changed waits for them: it is held until they send it or let Sol.
    const rows = await query(
      `update design_sol_mail set reply = $3, state = 'held', fires_at = null where business_id = $1 and id = $2
          and state in ('counting','held','failed') returning id`,
      [business.id, id, words],
    );
    return rows.length ? "done" : "gone";
  }
  const hours = (await agentSettings(business.id)).hours;
  const sql: Record<Exclude<MailMove, "send" | "edit">, [string, unknown[]]> = {
    hold: [`state = 'held', fires_at = null`, []],
    release: [`state = 'counting', fires_at = $4`, [withinHours(now, hours) ? now.toISOString() : nextOpen(now, hours)]],
    dismiss: [`state = 'dismissed', fires_at = null, done_at = now(), done_by = $3`, []],
    done: [`state = 'dismissed', done_at = now(), done_by = $3`, []],
  };
  const from: Record<Exclude<MailMove, "send" | "edit">, string[]> = {
    hold: ["counting"],
    release: ["held"],
    dismiss: ["counting", "held", "failed"],
    done: ["team"],
  };
  const [set, extra] = sql[move];
  const rows = await query(
    `update design_sol_mail set ${set} where business_id = $1 and id = $2 and $3::text is not null and state = any($${3 + extra.length + 1}) returning id`,
    [business.id, id, who, ...extra, from[move]],
  );
  return rows.length ? "done" : "gone";
}

/** Sends every reply whose countdown has run out, inside the business's hours. */
export async function sendDueMail(business: { id: string; name: string }, now = new Date(), deps: MailDeps = {}): Promise<number> {
  const hours = (await agentSettings(business.id)).hours;
  if (!withinHours(now, hours)) return 0;
  const due = await query<{ id: string }>(
    `select id from design_sol_mail where business_id = $1 and state = 'counting' and fires_at <= $2 order by fires_at limit 10`,
    [business.id, now.toISOString()],
  );
  let sent = 0;
  for (const d of due) if ((await sendMailItem(business, d.id, SOL_MAILBOX_BY, ["counting"], deps)) === "sent") sent++;
  return sent;
}

/** Businesses with a reply due now. */
export async function businessesWithDueMail(now = new Date()): Promise<{ id: string; name: string }[]> {
  return query<{ id: string; name: string }>(
    `select distinct b.id, b.name from design_sol_mail m join businesses b on b.id = m.business_id
      where m.state = 'counting' and m.fires_at <= $1`,
    [now.toISOString()],
  );
}
