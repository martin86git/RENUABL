/**
 * Sol's monthly plans, offered from the Add-ons section of the settings menu (2 Dec 2026, Martin: "I want to offer
 * renewable the CRM for free therefore marketing soul and voice agents are the paid add-ons"; he chose monthly tiers).
 * PLACEHOLDER prices and credits until Martin confirms them: until then choosing one is a request (RENUABL's staff are
 * emailed, nothing is charged), and the packs (sol-credits.ts) stay on top of whichever plan.
 */
export const SOL_PLANS = [
  { key: "lite", name: "Sol Lite", cents: 2900, credits: 300, line: "For one person asking Sol through the day." },
  { key: "pro", name: "Sol Pro", cents: 7900, credits: 1_000, line: "For a small team writing, quoting and following up with Sol." },
  { key: "max", name: "Sol Max", cents: 19900, credits: 3_000, line: "For a busy team that leans on Sol for everything." },
] as const;

export type SolPlan = (typeof SOL_PLANS)[number];
export type SolPlanKey = SolPlan["key"];

/** The plan named by the browser, or null. */
export function cleanSolPlan(v: unknown): SolPlanKey | null {
  return SOL_PLANS.find((p) => p.key === v)?.key ?? null;
}

export const solPlanOf = (key: SolPlanKey): SolPlan => SOL_PLANS.find((p) => p.key === key)!;

export const SOL_PLAN_NOTES = [
  "An everyday answer is 1 credit, a deep one 3; research online adds 2.",
  "Credits start again on the 1st of each month. Packs you buy never expire.",
  "Prices include GST. Cancel any time.",
] as const;

/** Said while the prices are being confirmed: choosing a plan asks for it, nothing is charged. */
export const SOL_PLAN_PENDING =
  "Sol's plans are being finalised. Choosing one tells our team, who'll confirm it with you before anything is charged.";

/** The note RENUABL's staff are sent when a business asks for a plan. */
export function solPlanRequestNote(p: { plan: SolPlanKey; business: string; by: string }): string {
  const plan = solPlanOf(p.plan);
  return `${p.business} (${p.by}) asked for ${plan.name}: $${plan.cents / 100} a month, ${plan.credits.toLocaleString("en-AU")} Sol credits. Nothing has been charged. Confirm the plan with them and set it up.`;
}
