/**
 * Server only. Many deals moved to another stage from Sol's card (domain/design/sol-moves.ts), business id first: the
 * deals are found when he puts the card up and kept with it; they move only on the person's press, each one checked
 * again then (still at the stage it was, still one they may see), and the card can put them back.
 */
import { randomBytes } from "node:crypto";
import { MAX_MOVE, MOVE_SAMPLE, moveMatches, moveRuleWords, type MoveAsk, type MoveView } from "@/lib/domain/design/sol-moves";
import { STAGE_LABELS, stageMoveText, type JobStage } from "@/lib/domain/design/crm";
import type { DealViewer } from "@/lib/domain/design/account";
import { newId, query, transaction } from "./db";
import { listJobs } from "./design-crm-repo";

let ready: Promise<unknown> | null = null;
const table = () =>
  (ready ??= query(`create table if not exists design_sol_moves (
  business_id text not null references businesses(id) on delete cascade,
  id text not null,
  email text not null,
  to_stage text not null,
  rule text not null,
  why text not null default '',
  jobs jsonb not null default '[]',
  names jsonb not null default '[]',
  state text not null default 'asked',
  moved jsonb not null default '[]',
  created_at timestamptz not null default now(),
  primary key (business_id, id)
)`).catch((e) => {
    ready = null;
    throw e;
  }));

interface Row {
  id: string;
  email: string;
  to_stage: JobStage;
  rule: string;
  why: string;
  jobs: string[];
  names: string[];
  state: MoveView["state"];
  moved: { id: string; stage: JobStage; sub: string | null }[];
}

const viewOf = (r: Row): MoveView => ({
  id: r.id,
  to: r.to_stage,
  toLabel: STAGE_LABELS[r.to_stage] ?? r.to_stage,
  rule: r.rule,
  why: r.why,
  count: r.jobs.length,
  names: r.names,
  state: r.state,
  moved: r.moved.length,
  forEmail: r.email,
});

/** Finds the deals the ask moves, as this person sees them. Nothing changes. */
export async function proposeMove(
  who: { businessId: string; email: string },
  viewer: DealViewer | undefined,
  ask: MoveAsk,
  now = new Date(),
): Promise<{ id: string; view: MoveView }> {
  await table();
  const hits = (await listJobs(who.businessId, viewer)).filter((j) => moveMatches(j, ask, now)).slice(0, MAX_MOVE);
  const id = `mv_${randomBytes(8).toString("hex")}`;
  const names = hits.slice(0, MOVE_SAMPLE).map((j) => j.customerName || j.title);
  const rule = moveRuleWords({ ...ask, picked: ask.ids.length > 0 });
  await query(`insert into design_sol_moves (business_id, id, email, to_stage, rule, why, jobs, names) values ($1,$2,$3,$4,$5,$6,$7,$8)`, [
    who.businessId,
    id,
    who.email.toLowerCase(),
    ask.to,
    rule,
    ask.why,
    JSON.stringify(hits.map((j) => j.id)),
    JSON.stringify(names),
  ]);
  const row = await rowOf(who.businessId, id);
  return { id, view: viewOf(row!) };
}

async function rowOf(businessId: string, id: string): Promise<Row | null> {
  await table();
  const rows = await query<Row>(
    `select id, email, to_stage, rule, why, jobs, names, state, moved from design_sol_moves where business_id = $1 and id = $2`,
    [businessId, id],
  );
  return rows[0] ?? null;
}

export async function moveFor(businessId: string, id: string): Promise<MoveView | null> {
  const row = await rowOf(businessId, id);
  return row ? viewOf(row) : null;
}

type Done = { ok: true; view: MoveView } | { ok: false; message: string; status: number };

/**
 * Moves the card's deals, on the person's press: only those still this person may see and not already at the stage;
 * each is written on its deal's record as any move between stages is, by the person who pressed.
 */
export async function applyMove(who: { businessId: string; email: string }, id: string, viewer: DealViewer | undefined): Promise<Done> {
  const row = await rowOf(who.businessId, id);
  if (!row) return { ok: false, message: "That card isn't here.", status: 404 };
  if (row.email !== who.email.toLowerCase()) return { ok: false, message: "Only the person who asked Sol can do this.", status: 403 };
  if (row.state !== "asked") return { ok: true, view: viewOf(row) };
  const seen = new Set((await listJobs(who.businessId, viewer)).map((j) => j.id));
  const ids = row.jobs.filter((j) => seen.has(j));
  const by = who.email.toLowerCase();
  await transaction(async (q) => {
    const moved = ids.length
      ? await q<{ id: string; stage: JobStage; sub: string | null; customer: string }>(
          `with old as (select id, stage, sub_stage from design_jobs where business_id = $1 and id = any($2) and stage <> $3 for update)
           update design_jobs j set stage = $3, sub_stage = null, updated_at = now()
             from old where j.business_id = $1 and j.id = old.id
           returning j.id, old.stage, old.sub_stage as sub, j.customer_id as customer`,
          [who.businessId, ids, row.to_stage],
        )
      : [];
    if (moved.length)
      await q(
        `insert into design_activity (id, business_id, customer_id, job_id, kind, text, by_email, at)
         select a.id, $1, a.customer, a.job, 'stage', $2, $3, now() from unnest($4::text[], $5::text[], $6::text[]) as a(id, customer, job)`,
        [
          who.businessId,
          stageMoveText(row.to_stage),
          by,
          moved.map(() => newId("act")),
          moved.map((m) => m.customer),
          moved.map((m) => m.id),
        ],
      );
    await q(`update design_sol_moves set state = 'moved', moved = $3 where business_id = $1 and id = $2`, [
      who.businessId,
      id,
      JSON.stringify(moved.map((m) => ({ id: m.id, stage: m.stage, sub: m.sub }))),
    ]);
  });
  return { ok: true, view: viewOf((await rowOf(who.businessId, id))!) };
}

/** Puts the card's deals back where they were: only those still at the stage they were moved to. */
export async function undoMove(who: { businessId: string; email: string }, id: string): Promise<Done> {
  const row = await rowOf(who.businessId, id);
  if (!row) return { ok: false, message: "That card isn't here.", status: 404 };
  if (row.email !== who.email.toLowerCase()) return { ok: false, message: "Only the person who asked Sol can do this.", status: 403 };
  if (row.state !== "moved") return { ok: true, view: viewOf(row) };
  const by = who.email.toLowerCase();
  await transaction(async (q) => {
    const back = row.moved.length
      ? await q<{ id: string; stage: JobStage; customer: string }>(
          `update design_jobs j set stage = m.stage, sub_stage = m.sub, updated_at = now()
             from jsonb_to_recordset($2::jsonb) as m(id text, stage text, sub text)
            where j.business_id = $1 and j.id = m.id and j.stage = $3
           returning j.id, j.stage, j.customer_id as customer`,
          [who.businessId, JSON.stringify(row.moved), row.to_stage],
        )
      : [];
    if (back.length)
      await q(
        `insert into design_activity (id, business_id, customer_id, job_id, kind, text, by_email, at)
         select a.id, $1, a.customer, a.job, 'stage', a.text, $2, now()
           from unnest($3::text[], $4::text[], $5::text[], $6::text[]) as a(id, customer, job, text)`,
        [
          who.businessId,
          by,
          back.map(() => newId("act")),
          back.map((b) => b.customer),
          back.map((b) => b.id),
          back.map((b) => stageMoveText(b.stage)),
        ],
      );
    await q(`update design_sol_moves set state = 'undone' where business_id = $1 and id = $2`, [who.businessId, id]);
  });
  return { ok: true, view: viewOf((await rowOf(who.businessId, id))!) };
}

export async function dropMove(who: { businessId: string; email: string }, id: string): Promise<Done> {
  const row = await rowOf(who.businessId, id);
  if (!row) return { ok: false, message: "That card isn't here.", status: 404 };
  if (row.email !== who.email.toLowerCase()) return { ok: false, message: "Only the person who asked Sol can do this.", status: 403 };
  if (row.state === "asked")
    await query(`update design_sol_moves set state = 'dropped' where business_id = $1 and id = $2`, [who.businessId, id]);
  return { ok: true, view: viewOf((await rowOf(who.businessId, id))!) };
}
