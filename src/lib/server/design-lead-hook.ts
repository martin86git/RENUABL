/**
 * Server only. The lead webhook (domain/design/lead-hook.ts): each business's private address that Zapier, a website
 * form or a lead provider posts a lead to, made a customer and a deal at "lead" at once (found by email, else mobile,
 * never overwritten; someone with an open deal gets the lead as a note on it), with no mailbox read and no Sol credit.
 * Under the tenant rule: business id first in every function a member reaches; the one public way in is by the
 * address's token. Tables made here on first use. Nothing here writes to HubSpot.
 */
import { randomBytes } from "node:crypto";
import { cleanCustomerInput } from "@/lib/domain/design/crm";
import { normaliseMobile } from "@/lib/domain/contact";
import {
  HOOK_RECENT,
  LEAD_HOOK_OFF,
  cleanHookSource,
  hookAgainNote,
  hookNote,
  hookSource,
  hookTitle,
  isHookToken,
  readHookLead,
  type HookEntry,
  type HookLead,
  type LeadHookSettings,
} from "@/lib/domain/design/lead-hook";
import { query, transaction } from "./db";
import { createCustomer, createJob, record, setJobOwner } from "./design-crm-repo";
import { isMember, knownCustomer, openDealOf, placeOf } from "./design-lead-inbox";

/** Who writes the webhook's deals and notes on the record. */
export const LEAD_HOOK_BY = "zapier";

let ready: Promise<unknown> | null = null;
const tables = () =>
  (ready ??= (async () => {
    await query(`create table if not exists design_lead_hook (
      business_id text primary key references businesses(id) on delete cascade,
      token text not null unique,
      is_on boolean not null default false,
      source text not null default '',
      give_to text,
      by_email text not null,
      updated_at timestamptz not null default now(),
      last_at timestamptz
    )`);
    await query(`create table if not exists design_lead_hook_posts (
      business_id text not null references businesses(id) on delete cascade,
      id text not null,
      at timestamptz not null default now(),
      outcome text not null,
      words text not null,
      job_id text,
      ref text not null default '',
      primary key (business_id, id)
    )`);
    await query(`create index if not exists design_lead_hook_posts_recent on design_lead_hook_posts (business_id, at desc)`);
    await query(
      `create unique index if not exists design_lead_hook_posts_ref on design_lead_hook_posts (business_id, ref) where ref <> '' and outcome in ('taken', 'noted')`,
    );
  })().catch((e) => {
    ready = null;
    throw e;
  }));

const moment = (column: string) => `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;
const newToken = () => randomBytes(24).toString("hex");

export interface LeadHookState {
  settings: LeadHookSettings;
  /** The address's secret part; made the first time the page is opened. */
  token: string;
  lastAt: string | null;
}

/** The business's webhook as set, its address made on first read (switched off until switched on). */
export async function leadHookOf(businessId: string, by: string): Promise<LeadHookState> {
  await tables();
  await query(`insert into design_lead_hook (business_id, token, by_email) values ($1, $2, $3) on conflict (business_id) do nothing`, [
    businessId,
    newToken(),
    by.toLowerCase(),
  ]);
  const rows = await query<{ token: string; on: boolean; source: string; giveTo: string | null; lastAt: string | null }>(
    `select token, is_on as on, source, give_to as "giveTo", ${moment("last_at")} as "lastAt" from design_lead_hook where business_id = $1`,
    [businessId],
  );
  const r = rows[0];
  if (!r) return { settings: LEAD_HOOK_OFF, token: "", lastAt: null };
  return { settings: { on: r.on, source: cleanHookSource(r.source), giveTo: r.giveTo }, token: r.token, lastAt: r.lastAt };
}

/** Keeps the setting; who the deals go to must be in the business. Answers a refusal in words. */
export async function saveLeadHook(
  businessId: string,
  input: LeadHookSettings,
  by: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  await leadHookOf(businessId, by);
  if (input.giveTo && !(await isMember(businessId, input.giveTo)))
    return { ok: false, message: "New deals can only be given to someone in your business." };
  await query(
    `update design_lead_hook set is_on = $2, source = $3, give_to = $4, by_email = $5, updated_at = now() where business_id = $1`,
    [businessId, input.on, input.source, input.giveTo, by.toLowerCase()],
  );
  return { ok: true };
}

/** A new address: the old one stops taking leads at once (for one that has leaked). */
export async function renewLeadHook(businessId: string, by: string): Promise<void> {
  await leadHookOf(businessId, by);
  await query(`update design_lead_hook set token = $2, by_email = $3, updated_at = now() where business_id = $1`, [
    businessId,
    newToken(),
    by.toLowerCase(),
  ]);
}

/** The latest posts, newest first. */
export async function recentHookPosts(businessId: string): Promise<HookEntry[]> {
  await tables();
  return query<HookEntry>(
    `select ${moment("at")} as at, outcome, words, job_id as "jobId" from design_lead_hook_posts where business_id = $1 order by at desc limit $2`,
    [businessId, HOOK_RECENT],
  );
}

async function keepPost(
  businessId: string,
  outcome: HookEntry["outcome"],
  words: string,
  jobId: string | null,
  ref = "",
): Promise<boolean> {
  const rows = await query<{ id: string }>(
    `insert into design_lead_hook_posts (business_id, id, outcome, words, job_id, ref) values ($1,$2,$3,$4,$5,$6)
     on conflict do nothing returning id`,
    [businessId, randomBytes(12).toString("hex"), outcome, words.slice(0, 200), jobId, ref],
  );
  return rows.length > 0;
}

/** What a post to the address answers: the status and the body, said plainly for Zapier's test step. */
export type HookAnswer = { status: number; body: { ok: boolean; message: string; deal?: string } };

/** Who a lead is, for the list. */
const whoOf = (l: HookLead) => [`${l.firstName} ${l.lastName}`.trim(), l.email || l.phone].filter(Boolean).join(" · ");

/**
 * A lead posted to a business's address. Only an address that exists and is switched on takes one; the lead becomes a
 * customer and a deal at Lead, or a note on the open deal of someone who has one. A lead whose own reference came in
 * before is taken once (Zapier retries a step that timed out).
 */
export async function takeHookPost(token: string, body: unknown, deps: { place?: typeof placeOf } = {}): Promise<HookAnswer> {
  if (!isHookToken(token)) return { status: 404, body: { ok: false, message: "There's no RENUABL address for leads here." } };
  await tables();
  const hooks = await query<{ businessId: string; on: boolean; source: string; giveTo: string | null }>(
    `select business_id as "businessId", is_on as on, source, give_to as "giveTo" from design_lead_hook where token = $1`,
    [token],
  );
  const hook = hooks[0];
  if (!hook) return { status: 404, body: { ok: false, message: "There's no RENUABL address for leads here." } };
  const businessId = hook.businessId;
  if (!hook.on)
    return { status: 409, body: { ok: false, message: "This address is switched off. Switch it on in RENUABL, under Settings, Zapier." } };

  const read = readHookLead(body);
  if (!read.ok) {
    await keepPost(businessId, "refused", read.message, null);
    return { status: 422, body: { ok: false, message: read.message } };
  }
  const lead = read.lead;
  await query(`update design_lead_hook set last_at = now() where business_id = $1`, [businessId]);
  const source = hookSource(lead, hook);

  if (lead.ref) {
    const before = await query<{ jobId: string | null }>(
      `select job_id as "jobId" from design_lead_hook_posts where business_id = $1 and ref = $2 and outcome in ('taken', 'noted') limit 1`,
      [businessId, lead.ref],
    );
    if (before[0]) {
      await keepPost(businessId, "already", `${whoOf(lead)}: came in before (reference ${lead.ref})`, before[0].jobId);
      return {
        status: 200,
        body: { ok: true, message: "This lead came in before.", ...(before[0].jobId ? { deal: before[0].jobId } : {}) },
      };
    }
  }

  const email = lead.email || null;
  const mobile = lead.phone ? normaliseMobile(lead.phone) : null;
  const known = await knownCustomer(businessId, email, mobile);
  if (known?.open) {
    const deal = await openDealOf(businessId, { email, customerId: known.id });
    if (deal) {
      await transaction((q) =>
        record(q, businessId, {
          customerId: deal.customerId,
          jobId: deal.jobId,
          kind: "note",
          text: hookAgainNote(lead, source),
          by: LEAD_HOOK_BY,
        }),
      );
      await keepPost(businessId, "noted", `${whoOf(lead)}: already has a deal, noted on it`, deal.jobId, lead.ref);
      return { status: 200, body: { ok: true, message: "They already have a deal: the lead was noted on it.", deal: deal.jobId } };
    }
  }

  const found = lead.address ? await (deps.place ?? placeOf)(lead.address) : null;
  const job = {
    title: hookTitle(lead),
    address: found?.address ?? lead.address,
    lat: found?.lat ?? null,
    lng: found?.lng ?? null,
    stage: "lead" as const,
    value: null,
    installDate: null,
    details: {},
  };
  let customerId = known?.id ?? null;
  let jobId: string;
  if (customerId) {
    const made = await createJob(businessId, customerId, job, LEAD_HOOK_BY);
    if (typeof made === "string") {
      await keepPost(businessId, "refused", `${whoOf(lead)}: that customer has no room for another deal`, null);
      return { status: 409, body: { ok: false, message: "That customer has no room for another deal." } };
    }
    jobId = made.id;
  } else {
    const person = {
      firstName: lead.firstName || "New lead",
      lastName: lead.firstName ? lead.lastName : `(${email ?? lead.phone})`,
      address: job.address,
      lat: job.lat,
      lng: job.lng,
      source,
    };
    let input = cleanCustomerInput({ ...person, phone: mobile ?? lead.phone, email: email ?? "" });
    // An email or phone the CRM won't take doesn't lose the lead: it comes without it, and the note keeps both.
    if (!input.ok) input = cleanCustomerInput({ ...person, phone: "", email: email ?? "" });
    if (!input.ok) input = cleanCustomerInput({ ...person, phone: "", email: "" });
    if (!input.ok) {
      await keepPost(businessId, "refused", `${whoOf(lead)}: ${input.message}`, null);
      return { status: 422, body: { ok: false, message: input.message } };
    }
    const made = await createCustomer(businessId, input.value, job, LEAD_HOOK_BY);
    if (made === "full" || !made.job) {
      await keepPost(businessId, "refused", `${whoOf(lead)}: the CRM is full`, null);
      return { status: 409, body: { ok: false, message: "The CRM is full." } };
    }
    customerId = made.customer.id;
    jobId = made.job.id;
  }
  const cid = customerId;
  await transaction((q) => record(q, businessId, { customerId: cid, jobId, kind: "note", text: hookNote(lead, source), by: LEAD_HOOK_BY }));
  if (hook.giveTo && (await isMember(businessId, hook.giveTo))) await setJobOwner(businessId, jobId, hook.giveTo, LEAD_HOOK_BY);
  await keepPost(businessId, "taken", `${whoOf(lead)} · ${hookTitle(lead)}`, jobId, lead.ref);
  return { status: 201, body: { ok: true, message: "Lead taken: a new deal at Lead.", deal: jobId } };
}
