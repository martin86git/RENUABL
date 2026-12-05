/**
 * Server only. A call from RENUABL's own voice agent to a visitor of the business page (domain/design/site-call.ts):
 * placed at Vapi from RENUABL's number, with its own short assistant. Guards against ringing someone over and over or
 * running up calls: Australian mobiles only, Melbourne's daytime only, one call a number a day, a cap a day for the
 * site, and the route's own limit a visitor. The number is kept with the call for RENUABL admin's Test calls (3 Dec 2026,
 * Martin: "Keep whole number"); a demo booked on it also becomes a "Book a demo" lead for staff.
 */
import { createHash } from "node:crypto";
import {
  SITE_CALL_AGENT,
  SITE_CALL_GAP_HOURS,
  SITE_CALL_SECONDS,
  SITE_CALL_TOOL,
  SITE_CALLS_A_DAY,
  uncappedMobile,
  SITE_CALLS_PER_NUMBER,
  cleanSiteBooking,
  siteBookingEmail,
  siteBookingNote,
  siteCallFacts,
  siteCallPrompt,
  type SiteCallRefusal,
  type SiteCallScript,
} from "@/lib/domain/design/site-call";
import { withPronunciations, type Pronunciation } from "@/lib/domain/design/pronounce";
import { cleanTeamNote, teamCommand, type LiveEvent } from "@/lib/domain/live-call";
import { fastVoice, HELLO_AFTER_SECONDS, NO_AUDIO, transcriberFor, VOICE_SECRET_HEADER } from "@/lib/domain/voice-agent";
import { modelOfBrain, type CallerBrain } from "@/lib/domain/design/caller";
import { dbConfigured, newId, query } from "./db";
import { callerOf, scriptFor } from "./design-caller-repo";
import { recordLead } from "./design-billing-repo";
import { tellStaff } from "./design-staff-note";
import { renuablCrm } from "./renuabl-crm";
import { voiceSettings } from "./voice-calls";
import { placeVapiCall } from "./vapi-call";

const hashOf = (mobile: string) => createHash("sha256").update(`renuabl-site-call:${mobile}`).digest("hex");

/**
 * The agent's name and voice: RENUABL's own sales agent once named, else Charlie in the site's voice. With it, the
 * agent's own script for new leads (its intro, do, don't, close and locked rules) and how it says words, so a website
 * call follows the script as a deal's call does (5 Dec 2026, Martin: it asked "How can I help you today?" anyway).
 */
export async function siteAgent(): Promise<{
  name: string;
  voice: { provider: string; voiceId: string } | null;
  brain: CallerBrain | null;
  script: SiteCallScript | null;
  pronounce: Pronunciation[];
}> {
  const s = voiceSettings();
  const crm = await renuablCrm().catch(() => null);
  const [caller, script] = crm
    ? await Promise.all([
        callerOf(crm.businessId, "sales").catch(() => null),
        scriptFor(crm.businessId, "sales", { kind: "lead" }).catch(() => null),
      ])
    : [null, null];
  return {
    name: caller?.named ? caller.name : SITE_CALL_AGENT,
    voice: caller?.voice ?? s?.voice ?? null,
    brain: caller?.brain ?? null,
    script: script ? { brief: script.brief, locked: script.locked, coaching: script.coaching } : null,
    pronounce: script?.pronounce ?? [],
  };
}

/** Whether the page should offer the call at all. */
export function siteCallsOn(): boolean {
  return Boolean(voiceSettings()) && dbConfigured();
}

export async function startSiteCall(mobile: string): Promise<{ ok: true; agent: string } | { ok: false; why: SiteCallRefusal }> {
  const s = voiceSettings();
  if (!s || !dbConfigured()) return { ok: false, why: "off" };
  const hash = hashOf(mobile);
  const [again, ever, today] = await Promise.all([
    query<{ n: number }>(
      `select count(*)::int as n from site_calls where mobile_hash = $1 and created_at > now() - make_interval(hours => $2)`,
      [hash, SITE_CALL_GAP_HOURS],
    ),
    query<{ n: number }>(`select count(*)::int as n from site_calls where mobile_hash = $1`, [hash]),
    query<{ n: number }>(`select count(*)::int as n from site_calls where created_at > now() - interval '24 hours'`),
  ]);
  if (!uncappedMobile(mobile, process.env.SITE_CALL_UNCAPPED ?? "")) {
    if ((ever[0]?.n ?? 0) >= SITE_CALLS_PER_NUMBER) return { ok: false, why: "used" };
    if ((again[0]?.n ?? 0) > 0) return { ok: false, why: "again" };
    if ((today[0]?.n ?? 0) >= SITE_CALLS_A_DAY) return { ok: false, why: "busy" };
  }

  const agent = await siteAgent();
  const id = newId("sc");
  // The last three digits are kept for RENUABL admin's list (3 Dec 2026): enough to tell calls apart, never the number.
  await query(`insert into site_calls (id, mobile_hash, mobile, mobile_tail, agent) values ($1, $2, $3, $4, $5)`, [
    id,
    hash,
    mobile,
    mobile.replace(/\D/g, "").slice(-3),
    agent.name,
  ]);
  const assistant = {
    name: agent.name,
    // The other end speaks first, so a phone's call screening is answered for what it is (as every call we place).
    firstMessageMode: "assistant-waits-for-user",
    hooks: [
      {
        on: "customer.speech.timeout",
        name: "hello_when_quiet",
        options: { timeoutSeconds: HELLO_AFTER_SECONDS, triggerMaxCount: 2, triggerResetMode: "never" },
        do: [{ type: "say", exact: "Hello?" }],
      },
    ],
    model: {
      provider: "anthropic",
      model: modelOfBrain(agent.brain, s.model),
      messages: [{ role: "system", content: siteCallPrompt(siteCallFacts(agent.name), agent.script) }],
      tools: [
        {
          type: "function",
          function: {
            name: SITE_CALL_TOOL,
            description: "Asks the RENUABL team to book a demo with this person. The team confirms the time afterwards.",
            parameters: {
              type: "object",
              properties: {
                name: { type: "string", description: "Their first name, as they said it." },
                business: { type: "string", description: "Their business's name, if they gave it." },
                when: { type: "string", description: "A day or time that suits them, in their words." },
              },
              required: ["name"],
            },
          },
        },
        { type: "endCall" },
      ],
    },
    ...(agent.voice ? { voice: withPronunciations(fastVoice(agent.voice), agent.pronounce) } : {}),
    transcriber: transcriberFor([agent.name, "RENUABL", "Sol"]),
    artifactPlan: NO_AUDIO,
    endCallMessage: "Thanks, bye for now.",
    maxDurationSeconds: SITE_CALL_SECONDS,
    // Its status and words too, for staff's box as the call happens (3 Dec 2026, Martin).
    serverMessages: ["tool-calls", "end-of-call-report", "status-update", "transcript"],
    // Staff can tell the agent something mid-call (3 Dec 2026, Martin): Vapi gives a control address on status updates.
    monitorPlan: { controlEnabled: true },
    server: { url: `${s.site}/api/voice/vapi?ref=${encodeURIComponent(id)}`, headers: { [VOICE_SECRET_HEADER]: s.secret } },
  };
  try {
    const { ok, status, json } = await placeVapiCall(s.key, {
      phoneNumberId: s.phoneNumberId,
      customer: { number: mobile },
      name: "Website call",
      assistant,
    });
    if (!ok || typeof json.id !== "string") {
      console.error("website call not placed", `Vapi ${status}: ${String(json.message ?? "").slice(0, 200)}`);
      // A call that never went doesn't count against the number.
      await query(`delete from site_calls where id = $1`, [id]);
      return { ok: false, why: "failed" };
    }
    await query(`update site_calls set vapi_call_id = $2 where id = $1`, [id, json.id]);
    return { ok: true, agent: agent.name };
  } catch (e) {
    console.error("website call not placed", e instanceof Error ? e.message : e);
    await query(`delete from site_calls where id = $1`, [id]).catch(() => {});
    return { ok: false, why: "failed" };
  }
}

/** From the webhook: the booking tool on a website call. Answers in words the agent says back. */
export async function siteCallTool(ref: string, name: string, args: unknown): Promise<string> {
  if (name !== SITE_CALL_TOOL) return "That isn't something you can do on this call.";
  const booking = cleanSiteBooking(args);
  if (!booking) return "Ask for their first name first, then try again.";
  const rows = await query<{ mobile: string | null; booked_at: Date | null }>(`select mobile, booked_at from site_calls where id = $1`, [
    ref,
  ]);
  const row = rows[0];
  if (!row?.mobile) return "Tell them the team will be in touch, and suggest they book on the website too.";
  if (row.booked_at) return "It's already booked. The team will be in touch within a business day.";
  await query(`update site_calls set booked_at = now() where id = $1`, [ref]);
  let kept = false;
  try {
    await recordLead("demo-request", {
      email: "",
      name: booking.name,
      business: booking.business,
      mobile: row.mobile,
      note: siteBookingNote(booking),
    });
    kept = true;
  } catch (e) {
    console.error("website call booking not kept", e instanceof Error ? e.message : e);
  }
  const told = await tellStaff(siteBookingEmail(booking, row.mobile)).catch(() => false);
  return kept || told
    ? "Done. The RENUABL team will be in touch within a business day to confirm a time."
    : "It didn't go through. Tell them sorry, and to book on the website instead.";
}

/**
 * From the webhook: the call is over, and what it came to is kept with it (the number too, since 3 Dec 2026) for
 * RENUABL admin's Test calls (3 Dec 2026, Martin: "test calls from the renuabl.com.au homepage should appear
 * immediately in the admin login").
 */
export async function siteCallEnded(
  ref: string,
  report: { durationSeconds?: number | null; endedReason?: string; summary?: string; transcript?: string } = {},
): Promise<void> {
  await query(
    `update site_calls set ended_at = coalesce(ended_at, now()),
       seconds = $2, ended_reason = nullif($3, ''), summary = nullif($4, ''), transcript = nullif($5, '') where id = $1`,
    [
      ref,
      typeof report.durationSeconds === "number" ? Math.round(report.durationSeconds) : null,
      (report.endedReason ?? "").slice(0, 120),
      (report.summary ?? "").slice(0, 1000),
      (report.transcript ?? "").slice(0, 12000),
    ],
  ).catch(() => {});
}

/** Lines a test call keeps of what was said, as the practice call does. */
const MAX_SITE_LINES = 120;

/**
 * From the webhook: where a test call stands and what is said, as it happens, for the box staff see in the bottom right
 * (3 Dec 2026, Martin: "i also should see the call notification come in, in its own box in the bottom right").
 */
export async function keepSiteLive(ref: string, e: LiveEvent): Promise<void> {
  try {
    if (e.kind === "status") {
      await query(
        `update site_calls set live_status = $2, control_url = coalesce($3, control_url),
           started_at = case when $2 = 'in-progress' then coalesce(started_at, now()) else started_at end,
           ended_at = case when $2 = 'ended' then coalesce(ended_at, now()) else ended_at end,
           partial = case when $2 = 'ended' then null else partial end
         where id = $1`,
        [ref, e.status, e.controlUrl],
      );
      return;
    }
    const line = JSON.stringify({ role: e.role, text: e.text });
    if (!e.final) {
      await query(`update site_calls set partial = $2 where id = $1`, [ref, line]);
      return;
    }
    await query(
      `update site_calls set lines = lines || jsonb_build_array($2::jsonb),
         partial = case when partial->>'role' = $3 then null else partial end
       where id = $1 and jsonb_array_length(lines) < $4`,
      [ref, line, e.role, MAX_SITE_LINES],
    );
  } catch (err) {
    console.error("website call not kept live", err instanceof Error ? err.message : err);
  }
}

/**
 * RENUABL's staff tell the agent something on a test call while it's on (3 Dec 2026, Martin: "a chat box to the left
 * hand side, so that i can provide instructions to the voice ai to mention on the call"): by default a note it works in
 * in its own words under every rule it was given, or with `say`, words it says as written. Kept on the call as the
 * team's line. Only through the control address Vapi gave for that call, never one from a browser.
 */
export async function steerSiteCall(id: string, o: { text: unknown; say: boolean }): Promise<"sent" | "not-on" | "failed" | "empty"> {
  const text = cleanTeamNote(o.text);
  if (!text) return "empty";
  const rows = await query<{ control_url: string | null; live_status: string | null; ended_at: Date | null }>(
    `select control_url, live_status, ended_at from site_calls where id = $1`,
    [id],
  );
  const r = rows[0];
  if (!r?.control_url || r.live_status !== "in-progress" || r.ended_at) return "not-on";
  try {
    const res = await fetch(r.control_url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(teamCommand({ text, say: o.say, business: "RENUABL" })),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return res.status === 400 ? "not-on" : "failed";
    await query(`update site_calls set lines = lines || jsonb_build_array($2::jsonb) where id = $1 and jsonb_array_length(lines) < $3`, [
      id,
      JSON.stringify({ role: o.say ? "team-say" : "team", text }),
      MAX_SITE_LINES + 20,
    ]);
    return "sent";
  } catch (e) {
    console.error("website call note not sent", e instanceof Error ? e.message : e);
    return "failed";
  }
}
