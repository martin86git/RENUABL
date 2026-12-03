/**
 * Which of Sol's monthly plans a business asked for (domain/design/sol-plans.ts), while the plans are placeholders and
 * nothing is charged: one row a business, business id first, so the Add-ons toggle shows it as asked for.
 */
import { cleanSolPlan, type SolPlanKey } from "@/lib/domain/design/sol-plans";
import { query } from "./db";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= query(`create table if not exists design_sol_plan (
  business_id text primary key references businesses(id) on delete cascade,
  plan text not null,
  by_email text not null,
  asked_at timestamptz not null default now()
)`).catch((e) => {
    ready = null;
    throw e;
  }));

export async function solPlanAsked(businessId: string): Promise<SolPlanKey | null> {
  await table();
  const rows = await query<{ plan: string }>(`select plan from design_sol_plan where business_id = $1`, [businessId]);
  return cleanSolPlan(rows[0]?.plan);
}

export async function askForSolPlan(businessId: string, plan: SolPlanKey, by: string): Promise<void> {
  await table();
  await query(
    `insert into design_sol_plan (business_id, plan, by_email) values ($1, $2, $3)
     on conflict (business_id) do update set plan = excluded.plan, by_email = excluded.by_email, asked_at = now()`,
    [businessId, plan, by],
  );
}

export async function withdrawSolPlan(businessId: string): Promise<void> {
  await table();
  await query(`delete from design_sol_plan where business_id = $1`, [businessId]);
}
