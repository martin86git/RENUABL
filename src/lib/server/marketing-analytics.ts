/**
 * Server only. Marketing's reports (29 Nov 2026, Martin): every rate an email tool shows, for the whole business, each
 * campaign, each sequence and each of its emails, read from design_marketing_sends and design_marketing_clicks. The
 * tenant rule holds: the business id first in every function, from the signed-in member only.
 */
import {
  NO_COUNTS,
  linkTable,
  timeline,
  type CampaignAnalytics,
  type CampaignReportLine,
  type DayLine,
  type EmailCounts,
  type MarketingOverview,
  type RecipientRow,
} from "@/lib/domain/marketing/analytics";
import { cleanSequence } from "@/lib/domain/marketing/sequences";
import { query } from "./db";

const moment = (column: string) => `to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** One row of EmailCounts over the sends `s` in scope. A person counts as a scanner click when every click of theirs was one. */
const COUNTS = `count(*) filter (where s.status = 'sent')::int as sent,
  count(*) filter (where s.status in ('queued', 'sending'))::int as queued,
  count(*) filter (where s.status = 'failed')::int as failed,
  count(*) filter (where s.status = 'skipped')::int as skipped,
  count(*) filter (where s.opened_at is not null)::int as opened,
  coalesce(sum(s.open_count), 0)::int as opens,
  count(*) filter (where s.clicked_at is not null)::int as clicked,
  coalesce(sum(s.click_count), 0)::int as clicks,
  count(*) filter (where s.clicked_at is not null
    and exists (select 1 from design_marketing_clicks k where k.send_id = s.id)
    and not exists (select 1 from design_marketing_clicks k where k.send_id = s.id and not k.machine))::int as "machineClicked",
  count(*) filter (where s.unsubscribed_at is not null)::int as unsubscribed,
  count(*) filter (where s.bounced_at is not null)::int as bounced,
  count(*) filter (where s.complained_at is not null)::int as complained`;

const counted = (r: Partial<EmailCounts> | null | undefined): EmailCounts => ({ ...NO_COUNTS, ...(r ?? {}) });

/** The business's sending over the last `days` (by when each email went), with every campaign and sequence for all time. */
export async function marketingOverview(businessId: string, days: number): Promise<MarketingOverview> {
  const since = `now() - make_interval(days => ${Math.max(1, Math.min(365, Math.round(days)))})`;
  const [totals, daily, campaigns, sequences, steps] = await Promise.all([
    query<EmailCounts>(
      `select ${COUNTS} from design_marketing_sends s where s.business_id = $1 and (s.sent_at >= ${since} or s.status in ('queued','sending'))`,
      [businessId],
    ),
    query<DayLine>(
      `select to_char((s.sent_at at time zone 'Australia/Melbourne')::date, 'YYYY-MM-DD') as day,
              count(*)::int as sent, count(*) filter (where s.opened_at is not null)::int as opened,
              count(*) filter (where s.clicked_at is not null)::int as clicked
         from design_marketing_sends s where s.business_id = $1 and s.status = 'sent' and s.sent_at >= ${since}
        group by 1 order by 1`,
      [businessId],
    ),
    query<Omit<CampaignReportLine, "counts"> & { counts: EmailCounts | null }>(
      `select c.id, c.name, c.content->>'subject' as subject, c.status, l.name as "listName", ${moment("c.started_at")} as "startedAt",
              (select row_to_json(x) from (select ${COUNTS} from design_marketing_sends s where s.campaign_id = c.id and s.business_id = c.business_id) x) as counts
         from design_marketing_campaigns c left join design_marketing_lists l on l.id = c.list_id and l.business_id = c.business_id
        where c.business_id = $1 and c.status <> 'draft'
        order by coalesce(c.started_at, c.send_at, c.created_at) desc limit 200`,
      [businessId],
    ),
    query<{ id: string; name: string; status: string; draft: unknown; counts: EmailCounts | null }>(
      `select q.id, q.name, q.status, q.draft,
              (select row_to_json(x) from (select ${COUNTS} from design_marketing_sends s where s.sequence_id = q.id and s.business_id = q.business_id) x) as counts
         from design_marketing_sequences q where q.business_id = $1 order by q.created_at desc`,
      [businessId],
    ),
    query<EmailCounts & { sequenceId: string; step: number }>(
      `select s.sequence_id as "sequenceId", s.step, ${COUNTS} from design_marketing_sends s
        where s.business_id = $1 and s.sequence_id is not null group by s.sequence_id, s.step`,
      [businessId],
    ),
  ]);
  return {
    days,
    totals: counted(totals[0]),
    daily,
    campaigns: campaigns.map((c) => ({ ...c, counts: counted(c.counts) })),
    sequences: sequences
      .map((q) => {
        const draft = cleanSequence(q.draft);
        // A send's step is its place in the sequence's steps (waits included), so the subject is read from there.
        const mine = steps.filter((s) => s.sequenceId === q.id).sort((a, b) => a.step - b.step);
        return {
          id: q.id,
          name: q.name,
          status: q.status,
          counts: counted(q.counts),
          steps: mine.map(({ step, ...c }) => {
            const at = draft.steps[step];
            const { sequenceId: _, ...figures } = c;
            void _;
            return { step, subject: at?.kind === "email" ? at.content.subject : `Email ${step + 1}`, counts: counted(figures) };
          }),
        };
      })
      .filter((q) => q.counts.sent + q.counts.queued > 0 || q.status === "on"),
  };
}

/** One campaign's whole report; null when it isn't this business's. */
export async function campaignAnalytics(businessId: string, id: string, now = new Date()): Promise<CampaignAnalytics | null> {
  const camp = await query<{ started_at: string | null }>(
    `select ${moment("started_at")} as started_at from design_marketing_campaigns where business_id = $1 and id = $2`,
    [businessId, id],
  );
  if (!camp[0]) return null;
  const [counts, times, clicks, recipients] = await Promise.all([
    query<EmailCounts>(`select ${COUNTS} from design_marketing_sends s where s.business_id = $1 and s.campaign_id = $2`, [businessId, id]),
    query<{ opened: string | null; clicked: string | null }>(
      `select ${moment("s.opened_at")} as opened, ${moment("s.clicked_at")} as clicked from design_marketing_sends s
        where s.business_id = $1 and s.campaign_id = $2 and (s.opened_at is not null or s.clicked_at is not null)`,
      [businessId, id],
    ),
    query<{ index: number; url: string; sendId: string }>(
      `select k.link_index as index, k.url, k.send_id as "sendId" from design_marketing_clicks k
         join design_marketing_sends s on s.id = k.send_id and s.business_id = k.business_id
        where k.business_id = $1 and s.campaign_id = $2 and not k.machine`,
      [businessId, id],
    ),
    query<RecipientRow>(
      `select c.email, trim(concat_ws(' ', c.first_name, c.last_name)) as name, c.company, s.status,
              ${moment("s.sent_at")} as "sentAt", ${moment("s.opened_at")} as "openedAt", s.open_count as opens,
              ${moment("s.clicked_at")} as "clickedAt", s.click_count as clicks, ${moment("s.unsubscribed_at")} as "unsubscribedAt",
              ${moment("s.bounced_at")} as "bouncedAt", ${moment("s.complained_at")} as "complainedAt"
         from design_marketing_sends s join design_marketing_contacts c on c.id = s.contact_id and c.business_id = s.business_id
        where s.business_id = $1 and s.campaign_id = $2
        order by s.click_count desc, s.open_count desc, s.sent_at desc nulls last limit 10000`,
      [businessId, id],
    ),
  ]);
  return {
    counts: counted(counts[0]),
    timeline: timeline(
      camp[0].started_at,
      times.flatMap((t) => (t.opened ? [t.opened] : [])),
      times.flatMap((t) => (t.clicked ? [t.clicked] : [])),
      now,
    ),
    links: linkTable(clicks),
    recipients,
  };
}
