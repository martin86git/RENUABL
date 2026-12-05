/**
 * Server only. The lead inbox (domain/design/lead-inbox.ts): a business's chosen Gmail mailbox read for new leads, each
 * email once by its Gmail id, a lead made a customer and a deal at "lead" in the business's own CRM (found by email,
 * else mobile, never overwritten), the original email on the deal as a note. Checked twice a day by the ten-minute cron
 * (/api/cron/sol-outbox) and on demand from Settings → CRM → Lead inbox. Under the tenant rule: business id first.
 * Nothing here writes to HubSpot.
 */
import { placeMatchesWritten } from "@/lib/domain/design/lead-address";
import { randomBytes } from "node:crypto";
import { LAUNCH_MARKET, marketDateTime, todayInMarket } from "@/lib/domain/market";
import { cleanCustomerInput } from "@/lib/domain/design/crm";
import { normaliseMobile } from "@/lib/domain/contact";
import {
  LEAD_INBOX_OFF,
  LEAD_SCHEMA,
  NOTED_ON_DEAL,
  PER_RUN,
  RECENT_SHOWN,
  SKIP_WORDS,
  cleanLeadReading,
  contactOf,
  gmailQuery,
  leadEmailOf,
  leadFirstName,
  leadNote,
  leadPrompt,
  leadTitle,
  readLeadEmail,
  replyNote,
  cleanKnown,
  cleanIgnoreSenders,
  cleanLeadSenders,
  cleanLeadSubjects,
  checkDue,
  dailyReadLimit,
  READ_GUARD,
  stoppedWords,
  nextCheck,
  cleanMailWait,
  leadSenderOf,
  skipByRule,
  type LeadSender,
  type LeadEmail,
  type LeadInboxEntry,
  type LeadInboxInput,
  type LeadInboxRun,
  type LeadInboxSettings,
  type LeadReading,
  type Skip,
} from "@/lib/domain/design/lead-inbox";
import { parseApiKey, redactSecrets } from "./bill-reader";
import { readWithClaude } from "./claude-reader";
import { query, transaction } from "./db";
import { createCustomer, createJob, record, setJobOwner } from "./design-crm-repo";
import { findCustomerByMobile } from "./renuabl-crm";
import { GmailOff, searchMessages, type GmailMessage } from "./gmail";
import { autocomplete, placeAddress } from "./google-places";
import { enforcedFor, withSolCredit } from "./sol-credits";
import { solBalanceOf } from "./design-billing-repo";
import { sendEmail, emailProvider } from "./email";
import { siteUrl } from "@/lib/domain/sms";
import { answerEmail, type MailDeps } from "./design-sol-mailbox";
import { agentSettings } from "./design-routine-settings";
import { SEND_HOURS, withinHours } from "@/lib/domain/design/sol-agents";

/** Who writes the lead inbox's deals and notes on the record. */
export const LEAD_INBOX_BY = "lead-inbox";

const moment = (column: string) => `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export interface LeadInboxState {
  settings: LeadInboxSettings;
  lastRunAt: string | null;
  lastRun: LeadInboxRun | null;
  /** Sol has stopped reading for today (READ_GUARD) and the owner hasn't lifted it: why, and the sender most read. */
  stopped?: { note: string; sender: string | null } | null;
}

/** The business's lead inbox as set, with what its last check did. */
export async function leadInboxOf(businessId: string): Promise<LeadInboxState> {
  const rows = await query<{
    owner: string | null;
    address: string | null;
    label: string | null;
    on: boolean;
    onAt: string | null;
    lastRunAt: string | null;
    lastRun: LeadInboxRun | null;
    giveTo: string | null;
    known: string;
    leadSenders: unknown;
    ignoreSenders: unknown;
    leadSubjects: unknown;
    onlyListed: boolean;
    answers: boolean;
    answerWait: number;
    answerSends: boolean;
    stoppedOn: string | null;
    stoppedNote: string | null;
    stoppedSender: string | null;
    liftedOn: string | null;
  }>(
    `select owner_email as owner, address, label, is_on as on, ${moment("on_at")} as "onAt", ${moment("last_run_at")} as "lastRunAt", last_run as "lastRun",
            give_to as "giveTo", when_known as known, lead_senders as "leadSenders", ignore_senders as "ignoreSenders",
            lead_subjects as "leadSubjects", only_listed as "onlyListed",
            answers, answer_wait as "answerWait", answer_sends as "answerSends", stopped_on as "stoppedOn", stopped_note as "stoppedNote",
            stopped_sender as "stoppedSender", lifted_on as "liftedOn"
       from design_lead_inbox where business_id = $1`,
    [businessId],
  );
  const r = rows[0];
  if (!r) return { settings: LEAD_INBOX_OFF, lastRunAt: null, lastRun: null };
  return {
    settings: {
      on: r.on,
      owner: r.owner,
      address: r.address,
      label: r.label,
      onAt: r.onAt,
      giveTo: r.giveTo,
      known: cleanKnown(r.known),
      leadSenders: cleanLeadSenders(r.leadSenders),
      ignoreSenders: cleanIgnoreSenders(r.ignoreSenders),
      leadSubjects: cleanLeadSubjects(r.leadSubjects),
      onlyListed: r.onlyListed === true,
      answers: r.answers === true,
      answerWait: cleanMailWait(r.answerWait),
      answerSends: r.answerSends === true,
    },
    lastRunAt: r.lastRunAt,
    lastRun: r.lastRun,
    stopped:
      r.stoppedOn === todayInMarket() && r.liftedOn !== r.stoppedOn
        ? { note: r.stoppedNote ?? "Sol stopped reading for today.", sender: r.stoppedSender }
        : null,
  };
}

/** The owner lifts today's reading limit: Sol reads on until midnight. */
export async function keepReadingToday(businessId: string, now = new Date()): Promise<void> {
  await query(`update design_lead_inbox set lifted_on = $2 where business_id = $1`, [businessId, todayInMarket(now)]);
}

/** Puts a sender on the never-a-lead list (from the stopped line's Pass over this sender). */
export async function passOverSender(businessId: string, sender: string): Promise<string[]> {
  const { settings } = await leadInboxOf(businessId);
  const list = cleanIgnoreSenders([...settings.ignoreSenders, sender]);
  await query(`update design_lead_inbox set ignore_senders = $2::jsonb where business_id = $1`, [businessId, JSON.stringify(list)]);
  return list;
}

/** What today's reading guards start from (READ_GUARD): reads so far today and by sender, the limit. */
async function readGuardFor(businessId: string, onAt: string | null, now: Date) {
  const today = todayInMarket(now);
  const dayStart = marketDateTime(today, 0, 0);
  const since = new Date(Date.parse(dayStart) - READ_GUARD.usualDays * 86_400_000).toISOString();
  const [counts, senders, flags] = await Promise.all([
    query<{ today: string; before: string }>(
      `select count(*) filter (where processed_at >= $2) as today, count(*) filter (where processed_at < $2 and processed_at >= $3) as before
         from design_lead_inbox_emails where business_id = $1 and sol_read`,
      [businessId, dayStart, since],
    ),
    query<{ sender: string; n: string }>(
      `select lower(from_email) as sender, count(*) as n from design_lead_inbox_emails
        where business_id = $1 and sol_read and processed_at >= $2 group by 1`,
      [businessId, dayStart],
    ),
    query<{ liftedOn: string | null }>(`select lifted_on as "liftedOn" from design_lead_inbox where business_id = $1`, [businessId]),
  ]);
  const enforced = await enforcedFor(businessId).catch(() => false);
  const creditsLeft = enforced ? ((await solBalanceOf(businessId, today).catch(() => null))?.left ?? null) : null;
  const daysOn = onAt ? Math.ceil((Date.parse(dayStart) - Date.parse(onAt)) / 86_400_000) : 1;
  const limit = dailyReadLimit({
    readsBefore: Number(counts[0]?.before ?? 0),
    daysOn,
    creditsLeft,
    lifted: flags[0]?.liftedOn === today,
  });
  const spikeOnly = dailyReadLimit({ readsBefore: Number(counts[0]?.before ?? 0), daysOn, creditsLeft: null, lifted: false });
  return {
    today,
    read: Number(counts[0]?.today ?? 0),
    bySender: new Map(senders.map((s) => [s.sender, Number(s.n)])),
    limit,
    byCredits: limit !== null && spikeOnly !== null && limit < spikeOnly,
  };
}

/** Sol stops reading for the day: kept once a day, and whoever connected the mailbox is told. */
async function stopReading(
  businessId: string,
  businessName: string,
  box: { owner: string; address: string },
  guard: { today: string; read: number; limit: number | null; byCredits: boolean; bySender: Map<string, number> },
): Promise<string> {
  const top = [...guard.bySender.entries()].sort((a, b) => b[1] - a[1])[0];
  const topSender = top && top[1] * 3 >= guard.read ? top[0] : null;
  const note = stoppedWords({ read: guard.read, limit: guard.limit ?? guard.read, byCredits: guard.byCredits, topSender });
  const rows = await query<{ id: string }>(
    `update design_lead_inbox set stopped_on = $2, stopped_note = $3, stopped_sender = $4
      where business_id = $1 and stopped_on is distinct from $2 returning business_id as id`,
    [businessId, guard.today, note, topSender],
  );
  if (rows.length && emailProvider() && !box.owner.endsWith(".example")) {
    const site = siteUrl();
    const text = [
      `${note}`,
      "",
      `Mailbox: ${box.address} (${businessName})`,
      "",
      site
        ? `Keep him reading today, or pass over a sender: ${site}/design/settings/lead-inbox`
        : "Keep him reading today in Settings → Sol's mailbox.",
    ].join("\n");
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    await sendEmail({
      to: box.owner,
      subject: `Sol stopped reading ${box.address} for today`,
      text,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#1d1d1f">${esc(text).replace(/\n/g, "<br>")}</div>`,
    }).catch((e) => console.error("lead inbox: stop notice not sent", e instanceof Error ? e.message : e));
  }
  return note;
}

/** Every mailbox the business's people have connected, each with whose it is. */
export async function businessMailboxes(businessId: string): Promise<{ owner: string; address: string }[]> {
  return query<{ owner: string; address: string }>(
    `select g.email as owner, g.address from design_gmail g
       join business_members m on m.business_id = g.business_id and lower(m.email) = g.email
      where g.business_id = $1 and g.provider = 'google' order by g.created_at, g.address`,
    [businessId],
  );
}

/** The business's people a new deal can be given to: email and name, the owner first. */
export async function leadInboxPeople(businessId: string): Promise<{ email: string; name: string }[]> {
  const rows = await query<{ email: string; first: string | null; last: string | null }>(
    `select lower(email) as email, first_name as first, last_name as last from business_members
      where business_id = $1 order by (role = 'owner') desc, created_at`,
    [businessId],
  );
  return rows.map((r) => ({ email: r.email, name: [r.first, r.last].filter(Boolean).join(" ").trim() || r.email.split("@")[0] }));
}

export const isMember = async (businessId: string, email: string) =>
  (await query(`select 1 from business_members where business_id = $1 and lower(email) = $2`, [businessId, email.toLowerCase()])).length >
  0;

/**
 * Keeps the setting. The mailbox must be one a member of this business has connected; switching it on (or choosing
 * another mailbox or label) starts it from now, so nothing that came in before is taken. Answers a refusal in words.
 */
export async function saveLeadInbox(
  businessId: string,
  input: LeadInboxInput,
  by: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  if (input.owner && input.address) {
    const boxes = await businessMailboxes(businessId);
    if (!boxes.some((b) => b.owner === input.owner && b.address === input.address))
      return { ok: false, message: "That mailbox isn't connected in your business. Connect it in Email first." };
  }
  if (input.on && !input.address) return { ok: false, message: "Choose the mailbox your leads arrive in first." };
  if (input.giveTo && !(await isMember(businessId, input.giveTo)))
    return { ok: false, message: "New deals can only be given to someone in your business." };
  await query(
    `insert into design_lead_inbox (business_id, owner_email, address, label, is_on, on_at, by_email, updated_at, give_to, when_known,
                                    lead_senders, ignore_senders, lead_subjects, only_listed, answers, answer_wait, answer_sends)
       values ($1,$2,$3,$4,$5, case when $5 then now() end, $6, now(), $7, $8, $9::jsonb, $10::jsonb, $11::jsonb, $12, $13, $14, $15)
     on conflict (business_id) do update set
       on_at = case when excluded.is_on and (not design_lead_inbox.is_on or design_lead_inbox.address is distinct from excluded.address
                  or design_lead_inbox.label is distinct from excluded.label) then now()
                  when excluded.is_on then design_lead_inbox.on_at else null end,
       owner_email = excluded.owner_email, address = excluded.address, label = excluded.label, is_on = excluded.is_on,
       by_email = excluded.by_email, updated_at = now(), give_to = excluded.give_to, when_known = excluded.when_known,
       lead_senders = excluded.lead_senders, ignore_senders = excluded.ignore_senders, lead_subjects = excluded.lead_subjects,
       only_listed = excluded.only_listed, answers = excluded.answers, answer_wait = excluded.answer_wait,
       answer_sends = excluded.answer_sends`,
    [
      businessId,
      input.owner,
      input.address,
      input.label,
      input.on,
      by.toLowerCase(),
      input.giveTo?.toLowerCase() ?? null,
      input.known,
      JSON.stringify(input.leadSenders ?? []),
      JSON.stringify(input.ignoreSenders ?? []),
      JSON.stringify(input.leadSubjects ?? []),
      input.onlyListed ?? false,
      input.answers === true,
      cleanMailWait(input.answerWait),
      input.answerSends === true,
    ],
  );
  return { ok: true };
}

/** The latest emails the lead inbox looked at, newest first. */
export async function recentLeadEmails(businessId: string, limit = RECENT_SHOWN): Promise<LeadInboxEntry[]> {
  return query<LeadInboxEntry>(
    `select e.message_id as id, e.from_email as "from", e.subject, ${moment("coalesce(e.received_at, e.processed_at)")} as at,
            e.outcome, e.reason, e.job_id as "jobId", c.name as customer
       from design_lead_inbox_emails e
       left join design_customers c on c.business_id = e.business_id and c.id = e.customer_id
      where e.business_id = $1 and e.outcome in ('taken', 'skipped', 'answered')
      order by e.processed_at desc limit $2`,
    [businessId, limit],
  );
}

/** Businesses whose lead inbox is switched on. */
export async function leadInboxBusinesses(now = new Date()): Promise<string[]> {
  const rows = await query<{ id: string; lastRunAt: string | null }>(
    `select business_id as id, ${moment("last_run_at")} as "lastRunAt" from design_lead_inbox where is_on and address is not null`,
  );
  // Only those due a check by themselves: every ten minutes in the business's own sending hours, at the check times
  // outside them (`checkDue`).
  const due: string[] = [];
  for (const r of rows) {
    const hours = (await agentSettings(r.id).catch(() => null))?.hours ?? "business";
    if (checkDue(r.lastRunAt, now, marketHour, withinHours(now, hours))) due.push(r.id);
  }
  return due;
}

/** When the business's mailbox is next checked by itself, and its hours in words, for the page. */
export async function checkTiming(
  businessId: string,
  lastRunAt: string | null,
  now = new Date(),
): Promise<{ nextCheckAt: string | null; hoursWords: string }> {
  const hours = (await agentSettings(businessId).catch(() => null))?.hours ?? "business";
  return {
    nextCheckAt: nextCheck(lastRunAt, now, marketHour, (d) => withinHours(d, hours)),
    hoursWords: SEND_HOURS[hours].words,
  };
}

/** The market's day and hour of a moment, for the twice-daily checks. */
function marketHour(d: Date): { day: string; hour: number } {
  const hour = Number(new Intl.DateTimeFormat("en-AU", { timeZone: LAUNCH_MARKET.timeZone, hour: "numeric", hourCycle: "h23" }).format(d));
  return { day: todayInMarket(d), hour };
}

/** Claims an email for this check: false when another check has it or it was dealt with (a claim left 15 minutes is stale). */
async function claim(businessId: string, e: LeadEmail, address: string): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `insert into design_lead_inbox_emails (business_id, message_id, address, from_email, subject, received_at, outcome)
       values ($1,$2,$3,$4,$5,$6,'working')
     on conflict (business_id, message_id) do update set processed_at = now()
       where design_lead_inbox_emails.outcome = 'working' and design_lead_inbox_emails.processed_at < now() - interval '15 minutes'
     returning message_id as id`,
    [businessId, e.id, address, (contactOf(e) ?? e.from).email.slice(0, 254), e.subject.slice(0, 200), e.at],
  );
  return rows.length > 0;
}

const finish = (
  businessId: string,
  id: string,
  outcome: "taken" | "skipped" | "answered",
  reason: string,
  customerId?: string,
  jobId?: string,
) =>
  query(
    `update design_lead_inbox_emails set outcome = $3, reason = $4, customer_id = $5, job_id = $6, processed_at = now()
      where business_id = $1 and message_id = $2`,
    [businessId, id, outcome, reason.slice(0, 300), customerId ?? null, jobId ?? null],
  );

const letGo = (businessId: string, id: string) =>
  query(`delete from design_lead_inbox_emails where business_id = $1 and message_id = $2 and outcome = 'working'`, [businessId, id]);

/** The customer with this email, else this mobile, with whether they have a deal that isn't lost. */
export async function knownCustomer(
  businessId: string,
  email: string | null,
  mobile: string | null,
): Promise<{ id: string; open: boolean } | null> {
  const rows = email
    ? await query<{ id: string }>(
        `select id from design_customers where business_id = $1 and lower(email) = $2 order by created_at limit 1`,
        [businessId, email.toLowerCase()],
      )
    : [];
  const id = rows[0]?.id ?? (mobile ? await findCustomerByMobile(businessId, mobile) : null);
  if (!id) return null;
  const open = await query<{ n: string }>(
    `select count(*) as n from design_jobs where business_id = $1 and customer_id = $2 and stage <> 'lost'`,
    [businessId, id],
  );
  return { id, open: Number(open[0]?.n ?? 0) > 0 };
}

/** The address found on the map (Google Places), for Sol · Leads' hello; null when there's no key or nothing agrees with what was written. */
export async function placeOf(address: string): Promise<{ address: string; lat: number; lng: number } | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!key || address.length < 8) return null;
  try {
    const token = randomBytes(16).toString("hex");
    // Only a suggestion that agrees with what was written (postcode or suburb, and house number); Google's
    // first guess can be a street of a similar name in another town.
    for (const s of (await autocomplete(address, token, key)).slice(0, 3)) {
      const a = await placeAddress(s.id, token, key);
      if (!a || a.lat === undefined || a.lng === undefined || !placeMatchesWritten(address, a)) continue;
      return { address: `${a.line}, ${a.suburb} ${a.state} ${a.postcode}`.trim(), lat: a.lat, lng: a.lng };
    }
    return null;
  } catch {
    return null;
  }
}

/** What a check can be given in place of Gmail, Claude and the map (tests). */
export interface LeadInboxDeps {
  fetch?: (who: { businessId: string; email: string }, address: string, q: string, max: number) => Promise<GmailMessage[]>;
  /** Sol's reading of one email: the reading, "out" of credits, or null when he couldn't. */
  read?: (e: LeadEmail, businessName: string) => Promise<LeadReading | "out" | null>;
  place?: (address: string) => Promise<{ address: string; lat: number; lng: number } | null>;
  now?: Date;
  /** Sol's mailbox's reading and sending, for the emails that aren't leads (tests). */
  mail?: MailDeps;
}

async function readWithSol(
  businessId: string,
  e: LeadEmail,
  businessName: string,
  from: LeadSender | null = null,
): Promise<LeadReading | "out" | null> {
  const apiKey = parseApiKey(process.env.ANTHROPIC_API_KEY);
  if (!apiKey) return null;
  try {
    const out = await withSolCredit(
      businessId,
      "inbox",
      null,
      (ai) => readWithClaude<unknown>([], LEAD_SCHEMA, leadPrompt(e, businessName, from), apiKey, ai),
      "quick",
      "lead inbox",
    );
    return out === "out" ? "out" : cleanLeadReading(out);
  } catch (err) {
    console.error("lead inbox: Sol couldn't read an email", redactSecrets(err instanceof Error ? err.message : String(err)));
    return null;
  }
}

/** Makes the lead: the customer found or made, a new deal at "lead", the original email as a note. */
async function takeLead(
  businessId: string,
  e: LeadEmail,
  r: LeadReading,
  mailbox: string,
  existing: string | null,
  place: LeadInboxDeps["place"],
  giveTo: string | null = null,
  source = "Lead inbox",
): Promise<{ customerId: string; jobId: string } | "full"> {
  const email = leadEmailOf(e, r) || null;
  const mobile = r.mobile ? normaliseMobile(r.mobile) : null;
  const found = r.address ? await (place ?? placeOf)(r.address) : null;
  const job = {
    title: leadTitle(r),
    address: found?.address ?? r.address,
    lat: found?.lat ?? null,
    lng: found?.lng ?? null,
    stage: "lead" as const,
    value: null,
    installDate: null,
    details: {},
  };
  let customerId = existing;
  let jobId: string;
  if (customerId) {
    const made = await createJob(businessId, customerId, job, LEAD_INBOX_BY);
    if (typeof made === "string") return "full";
    jobId = made.id;
  } else {
    const first = leadFirstName(e, r);
    const input = cleanCustomerInput({
      firstName: first || "New lead",
      lastName: first ? r.lastName : `(${email ?? mobile ?? "by email"})`,
      phone: mobile ?? r.mobile,
      email: email ?? "",
      address: job.address,
      lat: job.lat,
      lng: job.lng,
      source,
    });
    if (!input.ok) return "full";
    const made = await createCustomer(businessId, input.value, job, LEAD_INBOX_BY);
    if (made === "full" || !made.job) return "full";
    customerId = made.customer.id;
    jobId = made.job.id;
  }
  const cid = customerId;
  await transaction((q) =>
    record(q, businessId, { customerId: cid, jobId, kind: "note", text: leadNote(e, r, mailbox), by: LEAD_INBOX_BY }),
  );
  // Given to whoever the business chose, while they are still one of its people.
  if (giveTo && (await isMember(businessId, giveTo))) await setJobOwner(businessId, jobId, giveTo.toLowerCase(), LEAD_INBOX_BY);
  return { customerId: cid, jobId };
}

/** The newest deal that isn't lost of the customer with this email (else this customer id). */
export async function openDealOf(
  businessId: string,
  who: { email?: string | null; customerId?: string },
): Promise<{ customerId: string; jobId: string } | null> {
  const rows = await query<{ customerId: string; jobId: string }>(
    `select j.customer_id as "customerId", j.id as "jobId" from design_jobs j
       join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
      where j.business_id = $1 and j.stage <> 'lost' and (c.id = $2 or ($3 <> '' and lower(c.email) = $3))
      order by j.created_at desc limit 1`,
    [businessId, who.customerId ?? "", (who.email ?? "").toLowerCase()],
  );
  return rows[0] ?? null;
}

/** Puts a known customer's email on their open deal as a note; false when the deal can't be found. */
async function noteOnDeal(businessId: string, e: LeadEmail, mailbox: string, who: { email?: string | null; customerId?: string }) {
  const deal = await openDealOf(businessId, who);
  if (!deal) return false;
  await transaction((q) =>
    record(q, businessId, { customerId: deal.customerId, jobId: deal.jobId, kind: "note", text: replyNote(e, mailbox), by: LEAD_INBOX_BY }),
  );
  await finish(businessId, e.id, "skipped", NOTED_ON_DEAL, deal.customerId, deal.jobId);
  return true;
}

/**
 * One check of the business's lead inbox: the newest emails not looked at yet, each claimed, passed over by rule or
 * read by Sol, and a lead made a deal. An email Sol couldn't read (busy, out of credits) is let go for the next check.
 * Safe to run twice at once and again: each email is dealt with once.
 */
export async function syncLeadInbox(businessId: string, deps: LeadInboxDeps = {}): Promise<LeadInboxRun> {
  const run: LeadInboxRun = { looked: 0, taken: 0, skipped: 0, answered: 0, waiting: 0, problem: null };
  const { settings, stopped } = await leadInboxOf(businessId);
  if (!settings.on || !settings.owner || !settings.address) return { ...run, problem: "The lead inbox is switched off." };
  // Sol stopped reading for today (READ_GUARD): the emails wait, unread, until tomorrow or until the owner lifts it.
  if (stopped) return keepRun(businessId, { ...run, problem: stopped.note });
  const boxes = await businessMailboxes(businessId);
  if (!boxes.some((b) => b.owner === settings.owner && b.address === settings.address)) {
    run.problem = `${settings.address} isn't connected any more. Connect it again in Email.`;
    return keepRun(businessId, run);
  }
  const names = await query<{ name: string }>(`select name from businesses where id = $1`, [businessId]);
  const businessName = names[0]?.name ?? "the business";
  const members = await query<{ email: string }>(`select lower(email) as email from business_members where business_id = $1`, [businessId]);
  const ownAddresses = [...boxes.map((b) => b.address), ...members.map((m) => m.email)];
  let messages: GmailMessage[];
  try {
    messages = await (deps.fetch ?? searchMessages)(
      { businessId, email: settings.owner },
      settings.address,
      gmailQuery(settings, deps.now ?? new Date()),
      PER_RUN * 2,
    );
  } catch (e) {
    run.problem = e instanceof GmailOff ? e.message : "Gmail couldn't be read just now.";
    if (!(e instanceof GmailOff)) console.error("lead inbox: Gmail failed", e instanceof Error ? e.message : e);
    return keepRun(businessId, run);
  }
  const seen = messages.length
    ? new Set(
        (
          await query<{ id: string }>(
            `select message_id as id from design_lead_inbox_emails where business_id = $1 and message_id = any($2) and outcome <> 'working'`,
            [businessId, messages.map((m) => m.id)],
          )
        ).map((r) => r.id),
      )
    : new Set<string>();
  // Oldest first, so leads land in the order they came.
  const fresh = messages
    .filter((m) => !seen.has(m.id))
    .reverse()
    .slice(0, PER_RUN);
  // Whether an address already has a deal that isn't lost (a reply, not a new lead), asked once a check.
  const openFor = new Map<string, boolean>();
  const contacts = [...new Set(fresh.map((m) => contactOf(readLeadEmail(m))?.email).filter((x): x is string => Boolean(x)))];
  if (contacts.length) {
    const rows = await query<{ email: string }>(
      `select distinct lower(c.email) as email from design_customers c join design_jobs j on j.business_id = c.business_id and j.customer_id = c.id
        where c.business_id = $1 and lower(c.email) = any($2) and j.stage <> 'lost'`,
      [businessId, contacts],
    );
    for (const r of rows) openFor.set(r.email, true);
  }
  const guard = await readGuardFor(businessId, settings.onAt ?? null, deps.now ?? new Date());
  let halted = false;
  for (const m of fresh) {
    if (halted) break;
    const e = readLeadEmail(m);
    if (!(await claim(businessId, e, settings.address))) continue;
    // Before Sol is asked about this email: the day's guards. "go" counts it as read; "flood" passes it over by rule;
    // "stop" lets it go for tomorrow and stops this check.
    let counted = false;
    const mayRead = async (): Promise<"go" | "flood" | "stop"> => {
      if (counted) return "go";
      const sender = (contactOf(e) ?? e.from).email.toLowerCase();
      const n = guard.bySender.get(sender) ?? 0;
      if (n >= READ_GUARD.perSender) return "flood";
      if (guard.limit !== null && guard.read >= guard.limit) return "stop";
      guard.read++;
      guard.bySender.set(sender, n + 1);
      counted = true;
      await query(`update design_lead_inbox_emails set sol_read = true where business_id = $1 and message_id = $2`, [businessId, e.id]);
      return "go";
    };
    const halt = async () => {
      halted = true;
      run.waiting++;
      await letGo(businessId, e.id);
      run.problem = await stopReading(businessId, businessName, { owner: settings.owner!, address: settings.address! }, guard);
    };
    run.looked++;
    const skip = (why: Skip, extra = "") => {
      run.skipped++;
      return finish(businessId, e.id, "skipped", extra ? `${SKIP_WORDS[why]}: ${extra}` : SKIP_WORDS[why]);
    };
    try {
      const rule = skipByRule(e, {
        ownAddresses,
        openDealFor: (a) => openFor.get(a) === true,
        labelled: Boolean(settings.label),
        leadSenders: settings.leadSenders,
        ignoreSenders: settings.ignoreSenders,
        leadSubjects: settings.leadSubjects,
        onlyListed: settings.onlyListed,
      });
      const fromSender = leadSenderOf(e, settings.leadSenders);
      // Sol's mailbox (sol-mailbox.ts): with Sol answering, an email from a person that isn't a new lead is answered or
      // flagged by him (a customer's is also put on their deal), in place of being passed over or only noted.
      const answer = async (): Promise<boolean> => {
        const person = contactOf(e);
        if (!settings.answers || !person || !settings.owner || !settings.address) return false;
        const may = await mayRead();
        if (may === "stop") {
          await halt();
          return true;
        }
        if (may === "flood") {
          await skip("flood");
          return true;
        }
        const got = await answerEmail(
          { id: businessId, name: businessName },
          e,
          person,
          { owner: settings.owner, address: settings.address, wait: settings.answerWait, sends: settings.answerSends },
          { ...deps.mail, now: deps.mail?.now ?? deps.now },
        );
        if (got === null || got === "out") {
          run.waiting++;
          await letGo(businessId, e.id);
          if (got === "out") run.problem = "Sol is out of credits: the rest wait until there are more.";
          return true;
        }
        run.answered = (run.answered ?? 0) + 1;
        await finish(businessId, e.id, "answered", got.said);
        return true;
      };
      if (rule === "customer" && (await answer())) continue;
      if (rule) {
        if (
          rule === "customer" &&
          settings.known === "note" &&
          (await noteOnDeal(businessId, e, settings.address, { email: contactOf(e)?.email }))
        ) {
          run.skipped++;
          continue;
        }
        await skip(rule);
        continue;
      }
      const may = await mayRead();
      if (may === "stop") {
        await halt();
        continue;
      }
      if (may === "flood") {
        await skip("flood");
        continue;
      }
      const reading = await (deps.read ?? ((x, n) => readWithSol(businessId, x, n, fromSender)))(e, names[0]?.name ?? "the business");
      if (reading === "out" || reading === null) {
        run.waiting++;
        await letGo(businessId, e.id);
        if (reading === "out") run.problem = "Sol is out of credits: the rest wait until there are more.";
        continue;
      }
      if (!reading.isLead) {
        if (await answer()) continue;
        await skip("not-lead", reading.why);
        continue;
      }
      const email = leadEmailOf(e, reading) || null;
      const mobile = reading.mobile ? normaliseMobile(reading.mobile) : null;
      if (!email && !mobile) {
        await skip("no-contact");
        continue;
      }
      const known = await knownCustomer(businessId, email, mobile);
      if (known?.open) {
        if (await answer()) continue;
        if (settings.known === "note" && (await noteOnDeal(businessId, e, settings.address, { customerId: known.id }))) {
          run.skipped++;
          continue;
        }
        await skip("customer");
        continue;
      }
      const made = await takeLead(
        businessId,
        e,
        reading,
        settings.address,
        known?.id ?? null,
        deps.place,
        settings.giveTo,
        fromSender?.source || "Lead inbox",
      );
      if (made === "full") {
        await skip("full");
        continue;
      }
      run.taken++;
      if (email) openFor.set(email, true);
      await finish(businessId, e.id, "taken", reading.wants || reading.summary || "New lead", made.customerId, made.jobId);
    } catch (err) {
      run.waiting++;
      await letGo(businessId, e.id).catch(() => undefined);
      console.error("lead inbox: an email couldn't be taken", err instanceof Error ? err.message : err);
    }
  }
  return keepRun(businessId, run);
}

async function keepRun(businessId: string, run: LeadInboxRun): Promise<LeadInboxRun> {
  await query(`update design_lead_inbox set last_run_at = now(), last_run = $2 where business_id = $1`, [businessId, JSON.stringify(run)]);
  return run;
}
