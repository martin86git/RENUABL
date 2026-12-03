/**
 * A business's free month (domain/design/free-trial.ts), read from when the business was made. Only a retailer has
 * one: installers and inspectors pay no user fee.
 */
import { freeTrial, type FreeTrial } from "@/lib/domain/design/free-trial";
import { dbConfigured, query } from "./db";

export async function freeTrialOf(businessId: string, now: Date = new Date()): Promise<FreeTrial | null> {
  if (!dbConfigured()) return null;
  const rows = await query<{ created_at: string | Date; kind: string | null }>(`select created_at, kind from businesses where id = $1`, [
    businessId,
  ]);
  const r = rows[0];
  if (!r || (r.kind ?? "retailer") !== "retailer") return null;
  return freeTrial(r.created_at, now);
}

/** Whether the business is in its free month now. */
export async function inFreeMonth(businessId: string): Promise<boolean> {
  return Boolean((await freeTrialOf(businessId).catch(() => null))?.running);
}
