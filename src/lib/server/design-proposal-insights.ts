/**
 * Visits to a customer's proposal, configurator and order page (30 Nov 2026, Martin): one row a visit a page, business
 * id first, the beats from the page added up (`mergeBeat`). Made by the file itself. Never a visit from the business's
 * own people (its preview, or a member opening the link).
 */
import { createHash } from "node:crypto";
import { FROM_CUSTOMER } from "@/lib/domain/design/proposal";
import { INSIGHT_LIMITS, mergeBeat, readVisit, visitLine, type Beat, type Visit } from "@/lib/domain/design/proposal-insights";
import { record } from "./design-crm-repo";
import { query, transaction } from "./db";
import { proposalJob } from "./design-proposal-repo";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= query(`create table if not exists design_proposal_visits (
  business_id text not null references businesses(id) on delete cascade,
  job_id text not null,
  token text not null,
  visit text not null,
  page text not null,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  data jsonb not null,
  primary key (business_id, token, visit, page)
);
create index if not exists design_proposal_visits_job on design_proposal_visits (business_id, job_id, last_at);
create index if not exists design_proposal_visits_last on design_proposal_visits (last_at);
alter table design_proposal_visits add column if not exists activity_id text`).catch((e) => {
    ready = null;
    throw e;
  }));

/**
 * A beat from the customer's page, added to its visit. Nothing is kept for a link we never made, a proposal taken back,
 * or someone signed in to the business that sent it (`notBusiness`). Once the visit has had `VISIT_LINE_FROM` seconds
 * of use it is one line on the deal's timeline (`visitLine`, by the customer), kept up to date as the visit goes on.
 */
export async function keepBeat(token: string, beat: Beat, notBusiness?: string): Promise<boolean> {
  const job = await proposalJob(token).catch(() => null);
  if (!job || job.withdrawn || job.businessId === notBusiness) return false;
  if (!beat.active && !Object.keys(beat.picks).length && !beat.taps.length && !beat.scroll) return false;
  await table();
  return transaction(async (q) => {
    const rows = await q<{ data: unknown; activity_id: string | null }>(
      `select data, activity_id from design_proposal_visits where business_id = $1 and token = $2 and visit = $3 and page = $4 for update`,
      [job.businessId, token, beat.visit, beat.page],
    );
    const now = new Date().toISOString();
    if (!rows[0]) {
      const count = await q<{ n: string }>(`select count(*) n from design_proposal_visits where business_id = $1 and token = $2`, [
        job.businessId,
        token,
      ]);
      if (Number(count[0]?.n ?? 0) >= INSIGHT_LIMITS.visits) return false;
    }
    const merged = mergeBeat(rows[0] ? readVisit(rows[0].data) : null, beat, now);
    await q(
      `insert into design_proposal_visits (business_id, job_id, token, visit, page, started_at, last_at, data)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (business_id, token, visit, page) do update set last_at = excluded.last_at, data = excluded.data`,
      [job.businessId, job.jobId, token, beat.visit, beat.page, merged.startedAt, merged.lastAt, JSON.stringify(merged)],
    );
    const line = visitLine(merged, job.labels);
    if (line) {
      const kept = rows[0]?.activity_id;
      if (kept) {
        await q(`update design_activity set text = $3 where business_id = $1 and id = $2`, [job.businessId, kept, line]);
      } else {
        const made = await record(q, job.businessId, {
          customerId: job.customerId,
          jobId: job.jobId,
          kind: "proposal",
          text: line,
          by: FROM_CUSTOMER,
        });
        await q(`update design_proposal_visits set activity_id = $5 where business_id = $1 and token = $2 and visit = $3 and page = $4`, [
          job.businessId,
          token,
          beat.visit,
          beat.page,
          made.id,
        ]);
      }
    }
    return true;
  });
}

/** Every visit to a deal's proposal, oldest first. */
export async function visitsForJob(businessId: string, jobId: string): Promise<Visit[]> {
  await table();
  const rows = await query<{ data: unknown }>(
    `select data from design_proposal_visits where business_id = $1 and job_id = $2 order by started_at limit 1000`,
    [businessId, jobId],
  );
  return rows.flatMap((r) => readVisit(r.data) ?? []);
}

/**
 * Visits across every real business over the last `days` (made-up businesses left out), for RENUABL's own view. Each
 * carries only a hash of its link, to count proposals; nothing says whose it is.
 */
export async function platformVisits(days = 90): Promise<(Visit & { proposal: string })[]> {
  await table();
  const rows = await query<{ data: unknown; token: string }>(
    `select v.data, v.token from design_proposal_visits v
      where v.last_at > now() - ($1 || ' days')::interval
        and not exists (select 1 from business_members m
          where m.business_id = v.business_id and m.role = 'owner' and m.email like '%.example')
      order by v.last_at desc limit 20000`,
    [String(days)],
  );
  return rows.flatMap((r) => {
    const v = readVisit(r.data);
    return v ? [{ ...v, proposal: createHash("sha256").update(r.token).digest("hex").slice(0, 12) }] : [];
  });
}
