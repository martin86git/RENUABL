/**
 * Server only. People who asked about RENUABL Business become leads in RENUABL's own sales pipeline (30 Nov 2026,
 * Martin: "pipeline - new leads should be anyone who has requested a demo. OR any lead i create to sell renuabl to").
 * Each row of `design_leads` that is a sale (a demo request, a Talk to sales enquiry, details given in a demo account)
 * becomes a customer and a deal at "lead" in the business whose owner is RENUABL_CRM_EMAIL, once (`crm_job`), with a
 * note of what they asked. Staff only reach this: it reads across every lead.
 */
import { KIND_WORDS, PIPELINE_KINDS, type PipelineKind } from "@/lib/domain/design/business-leads";
import { query } from "./db";
import { addHomeLead, renuablCrm } from "./renuabl-crm";

interface LeadRow {
  id: string;
  kind: string;
  email: string;
  name: string | null;
  business: string | null;
  mobile: string | null;
  users: number | null;
  note: string | null;
}

/** The deal's name in the pipeline: what they asked for, and for whom. */
export function leadDealTitle(kind: string, business: string | null): string {
  const what = KIND_WORDS[kind as PipelineKind] ?? "Enquiry";
  const who = (business ?? "").replace(/\s+/g, " ").trim();
  return (who ? `${who} · ${what}` : `RENUABL Business · ${what}`).slice(0, 60);
}

/**
 * Brings every lead not yet in the pipeline into it (those still to act on: not won or lost on the older board), up to
 * `limit` a call. Each is claimed first, so two calls never make two deals. Answers how many deals were made. Does nothing while RENUABL's own CRM isn't set up.
 */
export async function bringLeadsIntoCrm(limit = 25): Promise<number> {
  if (!(await renuablCrm().catch(() => null))) return 0;
  const rows = await query<LeadRow>(
    `select id, kind, email, name, business, mobile, users, note from design_leads
      where kind = any($1) and crm_job is null and coalesce(stage, 'new') not in ('won', 'lost')
      order by at asc limit $2`,
    [PIPELINE_KINDS, limit],
  );
  let made = 0;
  for (const r of rows) {
    const claimed = await query(`update design_leads set crm_job = 'pending' where id = $1 and crm_job is null returning id`, [r.id]);
    if (!claimed.length) continue;
    const [first, ...rest] = (r.name ?? "").trim().split(/\s+/).filter(Boolean);
    const what = KIND_WORDS[r.kind as PipelineKind] ?? "Enquiry";
    const deal = await addHomeLead({
      firstName: first ?? null,
      lastName: rest.join(" ") || null,
      email: r.email,
      mobile: r.mobile,
      lookingFor: leadDealTitle(r.kind, r.business),
      source: what,
      details: {
        Company: r.business ?? undefined,
        Email: r.email,
        Mobile: r.mobile ?? undefined,
        Users: r.users ? String(r.users) : undefined,
        "They wrote": r.note ?? undefined,
      },
    }).catch(() => null);
    // One the CRM wouldn't take (an email it refuses) is marked so, not tried on every call: it stays under Enquiries.
    await query(`update design_leads set crm_job = $2 where id = $1`, [r.id, deal?.jobId ?? "none"]);
    if (deal) made += 1;
  }
  return made;
}

/** The same, never throwing: a lead page carries on whether or not its deal was made. */
export async function leadsIntoCrmQuietly(): Promise<void> {
  await bringLeadsIntoCrm().catch((e) => console.error("leads not brought into RENUABL's CRM", e instanceof Error ? e.message : e));
}
