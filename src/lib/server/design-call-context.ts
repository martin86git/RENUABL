/**
 * Server only. What a voice agent reads about a deal before it rings (domain/design/call-context.ts): the deal's
 * fields, record, chat with the customer and attachments. Attachments are read by Claude once as the call is lined up
 * (`readDealFiles`) and kept on the call; everything else is read fresh each time the call is placed. Never throws.
 */
import type Anthropic from "@anthropic-ai/sdk";
import {
  callContextLines,
  cleanFileReading,
  CONTEXT_LIMITS,
  FILE_READ_PROMPT,
  FILE_READ_SCHEMA,
  type CallContextInput,
  type ContextFile,
} from "@/lib/domain/design/call-context";
import { resolveDealFields } from "@/lib/domain/design/deal-sections";
import { readWithClaude } from "./claude-reader";
import { query } from "./db";
import { loadPrefs } from "./design-after-sale-repo";
import { chatLines } from "./design-chat-repo";
import { customerDetail, jobById } from "./design-crm-repo";
import { modelFor } from "./sol-credits";

/** The kinds Claude can read, and how much of them goes in one reading. */
const READABLE = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif", "text/plain", "text/csv"]);
const MAX_FILE_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_BYTES = 12 * 1024 * 1024;
/** The call isn't held up for long: past this, the files go in by name only. */
const READ_WAIT_MS = 20_000;

/** The deal's newest attachments, read by Claude for the agent; by name alone when they can't be read. */
export async function readDealFiles(businessId: string, jobId: string): Promise<ContextFile[]> {
  try {
    const rows = await query<{ name: string; type: string; size: number; bytes: Buffer }>(
      `select name, type, size, case when size <= $3 then bytes else null end as bytes from design_deal_files
        where business_id = $1 and job_id = $2 order by at desc limit $4`,
      [businessId, jobId, MAX_FILE_BYTES, CONTEXT_LIMITS.files],
    );
    if (!rows.length) return [];
    const byName = rows.map((r) => ({ name: r.name }));
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) return byName;
    let total = 0;
    const readable = rows.filter((r) => {
      if (!r.bytes || !READABLE.has(r.type) || total + r.size > MAX_TOTAL_BYTES) return false;
      total += r.size;
      return true;
    });
    if (!readable.length) return byName;
    const blocks: Anthropic.Beta.BetaContentBlockParam[] = readable.flatMap((r): Anthropic.Beta.BetaContentBlockParam[] => {
      const label: Anthropic.Beta.BetaContentBlockParam = { type: "text", text: `File: ${r.name}` };
      if (r.type === "application/pdf")
        return [label, { type: "document", source: { type: "base64", media_type: "application/pdf", data: r.bytes.toString("base64") } }];
      if (r.type.startsWith("image/"))
        return [
          label,
          {
            type: "image",
            source: { type: "base64", media_type: r.type as "image/png", data: r.bytes.toString("base64") },
          },
        ];
      return [label, { type: "text", text: r.bytes.toString("utf8").slice(0, 20_000) }];
    });
    const reading = await Promise.race([
      readWithClaude<unknown>(blocks, FILE_READ_SCHEMA, FILE_READ_PROMPT, key, { model: modelFor("quick") }),
      new Promise<null>((done) => setTimeout(() => done(null), READ_WAIT_MS)),
    ]);
    const read = reading
      ? cleanFileReading(
          reading,
          readable.map((r) => r.name),
        )
      : [];
    const says = new Map(read.map((f) => [f.name, f.says]));
    return rows.map((r) => ({ name: r.name, says: says.get(r.name) ?? null }));
  } catch (e) {
    console.error("deal files not read for the call", e instanceof Error ? e.message : e);
    return [];
  }
}

/** The deal as the agent is given it, read now. Null when the deal can't be read. */
export async function dealContextFor(
  businessId: string,
  jobId: string,
  o: { today: string; files: readonly ContextFile[]; indicative?: boolean },
): Promise<string | null> {
  const input = await dealContextInput(businessId, jobId, o);
  return input ? callContextLines(input) : null;
}

/** The deal read as the agent reads it (call-context.ts), for the deal file and for suggesting a call (call-suggest.ts). */
export async function dealContextInput(
  businessId: string,
  jobId: string,
  o: { today: string; files: readonly ContextFile[]; indicative?: boolean },
): Promise<CallContextInput | null> {
  try {
    const found = await jobById(businessId, jobId);
    if (!found) return null;
    const { job, customer } = found;
    const [detail, chat, prefs, out] = await Promise.all([
      customerDetail(businessId, customer.id),
      chatLines(businessId, jobId).catch(() => []),
      loadPrefs(businessId).catch(() => null),
      query<{ n: number }>(
        `select count(*)::int as n from design_proposals where business_id = $1 and job_id = $2 and withdrawn_at is null`,
        [businessId, jobId],
      ).catch(() => []),
    ]);
    const labels: Record<string, string> = {};
    for (const t of resolveDealFields(prefs?.dealFields)) for (const f of t.fields) labels[f.key] = f.label;
    return {
      stage: job.stage,
      title: job.title,
      kw: job.kw,
      installDate: job.installDate,
      details: job.details ?? {},
      labels,
      activity: (detail?.activity ?? []).filter((a) => a.jobId === jobId || a.jobId === null),
      chat: chat.map((l) => ({ from: l.from, text: l.text, at: l.at })),
      files: o.files,
      // A deal at Proposal sent has one out, even where it was sent outside RENUABL (an imported deal).
      proposalOut: Boolean(out[0]?.n) || job.stage === "proposal",
      indicative: o.indicative,
      today: o.today,
    };
  } catch (e) {
    console.error("deal not read for the call", e instanceof Error ? e.message : e);
    return null;
  }
}
