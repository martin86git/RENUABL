/**
 * Moving many deals to another stage at Sol's hand (4 Dec 2026, Martin: "i asked Sol to change the deal status to deal
 * lost on deals that were older than 200 days. he needs to be able to complete requests like this"). Sol finds the
 * deals by rule (the stages they are at, how old they are, or by their ids) and puts up a card saying how many and
 * which; nothing moves until the person presses Move on it, and the card can put them back.
 */
import { JOB_STAGES, STAGE_LABELS, type JobStage } from "./crm";

/** What Sol was asked to move, as the tool gives it, cleaned. */
export interface MoveAsk {
  /** The stages the deals are at now; empty is every stage but the one they move to. */
  from: JobStage[];
  to: JobStage;
  /** Only deals older than this many days (null: any age). */
  olderThanDays: number | null;
  /** Older by when the deal came in, or by when anything last happened on it. */
  by: "created" | "activity";
  /** Only these deals (Sol's own pick by id); empty is every deal that matches. */
  ids: string[];
  /** One line saying what was asked ("Leads older than 200 days"), for the card. */
  why: string;
}

/** The most deals one card moves. */
export const MAX_MOVE = 20_000;
/** How many names the card shows before "and N more". */
export const MOVE_SAMPLE = 8;

export const isMoveId = (id: unknown): id is string => typeof id === "string" && /^mv_[a-f0-9]{8,40}$/.test(id);

const stageOf = (v: unknown): JobStage | null => {
  if (typeof v !== "string") return null;
  const t = v.trim().toLowerCase();
  const hit = JOB_STAGES.find((s) => s === t || STAGE_LABELS[s].toLowerCase() === t);
  return hit ?? null;
};

/** The tool's input made safe, or why it can't be. */
export function cleanMoveAsk(input: Record<string, unknown>): { ok: true; value: MoveAsk } | { ok: false; message: string } {
  const to = stageOf(input.to_stage);
  if (!to) return { ok: false, message: `Say which stage to move them to: one of ${JOB_STAGES.join(", ")}.` };
  const from = [
    ...new Set((Array.isArray(input.from_stages) ? input.from_stages : []).map(stageOf).filter((s): s is JobStage => s !== null)),
  ].filter((s) => s !== to);
  const days = Number(input.older_than_days);
  const olderThanDays = Number.isFinite(days) && days > 0 ? Math.min(Math.round(days), 36_500) : null;
  const ids = [
    ...new Set(
      (Array.isArray(input.deal_ids) ? input.deal_ids : []).filter(
        (x): x is string => typeof x === "string" && /^job_[a-z0-9]{4,64}$/.test(x),
      ),
    ),
  ].slice(0, MAX_MOVE);
  if (!from.length && olderThanDays === null && !ids.length)
    return { ok: false, message: "Say which deals: the stages they're at, how old, or their ids. Every deal at once isn't moved." };
  const why = typeof input.why === "string" ? input.why.replace(/\s+/g, " ").trim().slice(0, 160) : "";
  return { ok: true, value: { from, to, olderThanDays, by: input.by === "activity" ? "activity" : "created", ids, why } };
}

/** A deal as the rule reads it. */
export interface MoveCandidate {
  id: string;
  stage: JobStage;
  createdAt: string;
  updatedAt: string;
}

/** Whether a deal is one the ask moves, at `now`. */
export function moveMatches(job: MoveCandidate, ask: MoveAsk, now: Date): boolean {
  if (job.stage === ask.to) return false;
  if (ask.ids.length && !ask.ids.includes(job.id)) return false;
  if (ask.from.length && !ask.from.includes(job.stage)) return false;
  if (ask.olderThanDays !== null) {
    const at = new Date(ask.by === "activity" ? job.updatedAt : job.createdAt).getTime();
    if (!Number.isFinite(at) || now.getTime() - at < ask.olderThanDays * 86_400_000) return false;
  }
  return true;
}

/** The rule in words, for the card ("At Lead, in over 200 days ago"). */
export function moveRuleWords(ask: Omit<MoveAsk, "ids" | "why"> & { picked?: boolean }): string {
  const parts: string[] = [];
  if (ask.picked) parts.push("The deals Sol picked");
  if (ask.from.length) parts.push(`At ${ask.from.map((s) => STAGE_LABELS[s]).join(", ")}`);
  if (ask.olderThanDays !== null)
    parts.push(ask.by === "activity" ? `nothing on them for over ${ask.olderThanDays} days` : `came in over ${ask.olderThanDays} days ago`);
  return parts.join(", ") || "Every deal";
}

/** The card, as the browser is sent it. */
export interface MoveView {
  id: string;
  to: JobStage;
  toLabel: string;
  rule: string;
  why: string;
  count: number;
  /** A few of the deals by customer, newest first. */
  names: string[];
  state: "asked" | "moved" | "undone" | "dropped";
  /** How many actually moved, once moved. */
  moved: number;
  forEmail: string;
}

/**
 * Whether the person's own words ask for deals to be moved or marked (so nothing a customer wrote, and nothing Sol
 * thought of himself, puts a card up).
 */
export function asksToMove(asked: string): boolean {
  const t = asked.toLowerCase();
  const verb = /\b(move|moved|moving|mark|marked|change|changed|set|put|shift|update|close|archive|bulk)\b/.test(t);
  const what =
    /\b(stage|status|lost|won|lead|leads|deals?|pipeline|designed|proposal|installed|scheduled|ordered|claimed|grid|inspection)\b/.test(t);
  return verb && what;
}
