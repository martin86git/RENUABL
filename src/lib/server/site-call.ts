/**
 * Server only. A call from RENUABL's own voice agent to a visitor of the business page (domain/design/site-call.ts):
 * placed at Vapi from RENUABL's number, with its own short assistant. Guards against ringing someone over and over or
 * running up calls: Australian mobiles only, Melbourne's daytime only, one call a number a day, a cap a day for the
 * site, and the route's own limit a visitor. The number is kept only while the call is on (as a hash after), or when
 * the visitor books a demo on it, which becomes a "Book a demo" lead for staff.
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
} from "@/lib/domain/design/site-call";
import { fastVoice, HELLO_AFTER_SECONDS, NO_AUDIO, transcriberFor, VOICE_SECRET_HEADER } from "@/lib/domain/voice-agent";
import { modelOfBrain, type CallerBrain } from "@/lib/domain/design/caller";
import { dbConfigured, newId, query } from "./db";
import { callerOf } from "./design-caller-repo";
import { recordLead } from "./design-billing-repo";
import { tellStaff } from "./design-staff-note";
import { renuablCrm } from "./renuabl-crm";
import { voiceSettings } from "./voice-calls";
import { placeVapiCall } from "./vapi-call";

const hashOf = (mobile: string) => createHash("sha256").update(`renuabl-site-call:${mobile}`).digest("hex");

/** The agent's name and voice: RENUABL's own sales agent once named, else Charlie in the site's voice. */
export async function siteAgent(): Promise<{
  name: string;
  voice: { provider: string; voiceId: string } | null;
  brain: CallerBrain | null;
}> {
  const s = voiceSettings();
  const crm = await renuablCrm().catch(() => null);
  const caller = crm ? await callerOf(crm.businessId, "sales").catch(() => null) : null;
  return {
    name: caller?.named ? caller.name : SITE_CALL_AGENT,
    voice: caller?.voice ?? s?.voice ?? null,
    brain: caller?.brain ?? null,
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
  // Numbers are only held while their call is on; anything older than an hour without a booking is let go.
  await query(
    `update site_calls set mobile = null where mobile is not null and booked_at is null and created_at < now() - interval '1 hour'`,
  );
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
      messages: [{ role: "system", content: siteCallPrompt(siteCallFacts(agent.name)) }],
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
    ...(agent.voice ? { voice: fastVoice(agent.voice) } : {}),
    transcriber: transcriberFor([agent.name, "RENUABL", "Sol"]),
    artifactPlan: NO_AUDIO,
    endCallMessage: "Thanks, bye for now.",
    maxDurationSeconds: SITE_CALL_SECONDS,
    serverMessages: ["tool-calls", "end-of-call-report"],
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
 * From the webhook: the call is over, so the number is let go unless a demo was booked on it, and what it came to is
 * kept for RENUABL admin's Test calls (3 Dec 2026, Martin: "test calls from the renuabl.com.au homepage should appear
 * immediately in the admin login").
 */
export async function siteCallEnded(
  ref: string,
  report: { durationSeconds?: number | null; endedReason?: string; summary?: string; transcript?: string } = {},
): Promise<void> {
  await query(
    `update site_calls set mobile = case when booked_at is null then null else mobile end, ended_at = coalesce(ended_at, now()),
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
