/**
 * Server only. Copies Primero's proposals onto the deals brought in from HubSpot (domain/design/primero-proposals.ts).
 * Each deal is asked for once and what became of it kept (`design_primero_copies`, business id first), so a run can stop
 * and carry on. Only for Primero's own business on RENUABL (its name starts "Primero"): another business's HubSpot ids
 * could be anyone's. The customer's email goes with each ask, and Primero hands over nothing for another contact.
 */
import {
  PRIMERO_BATCH,
  keptName,
  looksLikePdf,
  outcomeOf,
  primeroExport,
  type CopyCounts,
  type CopyOutcome,
} from "@/lib/domain/design/primero-proposals";
import { query, randomToken } from "./db";
import { DEAL_FILE_BYTES, DEAL_FILES_MAX } from "./design-pulse-repo";

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= query(
    `create table if not exists design_primero_copies (
       business_id text not null references businesses(id) on delete cascade,
       ref text not null,
       job_id text,
       outcome text not null,
       file_id text,
       by_email text not null,
       at timestamptz not null default now(),
       primary key (business_id, ref)
     )`,
  ).then(
    () => undefined,
    (e) => {
      ready = null;
      throw e;
    },
  );
  return ready;
}

/** Whether this business is Primero's own. */
export async function isPrimero(businessId: string): Promise<boolean> {
  const rows = await query<{ name: string }>(`select name from businesses where id = $1`, [businessId]);
  return /^primero\b/i.test(rows[0]?.name?.trim() ?? "");
}

export async function copyCounts(businessId: string): Promise<CopyCounts> {
  await ensureTable();
  const rows = await query<{ total: number; kept: number; none: number; mismatch: number; failed: number; full: number }>(
    `select count(*)::int as total,
       count(*) filter (where c.outcome = 'kept')::int as kept,
       count(*) filter (where c.outcome = 'none')::int as none,
       count(*) filter (where c.outcome = 'mismatch')::int as mismatch,
       count(*) filter (where c.outcome = 'failed')::int as failed,
       count(*) filter (where c.outcome = 'full')::int as full
     from design_imports i
     join design_jobs j on j.business_id = i.business_id and j.id = i.job_id
     left join design_primero_copies c on c.business_id = i.business_id and c.ref = i.ref
     where i.business_id = $1 and i.source = 'hubspot'`,
    [businessId],
  );
  const r = rows[0] ?? { total: 0, kept: 0, none: 0, mismatch: 0, failed: 0, full: 0 };
  return { ...r, left: r.total - r.kept - r.none - r.mismatch - r.failed - r.full };
}

/** Lets the deals that couldn't be made be asked again. */
export async function retryFailed(businessId: string): Promise<void> {
  await ensureTable();
  await query(`delete from design_primero_copies where business_id = $1 and outcome = 'failed'`, [businessId]);
}

/** Asks Primero for the next few deals not yet asked, and keeps each PDF on its deal. */
export async function copyNext(
  businessId: string,
  by: string,
): Promise<{ done: { ref: string; outcome: CopyOutcome }[]; counts: CopyCounts }> {
  await ensureTable();
  const ex = primeroExport(process.env);
  if (!ex) throw new Error("not set up");
  const next = await query<{ ref: string; job_id: string; email: string | null }>(
    `select i.ref, i.job_id, nullif(cu.email, '') as email
       from design_imports i
       join design_jobs j on j.business_id = i.business_id and j.id = i.job_id
       join design_customers cu on cu.business_id = j.business_id and cu.id = j.customer_id
       left join design_primero_copies c on c.business_id = i.business_id and c.ref = i.ref
      where i.business_id = $1 and i.source = 'hubspot' and c.ref is null
      order by i.at, i.ref limit $2`,
    [businessId, PRIMERO_BATCH],
  );
  const done = await Promise.all(next.map((d) => copyOne(businessId, d, ex, by)));
  return { done, counts: await copyCounts(businessId) };
}

async function copyOne(
  businessId: string,
  d: { ref: string; job_id: string; email: string | null },
  ex: { url: string; secret: string },
  by: string,
): Promise<{ ref: string; outcome: CopyOutcome }> {
  let outcome: CopyOutcome = "failed";
  let fileId: string | null = null;
  try {
    const url = `${ex.url}?deal=${encodeURIComponent(d.ref)}${d.email ? `&email=${encodeURIComponent(d.email)}` : ""}`;
    const res = await fetch(url, { headers: { authorization: `Bearer ${ex.secret}` }, signal: AbortSignal.timeout(55_000) });
    const bytes = res.status === 200 ? new Uint8Array(await res.arrayBuffer()) : new Uint8Array();
    outcome = outcomeOf(res.status, looksLikePdf(bytes));
    if (outcome === "kept" && bytes.length > DEAL_FILE_BYTES) outcome = "failed";
    if (outcome === "kept") {
      const have = await query<{ n: number }>(`select count(*)::int as n from design_deal_files where business_id = $1 and job_id = $2`, [
        businessId,
        d.job_id,
      ]);
      if ((have[0]?.n ?? 0) >= DEAL_FILES_MAX) outcome = "full";
      else {
        fileId = `df_${randomToken(10)}`;
        await query(
          `insert into design_deal_files (business_id, id, job_id, name, type, size, bytes, by_email) values ($1,$2,$3,$4,'application/pdf',$5,$6,$7)`,
          [
            businessId,
            fileId,
            d.job_id,
            keptName(res.headers.get("content-disposition"), d.ref),
            bytes.length,
            Buffer.from(bytes),
            by.toLowerCase(),
          ],
        );
      }
    }
  } catch (e) {
    console.error("primero proposal not copied", e instanceof Error ? e.message : e);
    outcome = "failed";
  }
  await query(
    `insert into design_primero_copies (business_id, ref, job_id, outcome, file_id, by_email) values ($1,$2,$3,$4,$5,$6)
     on conflict (business_id, ref) do update set outcome = excluded.outcome, file_id = excluded.file_id, at = now()`,
    [businessId, d.ref, d.job_id, outcome, fileId, by.toLowerCase()],
  ).catch((e) => console.error("primero copy not noted", e instanceof Error ? e.message : e));
  return { ref: d.ref, outcome };
}
