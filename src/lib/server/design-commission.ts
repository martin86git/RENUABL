/**
 * Server only. The sales a period's commission statement is worked out from (domain/design/commission-statement.ts):
 * the business's deals won in the period, each with its owner and the commission its signed proposal carries (the
 * option the customer chose). Business id first, from the signed-in member only; costs are in it, so the route lets
 * only a member who sees costs have it.
 */
import type { CommissionSale } from "@/lib/domain/design/commission-statement";
import { WON_STAGES } from "@/lib/domain/design/crm";
import { internalForChoice, recommendedGoal, type OptionKey, type ProposalInternal, type ProposalView } from "@/lib/domain/design/proposal";
import { LAUNCH_MARKET } from "@/lib/domain/market";
import type { ISODate } from "@/lib/domain/types";
import { query } from "./db";

const stages = WON_STAGES.map((s) => `'${s}'`).join(",");
const wonDay = `to_char(coalesce(j.won_at, j.updated_at) at time zone '${LAUNCH_MARKET.timeZone}', 'YYYY-MM-DD')`;

export async function commissionSales(businessId: string, from: ISODate, to: ISODate): Promise<CommissionSale[]> {
  const rows = await query<{
    id: string;
    owner: string | null;
    customer: string;
    title: string;
    won_on: ISODate;
    value: number | null;
    internal: ProposalInternal | null;
    option: OptionKey | null;
    kw: number | null;
    storage: string | null;
  }>(
    `select j.id, j.owner_email as owner, c.name as customer, j.title, ${wonDay} as won_on, j.value::float8 as value,
            j.kw::float8 as kw, j.details->>'batteryStorage' as storage,
            s.internal, s.accepted_option as option
       from design_jobs j
       join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
       left join lateral (
         select v.internal, v.accepted_option
           from design_proposals p
           join design_proposal_versions v on v.business_id = p.business_id and v.proposal_id = p.id
          where p.business_id = j.business_id and p.job_id = j.id and v.accepted_at is not null
          order by v.accepted_at desc limit 1
       ) s on true
      where j.business_id = $1 and j.stage in (${stages}) and c.sample = false
        and ${wonDay} between $2 and $3`,
    [businessId, from, to],
  );
  return rows.map((r) => {
    const internal = r.internal ? internalForChoice(r.internal, r.option) : null;
    const commission = internal
      ? Math.round(internal.lines.filter((l) => l.group === "Commission").reduce((t, l) => t + l.amount, 0))
      : null;
    return {
      jobId: r.id,
      owner: r.owner,
      customer: r.customer,
      title: r.title,
      wonOn: r.won_on,
      value: Math.round(r.value ?? 0),
      commission,
      kw: r.kw,
      batteryKwh: Number(/([\d.]+)\s*kwh/i.exec(r.storage ?? "")?.[1]) || 0,
    };
  });
}

/** A proposal out on one of a salesperson's deals, with the commission it carries if signed as recommended. */
export interface CommissionOut {
  jobId: string;
  customer: string;
  title: string;
  commission: number;
}

/**
 * The live proposals on a salesperson's open deals (not signed, not taken back, price still standing): what each would
 * pay if the customer signs the recommended system. Before any hurdle or cap over a period.
 */
export async function commissionOut(businessId: string, owner: string, today: ISODate): Promise<CommissionOut[]> {
  const rows = await query<{ id: string; customer: string; title: string; internal: ProposalInternal; view: ProposalView }>(
    `select j.id, c.name as customer, j.title, v.internal, v.view
       from design_jobs j
       join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
       join design_proposals p on p.business_id = j.business_id and p.job_id = j.id and p.withdrawn_at is null
       join lateral (
         select v.internal, v.view from design_proposal_versions v
          where v.business_id = p.business_id and v.proposal_id = p.id
          order by v.version desc limit 1
       ) v on true
      where j.business_id = $1 and j.owner_email = $2 and j.stage in ('lead','designed','proposal') and c.sample = false`,
    [businessId, owner.toLowerCase()],
  );
  return rows.flatMap((r) => {
    if (r.view.validUntil && r.view.validUntil < today) return [];
    const internal = internalForChoice(r.internal, recommendedGoal(r.view));
    const commission = Math.round(internal.lines.filter((l) => l.group === "Commission").reduce((t, l) => t + l.amount, 0));
    return commission > 0 ? [{ jobId: r.id, customer: r.customer, title: r.title, commission }] : [];
  });
}
