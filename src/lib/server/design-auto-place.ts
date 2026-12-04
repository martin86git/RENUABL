/**
 * Deals with an address but no place on the map (brought in from HubSpot, a sheet or Pylon, typed as text) are found on
 * the map by themselves with Google Places, so their roof shows (4 Dec 2026, Martin: "these contacts brought in from
 * hubspot, should automatically find the address and show the google map image").
 *
 * Each deal is looked up once (`design_place_tries`, business id first), whether or not Google found it, so a bad
 * address isn't paid for on every visit; changing the deal's address clears the try (it is keyed by the address).
 * Only a place inside Australia is kept. Made-up sample customers ("Sample Street") are never looked up. The customer takes the same place when they have the same address and none.
 */
import { createHash, randomBytes } from "node:crypto";
import { roofKey } from "@/lib/domain/design/account";
import { query } from "./db";
import { linkJobsToRoof } from "./design-crm-repo";
import { autocomplete, placeAddress } from "./google-places";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= query(`create table if not exists design_place_tries (
  business_id text not null references businesses(id) on delete cascade,
  job_id text not null,
  address_hash text not null,
  found boolean not null default false,
  tried_at timestamptz not null default now(),
  primary key (business_id, job_id, address_hash)
)`).catch((e) => {
    ready = null;
    throw e;
  }));

const hashOf = (address: string) => createHash("sha256").update(address.trim().toLowerCase()).digest("hex").slice(0, 32);
const inAustralia = (lat: number, lng: number) => lat < -9 && lat > -44.5 && lng > 112 && lng < 154.5;

/** Google's place for a typed address; null with no key, no match or a place outside Australia. */
export async function findOnMap(address: string): Promise<{ lat: number; lng: number } | null> {
  const key = process.env.GOOGLE_MAPS_API_KEY?.trim();
  const text = address.trim();
  if (!key || text.length < 8) return null;
  try {
    const token = randomBytes(16).toString("hex");
    const first = (await autocomplete(text, token, key))[0];
    if (!first) return null;
    const a = await placeAddress(first.id, token, key);
    if (!a || typeof a.lat !== "number" || typeof a.lng !== "number" || !inAustralia(a.lat, a.lng)) return null;
    return { lat: a.lat, lng: a.lng };
  } catch {
    return null;
  }
}

/** The deals of the business with an address and no place, not yet tried at that address. */
async function unplaced(businessId: string, max: number, jobId?: string) {
  await table();
  const rows = await query<{ id: string; address: string; customer_id: string }>(
    `select j.id, j.address, j.customer_id from design_jobs j
       join design_customers c on c.business_id = j.business_id and c.id = j.customer_id
      where j.business_id = $1 and not coalesce(c.sample, false)
        and coalesce(c.source, '') <> 'Example deal' and (j.lat is null or j.lng is null) and length(trim(coalesce(j.address, ''))) >= 8
        and ($2::text is null or j.id = $2)
      order by j.updated_at desc limit $3`,
    [businessId, jobId ?? null, max * 3],
  );
  const tried = new Set(
    (
      await query<{ job_id: string; address_hash: string }>(
        `select job_id, address_hash from design_place_tries where business_id = $1 and job_id = any($2)`,
        [businessId, rows.map((r) => r.id)],
      )
    ).map((t) => `${t.job_id}:${t.address_hash}`),
  );
  return rows.filter((r) => !tried.has(`${r.id}:${hashOf(r.address)}`)).slice(0, max);
}

/**
 * Finds up to `max` deals on the map (one deal when `jobId` is given) and keeps their places. Answers how many were
 * placed. Never throws: a failure only leaves the deal as it was, tried.
 */
/** Deals being looked up on this server now, so two batches at once (an import and Deals) never ask Google twice. */
const looking = new Set<string>();

export async function placeUnplacedDeals(businessId: string, opts: { max?: number; jobId?: string; by?: string } = {}) {
  let placed = 0;
  try {
    const todo = (await unplaced(businessId, (opts.max ?? 10) * 2, opts.jobId)).filter((d) => !looking.has(d.id)).slice(0, opts.max ?? 10);
    todo.forEach((d) => looking.add(d.id));
    try {
      for (const deal of todo) {
        const at = await findOnMap(deal.address);
        await query(
          `insert into design_place_tries (business_id, job_id, address_hash, found) values ($1, $2, $3, $4)
         on conflict (business_id, job_id, address_hash) do update set found = excluded.found, tried_at = now()`,
          [businessId, deal.id, hashOf(deal.address), Boolean(at)],
        );
        if (!at) continue;
        const done = await query(
          `update design_jobs set lat = $3, lng = $4, roof_key = $5, updated_at = updated_at
          where business_id = $1 and id = $2 and (lat is null or lng is null) returning id`,
          [businessId, deal.id, at.lat, at.lng, roofKey(at)],
        );
        if (done.length === 0) continue;
        placed++;
        await query(
          `update design_customers set lat = $4, lng = $5
          where business_id = $1 and id = $2 and (lat is null or lng is null) and lower(trim(coalesce(address, ''))) = lower(trim($3))`,
          [businessId, deal.customer_id, deal.address, at.lat, at.lng],
        );
        // A roof the business has already drawn there joins the deal, as a typed address would.
        await linkJobsToRoof(businessId, at, opts.by ?? "renuabl");
      }
    } finally {
      todo.forEach((d) => looking.delete(d.id));
    }
  } catch (e) {
    console.error("finding deals on the map failed", e instanceof Error ? e.message : e);
  }
  return placed;
}
