import { recordCallMinutes } from "@/lib/server/design-voice-usage";
import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { readVapiEvent, VOICE_SECRET_HEADER } from "@/lib/domain/voice-agent";
import { readLiveEvent } from "@/lib/domain/live-call";
import { answerInbound, handleCallEnded, handleToolCall, keepLive, voiceCallByRef, voiceSettings } from "@/lib/server/voice-calls";
import { isPracticeRef } from "@/lib/domain/design/practice-call";
import { keepPracticeLive, lockInFromTraining, practiceBusiness, writeUpTraining } from "@/lib/server/design-practice-call";
import { TRAINING_TOOL } from "@/lib/domain/design/training-call";
import { isSiteCallRef } from "@/lib/domain/design/site-call";
import { keepSiteLive, siteCallEnded, siteCallTool } from "@/lib/server/site-call";

function sameSecret(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST: Vapi's server messages, checked by the shared secret in the header we gave Vapi (with each call we place, and on
 * the number itself for calls coming in). "assistant-request" (someone rang the number, no ref) answers with the
 * business's assistant (`answerInbound`); with ?ref=<voice call id>, "tool-calls" answers the assistant's tools (book
 * the 15-minute call, don't call again), "status-update" and "transcript" keep the call as it happens for the team's
 * live view (`keepLive`), and "end-of-call-report" keeps the call on the deal's record and tries again or
 * hands over. Always 200 once checked: Vapi ignores other statuses and tells the caller it got no answer.
 */
export async function POST(request: Request) {
  const s = voiceSettings();
  if (!s || !sameSecret(request.headers.get(VOICE_SECRET_HEADER), s.secret)) return new Response("Unauthorized", { status: 401 });
  const ref = new URL(request.url).searchParams.get("ref") ?? "";
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({}, { status: 400 });
  }
  const event = readVapiEvent(body);

  if (event.type === "assistant-request") return Response.json(await answerInbound(event));

  // A call asked for on the business page (site-call.ts): its one tool books a demo; nothing reaches a deal.
  if (isSiteCallRef(ref)) {
    // Where it stands and what is said, for staff's box as it happens.
    const live = readLiveEvent(body);
    if (live) {
      await keepSiteLive(ref, live);
      return Response.json({});
    }
    if (event.type === "tool-calls") {
      const results = [];
      for (const t of event.toolCalls) {
        const result = await siteCallTool(ref, t.name, t.args).catch((e) => {
          console.error("website call tool failed", e instanceof Error ? e.message : e);
          return "That didn't work. Tell them to book a demo on the website.";
        });
        results.push({ toolCallId: t.id, result });
      }
      return Response.json({ results });
    }
    if (event.type === "end-of-call-report") after(() => siteCallEnded(ref, event));
    return Response.json({});
  }

  // A practice call with the member's own assistant: only what is said is kept, and no tool is connected.
  if (isPracticeRef(ref)) {
    const live = readLiveEvent(body);
    if (live) await keepPracticeLive(ref, live);
    // A training call that has ended is read for what the trainer asked for, once its last words are in.
    if (live?.kind === "status" && live.status === "ended")
      after(async () => {
        await new Promise((r) => setTimeout(r, 3_000));
        await writeUpTraining(ref);
      });
    // Test and training calls count towards Calls & Texts' minutes like any other.
    if (event.type === "end-of-call-report" && event.callId) {
      const businessId = await practiceBusiness(ref).catch(() => null);
      if (businessId) await recordCallMinutes(businessId, event.callId, event.durationSeconds);
    }
    if (event.type === "tool-calls") {
      // A training call's one tool locks a rule the trainer confirmed into the script; nothing else is connected.
      const results = [];
      for (const t of event.toolCalls)
        results.push({
          toolCallId: t.id,
          result: t.name === TRAINING_TOOL ? await lockInFromTraining(ref, t.args) : "This is a practice call: nothing is booked or sent.",
        });
      return Response.json({ results });
    }
    return Response.json({});
  }

  const row = await voiceCallByRef(ref).catch(() => null);

  // The call's status and what is said, as it happens, for the team's live view.
  const live = readLiveEvent(body);
  if (live) {
    if (row) await keepLive(row, live);
    return Response.json({});
  }

  if (event.type === "tool-calls") {
    const results = [];
    for (const t of event.toolCalls) {
      if (!row) {
        results.push({ toolCallId: t.id, error: "This call isn't on file." });
        continue;
      }
      try {
        const result = await handleToolCall(row, t.name, t.args, (fn) => after(fn));
        results.push({ toolCallId: t.id, result });
      } catch (e) {
        console.error("voice tool failed", e instanceof Error ? e.message : e);
        results.push({ toolCallId: t.id, error: "That didn't work. Tell them the team will call them back." });
      }
    }
    return Response.json({ results });
  }

  if (event.type === "end-of-call-report" && row) {
    // Every voice-agent call's minutes count towards Calls & Texts (voice-usage.ts), calls in as well as out.
    if (row.business_id) await recordCallMinutes(row.business_id, event.callId ?? `${row.id}_${Date.now()}`, event.durationSeconds);
    after(() => handleCallEnded(row, event).catch((e) => console.error("voice call end not handled", e instanceof Error ? e.message : e)));
  }
  return Response.json({});
}
