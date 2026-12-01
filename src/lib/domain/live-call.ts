/**
 * Watching the phone assistant's call as it happens (12 Nov 2026, Martin: pressing Call should feel like handing the
 * call to Charlie, his picture and all, and while he rings a window shows how long the call has run and what is being
 * said). Vapi tells our webhook the call's status ("status-update") and each thing said ("transcript", partial while
 * it is being said, final once said); `server/voice-calls.ts` keeps them on the call, and the browser asks for them
 * every moment or two (`/api/design/jobs/[id]/call/live`). Pure: no I/O.
 */
import { isRealName } from "./real-name";
import type { CallOutcome } from "./voice-agent";

/**
 * Who a line is from: the business's assistant, the customer, or the team typing to the assistant while the call is on
 * ("team": told it something to work in; "team-say": had it say these words).
 */
export type LiveRole = "assistant" | "customer" | "team" | "team-say" | "team-end";

export interface LiveLine {
  role: LiveRole;
  text: string;
}

/** What a Vapi server message means for the live view, if anything. */
export type LiveEvent =
  | { kind: "status"; callId: string | null; status: VapiStatus; controlUrl: string | null }
  | { kind: "line"; callId: string | null; role: LiveRole; text: string; final: boolean };

export type VapiStatus = "scheduled" | "queued" | "ringing" | "in-progress" | "forwarding" | "ended";
const STATUSES: readonly VapiStatus[] = ["scheduled", "queued", "ringing", "in-progress", "forwarding", "ended"];

/** The longest line kept, and how many lines a call keeps. */
export const MAX_LINE_CHARS = 1_000;
export const MAX_LINES = 400;

const tidy = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, MAX_LINE_CHARS);

/** Reads a Vapi server message for the live view: its status, or a line said. Null for anything else. */
export function readLiveEvent(body: unknown): LiveEvent | null {
  const m = ((body as { message?: unknown })?.message ?? {}) as Record<string, unknown>;
  const call = (m.call ?? {}) as Record<string, unknown>;
  const callId = typeof call.id === "string" ? call.id : null;
  if (m.type === "status-update") {
    const status = STATUSES.find((s) => s === m.status);
    const monitor = (call.monitor ?? {}) as Record<string, unknown>;
    const controlUrl = typeof monitor.controlUrl === "string" && isControlUrl(monitor.controlUrl) ? monitor.controlUrl : null;
    return status ? { kind: "status", callId, status, controlUrl } : null;
  }
  if (typeof m.type === "string" && m.type.startsWith("transcript")) {
    const text = typeof m.transcript === "string" ? tidy(m.transcript) : "";
    const role: LiveRole | null = m.role === "assistant" ? "assistant" : m.role === "user" ? "customer" : null;
    if (!text || !role) return null;
    return { kind: "line", callId, role, text, final: m.transcriptType === "final" };
  }
  return null;
}

/** Vapi's control address for a call: only https on Vapi's own hosts, so a message can't send us anywhere else. */
export function isControlUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && (u.hostname === "vapi.ai" || u.hostname.endsWith(".vapi.ai")) && !u.username && !u.password;
  } catch {
    return false;
  }
}

// --- The team typing to the assistant while it's on the call (12 Nov 2026, Martin: to give it an answer, or have it
// mention something). Sent to the call's control address (Vapi's live call control, docs.vapi.ai/calls/call-features).

/** The longest note the team can send at once. */
export const TEAM_NOTE_MAX = 500;

/** The team's note, one line, cut to length; empty when there's nothing to send. */
export const cleanTeamNote = (raw: unknown): string =>
  typeof raw === "string" ? raw.replace(/\s+/g, " ").trim().slice(0, TEAM_NOTE_MAX) : "";

/**
 * What Vapi is sent. Told something, the assistant takes it as a note from the team the customer can't hear, worked
 * into its next words in its own way and under every rule it was given; had it say something, it says the words as typed.
 */
export function teamCommand(o: { text: string; say: boolean; business: string }) {
  if (o.say) return { type: "say", content: o.text, endCallAfterSpoken: false };
  const team = o.business ? `the ${o.business} team` : "the team";
  return {
    type: "add-message",
    message: {
      role: "system",
      content:
        `A note from ${team}, typed to you during this call. The customer can't see or hear it. ` +
        "If it answers something they asked, give them the answer now; if it asks you to mention something, bring it up naturally. " +
        "Say it in your own words, and keep every rule you were given: no price, discount, date, rebate or promise that isn't in your facts or this note. " +
        "Never say you were sent a note. The note: " +
        JSON.stringify(o.text),
    },
    triggerResponseEnabled: true,
  };
}

/** How the window labels the team's own lines. */
export const teamLineWords = (role: LiveRole, assistant: string) =>
  role === "team-say" ? `You had ${assistant} say` : role === "team-end" ? "You ended the call" : `You told ${assistant}`;

/**
 * Hanging up on the assistant's call (13 Nov 2026, Martin: in case it says something I don't agree with). Sent to the
 * same control address; the call is then closed on our side so it isn't tried again.
 */
export const END_CALL_COMMAND = { type: "end-call" } as const;

/** Whether the team can hang up now: the call is ringing or on, and Vapi gave a control address. */
export const mayEndCall = (o: { controlUrl: string | null; liveStatus: string | null }): boolean =>
  Boolean(o.controlUrl) && (o.liveStatus === "ringing" || o.liveStatus === "in-progress" || o.liveStatus === "forwarding");

/**
 * Whether a call still waiting can be rung now (14 Nov 2026, Martin: "I need to be able to force the call"): one lined
 * up for later, or waiting to try again. Never one ringing or on, and never one that is over.
 */
export const mayCallNow = (o: { status: string; liveStatus: string | null }): boolean => {
  const phase = livePhase(o);
  return phase === "lined-up" || phase === "trying-again";
};

/** What the second press says before a waiting call is rung now: plainer when it is outside calling hours. */
export function callNowWords(o: { customer: string; outOfHours: boolean; timeNow: string }): string {
  const who = o.customer || "them";
  return o.outOfHours ? `It's ${o.timeNow}, outside calling hours. Yes, ring ${who} now` : `Yes, ring ${who} now`;
}

/**
 * Whether Vapi's own word on a call (its `status` from GET /call/<id>) says it is over, so a call we still hold open
 * can be closed (13 Nov 2026, Martin: "why isn't he calling": a call whose end never reached our webhook kept the deal
 * "lined up" and turned every new Call away). Only "ended" is over; anything unknown is left alone.
 */
export const vapiCallOver = (status: unknown): boolean => status === "ended";

/** How long a call held open with no Vapi call behind it is given before it is closed (it was never placed). */
export const NEVER_PLACED_MS = 10 * 60_000;

/** Where a call stands, for the window. */
export type LivePhase = "lined-up" | "ringing" | "on-call" | "trying-again" | "ended";

export function livePhase(o: { status: string; liveStatus: string | null }): LivePhase {
  const done = o.status !== "waiting" && o.status !== "calling";
  if (o.liveStatus === "in-progress" || o.liveStatus === "forwarding") return "on-call";
  if (o.liveStatus === "ringing") return "ringing";
  if (o.liveStatus === "ended") return done ? "ended" : "trying-again";
  return done ? "ended" : "lined-up";
}

/** The window's line under the assistant's name: "calling Jo", "on the call with Jo"… */
export function phaseWords(phase: LivePhase, customer: string, inbound = false): string {
  const who = customer || "the customer";
  // A call that came in (26 Nov 2026, Martin: "when the voice ai is receiving a call… it indicates on the page").
  if (inbound) {
    if (phase === "on-call") return `is taking a call from ${who}`;
    if (phase === "lined-up" || phase === "ringing") return `is picking up a call from ${who}…`;
    return `took a call from ${who}`;
  }
  if (phase === "lined-up") return `will call ${who}`;
  if (phase === "ringing") return `is ringing ${who}…`;
  if (phase === "on-call") return `is on the call with ${who}`;
  if (phase === "trying-again") return `couldn't reach ${who} and will try again`;
  return `called ${who}`;
}

/** "1:05", "12:40". */
export function clockWords(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Joins a run of lines by the same side said one after another, as the window shows them. */
export function joinRuns(lines: readonly LiveLine[]): LiveLine[] {
  const out: LiveLine[] = [];
  for (const l of lines) {
    const last = out[out.length - 1];
    if (last && last.role === l.role) last.text = `${last.text} ${l.text}`;
    else out.push({ ...l });
  }
  return out;
}

// --- Every call under way, at a glance (13 Nov 2026, Martin: if it is calling several customers at once, I want to know
// about them, and to open one, or all of them, and see the calls live).

/** One call that is ringing or on right now, as the tray lists it. */
export interface LiveCallNow {
  jobId: string;
  customer: string;
  deal: string;
  phase: "ringing" | "on-call";
  /** How long ago it was answered, on the server's clock (ms); null while ringing. */
  startedAgo: number | null;
  /** The assistant's name on that call. */
  by: string;
  /** The last thing said in full, when anything has been. */
  last: LiveLine | null;
  /** They rang the business's number: the assistant is answering, not calling out. */
  inbound?: boolean;
}

/** How many calls the tray lists, and how many the wall shows side by side (each asks the server every moment or two). */
export const LIVE_NOW_MAX = 12;
export const WALL_MAX = 6;

/** Whether a call counts as under way: ringing, or answered. */
export const underWay = (phase: LivePhase): phase is "ringing" | "on-call" => phase === "ringing" || phase === "on-call";

/** Calls on first, the longest running at the top, then those still ringing. */
export function liveNowOrder<T extends Pick<LiveCallNow, "phase" | "startedAgo">>(calls: readonly T[]): T[] {
  return [...calls].sort((a, b) => {
    if (a.phase !== b.phase) return a.phase === "on-call" ? -1 : 1;
    return (b.startedAgo ?? 0) - (a.startedAgo ?? 0);
  });
}

/** The tray's words: "Charlie is on a call with Jo", "Charlie is ringing Jo", "3 calls live". */
export function liveNowWords(calls: readonly Pick<LiveCallNow, "phase" | "customer" | "by" | "inbound">[]): string {
  if (calls.length === 0) return "No calls right now";
  if (calls.length > 1) {
    const incoming = calls.filter((c) => c.inbound).length;
    return `${calls.length} calls live${incoming ? ` · ${incoming} incoming` : ""}`;
  }
  const c = calls[0];
  // A number standing in for a name (someone not in the contacts) is said whole, not cut at its first space.
  const name = c.customer.trim();
  const who = (/^[+\d]/.test(name) ? name : name.split(/\s+/)[0]) || "a customer";
  if (c.inbound)
    return c.phase === "on-call" ? `Incoming call · ${c.by} is talking to ${who}` : `Incoming call · ${who} is ringing ${c.by}`;
  return c.phase === "on-call" ? `${c.by} is on a call with ${who}` : `${c.by} is ringing ${who}`;
}

/**
 * Who the assistant is talking to (1 Dec 2026, Martin: "when Ai agent is on a call, show who the caller is, so i can
 * see who its talking to"): the person's whole name, the number the call is on, their deal and suburb, and whether
 * they rang in. Only ever given to a member who may see the deal.
 */
export interface LiveCaller {
  name: string;
  /** The number as people write it (0412 345 678); empty when there is none. */
  number: string;
  deal: string;
  suburb: string;
  /** They rang the business, not the other way round. */
  inbound: boolean;
  /** False for someone not in the business's contacts: no name on file, so their number stands in for it. */
  known: boolean;
}

/**
 * Whether a customer's name is a real one (1 Dec 2026, Martin: "when the call is from an unknown contact, the phone
 * number should show"). Someone who rang in from a number on nobody's record is kept as "New lead (<number>)" until a
 * person names them: that, and no name at all, is not a name. The rule itself is real-name.ts's, the one every
 * greeting asks.
 */
export { isRealName };

/** What to call the person on a call: their name, else the number they are on, else nothing. */
export const callerName = (name: string | null | undefined, number: string | null | undefined): string =>
  isRealName(name) ? (name ?? "").replace(/\s+/g, " ").trim() : (number ?? "").trim();

export function liveCaller(o: {
  name?: string | null;
  firstName?: string | null;
  number?: string | null;
  deal?: string | null;
  suburb?: string | null;
  inbound?: boolean;
}): LiveCaller {
  const line = (s: string | null | undefined, max: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const known = isRealName(o.name) || isRealName(o.firstName);
  return {
    name: known ? (isRealName(o.name) ? line(o.name, 80) : line(o.firstName, 80)) : "",
    number: line(o.number, 30),
    deal: line(o.deal, 80),
    suburb: line(o.suburb, 60),
    inbound: Boolean(o.inbound),
    known,
  };
}

/** The small label over the person's name: what the call is doing with them now. */
export function callerLabel(phase: LivePhase, inbound: boolean, known = true): string {
  const base =
    phase === "on-call"
      ? inbound
        ? "Talking to · they rang in"
        : "Talking to"
      : phase === "ringing"
        ? "Ringing"
        : phase === "ended"
          ? inbound
            ? "They rang in"
            : "Called"
          : phase === "trying-again"
            ? "Trying again"
            : "Will call";
  return known ? base : `${base} · not in your contacts`;
}

/** The line under the name: the number, the deal and the suburb, whichever are known. */
export const callerDetail = (who: Pick<LiveCaller, "deal" | "suburb">): string => [who.deal, who.suburb].filter(Boolean).join(" · ");

/** The call as the window gets it from the server. */
export interface LiveCallView {
  phase: LivePhase;
  customer: string;
  /** Who is on the other end, in full. */
  who?: LiveCaller;
  outcome: CallOutcome | null;
  /** The time booked on the call, when one was. */
  booked: string | null;
  attempts: number;
  /** How long ago the call was answered, and how long it ran, on the server's clock (ms). */
  startedAgo: number | null;
  ranFor: number | null;
  lines: LiveLine[];
  partial: LiveLine | null;
  /** Which of the business's assistants is on the call (install-call.ts): admin for a booking call. */
  role?: import("./install-call").CallerKey;
  /** The team can type to the assistant now (it is on the call and Vapi gave a control address). */
  canSteer: boolean;
  /** The team can hang up now (ringing or on the call, with a control address). */
  canEnd: boolean;
  /** The call is waiting (lined up, or to be tried again) and can be rung now instead. */
  canCallNow?: boolean;
  /** Now is outside the hours calls start in, so ringing now is the team's own decision. */
  outOfHours?: boolean;
  /** Once the call is over and written up: its transcript's id on the deal, to ask the assistant about this call. */
  transcriptId?: string | null;
  /** They rang the business's number and the assistant answered. */
  inbound?: boolean;
}

/** The screen width from which a call sits joined to its agent's chat (the chat window's own rule). */
export const CHAT_BESIDE_FROM = 1024;

/**
 * Whether the agent's chat opens beside a call as it starts being watched (1 Dec 2026, Martin: "when a live call
 * occurs i would prefer that there were a chat box to its left by default"): once for each call watched, on a screen
 * wide enough for the two side by side, never for a practice call (it has its own window), and not for a call that
 * was already over when it was opened (looking back at an old call shouldn't throw a chat up).
 */
export function chatOpensBeside(o: { practice: boolean; width: number; done: boolean; phase: LivePhase | null }): boolean {
  if (o.practice || o.done || o.width < CHAT_BESIDE_FROM) return false;
  return o.phase !== "ended";
}

/**
 * Whether the chat beside a call turns to that call once it ends, so what is typed next is about it (the same as
 * pressing Talk it over): only while the chat is open on that agent and isn't already about a call, once a call.
 */
export function chatTurnsToCall(o: {
  ended: boolean;
  transcriptId: string | null;
  done: boolean;
  chat: { role: string; aboutCall: boolean } | null;
  role: string;
}): boolean {
  return o.ended && Boolean(o.transcriptId) && !o.done && o.chat !== null && o.chat.role === o.role && !o.chat.aboutCall;
}
