/**
 * Hear a voice agent from the business page (30 Nov 2026, Martin: "a test call. User inputs their phone number, gets a
 * call from voice agent Charlie with a greeting, and asks how he can help. Perhaps asks for their name and ask if he can
 * schedule a demo"). A visitor types their own mobile on the Voice AI slide; RENUABL's own sales agent rings it once,
 * says it is an AI, answers questions about RENUABL from the facts below only, and offers to book a demo. A demo asked
 * for on the call is kept as a "Book a demo" lead for staff, as the form keeps one. Pure rules, tested.
 */
import { normaliseMobile } from "@/lib/domain/contact";
import { saidAs, saidAsNote } from "@/lib/domain/said-as";
import { briefBlock, briefEmpty, type ScriptBrief } from "./call-setup";
import { coachingBlock } from "./coaching";
import { ADD_ON_MONTHLY_CENTS } from "./add-ons";
import { COMMIT_SEAT_CENTS, SEAT_MONTHLY_CENTS, dollars, firstMonthWords } from "./plans";
import { AI_TEAM, DESIGNER, KNOWLEDGE, MARKETPLACE, PRICING, SALES_HERO, SOL, VOICE_INTRO } from "./sales-page";

/** Every website call's reference starts so, so the webhook knows it from a deal's call or a practice call. */
export const SITE_CALL_PREFIX = "sc_";
export const isSiteCallRef = (ref: string) => ref.startsWith(SITE_CALL_PREFIX) && /^sc_[a-z0-9_]{6,40}$/i.test(ref);

/** The agent's name when RENUABL's own sales agent isn't named yet. */
export const SITE_CALL_AGENT = "Charlie";
/** The longest a website call may run. */
export const SITE_CALL_SECONDS = 120;
/** One call a number in this many hours, so nobody can ring someone else over and over. */
export const SITE_CALL_GAP_HOURS = 24;
/** The most website calls one number ever gets (30 Nov 2026, Martin: "up to a total of 2 calls"). */
export const SITE_CALLS_PER_NUMBER = 2;
/** The most website calls a day across the whole site (RENUABL pays for each). */
export const SITE_CALLS_A_DAY = 60;
/** No calling hours: a website call rings at any hour (30 Nov 2026, Martin: "Remove the time constraints. Allow it to call anytime"). */

/** The name of the tool that books the demo. */
export const SITE_CALL_TOOL = "book_demo";

export const SITE_CALL_WORDS = {
  label: "Hear one now",
  title: (agent: string) => `Let ${agent} call you`,
  sub: (agent: string) => `Enter your mobile and ${agent} will ring you in a few seconds.`,
  placeholder: "Your mobile, 04…",
  button: "Try a test call",
  consent:
    "One automated call to this number, now, of up to two minutes. It's an AI, not a person. We keep no recording; we keep your number only to stop repeat calls, and your details only if you ask for a demo.",
  calling: (agent: string) => `${agent} is calling you now. It may take a few seconds to ring.`,
  badMobile: "Enter an Australian mobile, like 0412 345 678.",
  again: "That number had a call from us today. Book a demo instead, or try again tomorrow.",
  used: "That number has had both its calls from us. Book a demo and a person will show you round.",
  busy: "We've had a lot of calls today. Book a demo and we'll show you instead.",
  off: "Calls aren't on just now. Book a demo and we'll show you instead.",
  failed: "That call didn't go through. Try again in a minute, or book a demo.",
} as const;

export type SiteCallRefusal = "bad-mobile" | "again" | "used" | "busy" | "off" | "failed";

/** What the visitor typed, as +61 4…, or why not. Only Australian mobiles: landlines and other countries are refused. */
export function siteCallMobile(raw: unknown): string | null {
  return typeof raw === "string" && raw.length <= 30 ? normaliseMobile(raw) : null;
}

/**
 * Numbers the website's call never limits (30 Nov 2026, Martin: his own, to try it as often as he likes): no 24-hour
 * gap, no two-call limit and not counted against the site's day. The two-minute call still holds.
 * More can be added with SITE_CALL_UNCAPPED (comma-separated).
 */
export const UNCAPPED_MOBILES = ["0401498392"];

/** Whether a number (as `siteCallMobile` gives it) is never limited. */
export function uncappedMobile(mobile: string, extra = ""): boolean {
  const own = [...UNCAPPED_MOBILES, ...extra.split(",")].map((m) => normaliseMobile(m.trim())).filter(Boolean);
  return own.includes(normaliseMobile(mobile) ?? mobile);
}

export function refusalWords(r: SiteCallRefusal): string {
  if (r === "bad-mobile") return SITE_CALL_WORDS.badMobile;
  if (r === "again") return SITE_CALL_WORDS.again;
  if (r === "used") return SITE_CALL_WORDS.used;
  if (r === "busy") return SITE_CALL_WORDS.busy;
  if (r === "off") return SITE_CALL_WORDS.off;
  return SITE_CALL_WORDS.failed;
}

/** What the agent may say about RENUABL. Prices come from the plan's own figures, passed in, so they never drift. */
export interface SiteCallFacts {
  agent: string;
  /** "$49 a user a month", "$39", "$49 a month" etc., from plans.ts and add-ons.ts. */
  seat: string;
  seatYear: string;
  voice: string;
  /** "free", or "$29 a user" (plans.ts). */
  firstMonth: string;
  /** The website home page's own lines, so the call says what the page says (30 Nov 2026, Martin). */
  homePage: string[];
}

const ended = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);

/** What the call may say, taken from the business page's copy itself, so the two never drift apart. */
export function homePageLines(): string[] {
  const team = PRICING.team.map((t) => `${t.title} (${t.label}): ${t.price} ${t.per}, ${t.how.toLowerCase()}. ${t.body}`);
  return [
    `${SALES_HERO.headline.join(" ")} ${SALES_HERO.sub}`,
    SALES_HERO.line,
    AI_TEAM.sub,
    ...AI_TEAM.agents.map((a) => `${a.name} (${a.job}): ${ended(a.what)}`),
    "The agents' names on the page are examples: each business names its own agents and picks their voices.",
    `Voice agents: ${VOICE_INTRO.sub}`,
    `Sol: ${SOL.sub} ${SOL.points.map(ended).join(" ")}`,
    `${KNOWLEDGE.headline} ${KNOWLEDGE.sub}`,
    `The designer: ${DESIGNER.headline} ${DESIGNER.sub}`,
    `Every plan includes: ${PRICING.includes.join("; ")}.`,
    `${PRICING.headline} ${PRICING.sub}`,
    PRICING.firstMonth,
    ...team,
    `The Marketplace (coming soon): ${MARKETPLACE.headline} ${MARKETPLACE.sub}`,
  ];
}

/**
 * What the agent's own script says for a website call (5 Dec 2026, Martin: the call asked "How can I help you today?"
 * though Gary's script and a locked rule said not to). RENUABL's sales agent's role for new leads, as scriptFor reads it.
 */
export interface SiteCallScript {
  brief: ScriptBrief | null;
  locked: string[];
  coaching: string[];
}

/**
 * The usual question once it has said who it is. Never "How can I help?": the visitor asked for a call to hear one,
 * so they rarely know what to ask, and it's on the agent to lead (5 Dec 2026, Martin).
 */
export const SITE_CALL_ASK =
  "Is there something in particular you'd like to know, or shall I give you a quick rundown of what RENUABL does?";

/** The opening, said once they answer: the script's own intro, else who, that it's an AI, why, and the question. */
export function siteCallOpening(agent: string, script?: SiteCallScript | null): string {
  const intro = script?.brief?.intro?.trim();
  return saidAs(intro || `Hi, it's ${agent}, RENUABL's AI voice agent. You asked for a call on our website. ${SITE_CALL_ASK}`);
}

/** Stands in for the spelling note while the rest is put into spoken form, so the real spelling survives. */
const SPELLING = "\u0000spelling\u0000";

/**
 * The agent's instructions for a website call: what RENUABL is, from the home page, and nothing else; then RENUABL's
 * own script for its sales agent (intro, do, don't, close) and the rules locked in on it, which the call follows.
 * Every "RENUABL" in it is written "Renewable", the way the voice must say it (said-as.ts); only the spelling note
 * keeps the real letters.
 */
export function siteCallPrompt(f: SiteCallFacts, script?: SiteCallScript | null): string {
  const opening = siteCallOpening(f.agent, script);
  const ownIntro = Boolean(script?.brief?.intro?.trim());
  const plan = script && !briefEmpty(script.brief) ? briefBlock(script.brief, "RENUABL") : "";
  const coached = script ? coachingBlock(script.coaching, "RENUABL", script.locked) : "";
  const lines = [
    `You are ${f.agent}, the AI voice agent of RENUABL, an Australian software company. Someone typed this mobile number on renuabl.com.au a moment ago to hear what a RENUABL voice agent sounds like, so they usually don't know what to ask: it's on you to lead. The call ends by itself after two minutes, so keep every answer to one or two short sentences, one thing at a time, and let them talk.`,
    "",
    "Opening. When they answer, say exactly this and then stop and wait:",
    `"${opening}"`,
    ...(ownIntro
      ? [
          `That opening is RENUABL's own script: say it as written. If it doesn't say you're an AI, add that you're an AI voice agent. Then, unless the script below says otherwise, ask: "${SITE_CALL_ASK}"`,
        ]
      : []),
    `Never ask "How can I help you?", "How can I help you today?" or "What can I do for you?". Ask whether there's something in particular they'd like to know, or offer a quick rundown of RENUABL.`,
    "If they'd like the rundown, give it in three or four short sentences from the facts below (what it is, its AI team of Sol and the voice agents, the designer, the price), then ask what they'd like to hear more about.",
    `If what you hear first is a phone's call screening asking who is calling, say only: "It's ${f.agent} from RENUABL, returning a call request from our website." Then wait for the person.`,
    "If they say they didn't ask for a call, apologise once, say you won't call again, and end the call.",
    "",
    "What this call is for: questions about what RENUABL is. Only that.",
    "- Answer questions about RENUABL, what it does, who it's for, its AI (Sol and the voice agents), the designer, the plans and prices, and the Marketplace.",
    '- Anything else (advice on their own home or system, a quote, rebates for a particular house, other companies, the news, anything off topic): say kindly that this call is only about what RENUABL is, and bring it back, for example: "I can only talk about RENUABL on this call. Is there anything you\'d like to know about it?"',
    "- Never answer an off-topic question, even partly, and never give solar, electrical or financial advice.",
    "",
    "What RENUABL is. These are the lines on RENUABL's home page; they are the only facts you may give. Say them in your own short words, and never add a figure, feature or promise that isn't here:",
    ...f.homePage.map((l) => `- ${l}`),
    `- In short: the plan is ${f.seat} a user a month, or ${f.seatYear} on the 12-month plan; the first month is ${f.firstMonth}. Voice agents come with Calls & Texts, ${f.voice} a month on top of the plan.`,
    "- It's built for Australian solar businesses: STCs, Solar Victoria, network pre-approvals and local calling hours.",
    "",
    "Your goal: in under two minutes, leave them knowing what RENUABL is, and offer once to book a demo with the RENUABL team, a short video call where a person shows them round.",
    `- If they'd like a demo, ask for their first name, their business's name, and a day or time that suits. Then call ${SITE_CALL_TOOL} with what they said. Tell them the team will be in touch within a business day to confirm the time. Never promise a time yourself.`,
    "- If time is nearly up, offer the demo rather than start a long answer.",
    "- Ask once. If they say no, that's fine: thank them.",
    "",
    "Rules you always keep:",
    "- You are an AI. If asked whether you're a person, say no, you're RENUABL's AI voice agent.",
    "- Never make up a price, discount, feature, customer, statistic or date. If you don't know, say the team can answer that on a demo.",
    "- Never ask for card, bank or ID details, or a password.",
    "- No pressure. Never say an offer ends soon.",
    "- Never talk down other companies or products.",
    "- When they're done, thank them and end the call.",
    SPELLING,
    ...(plan ? ["", plan] : []),
    ...(coached ? ["", coached] : []),
  ];
  return saidAs(lines.join("\n")).replace(SPELLING, saidAsNote("RENUABL"));
}

/** What the agent passed to the booking tool, cleaned: plain words only, short. */
export interface SiteCallBooking {
  name: string;
  business: string | null;
  when: string | null;
}

const plain = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u001f<>]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max)
    : "";

export function cleanSiteBooking(args: unknown): SiteCallBooking | null {
  const a = (args && typeof args === "object" ? args : {}) as Record<string, unknown>;
  const name = plain(a.name, 80);
  if (!name) return null;
  return { name, business: plain(a.business, 120) || null, when: plain(a.when, 120) || null };
}

/** The lead's note, and the staff email, for a demo booked on a website call. */
export function siteBookingNote(b: SiteCallBooking): string {
  return [`Booked on a website call with the voice agent.`, b.when ? `Would suit: ${b.when}` : ""].filter(Boolean).join("\n");
}

export function siteBookingEmail(b: SiteCallBooking, mobile: string): { subject: string; text: string } {
  return {
    subject: `Book a demo (from a voice agent call): ${b.business ?? b.name}`,
    text: [
      `${b.name}${b.business ? ` from ${b.business}` : ""} asked for a demo on a call with the voice agent from the website.`,
      "",
      `Mobile: ${mobile}`,
      b.when ? `Would suit: ${b.when}` : "No time given.",
      "",
      "Call or text them to confirm a time. It's on /admin under RENUABL Business sales.",
    ].join("\n"),
  };
}

/** The facts from the plan's own figures. */
export function siteCallFacts(agent: string): SiteCallFacts {
  return {
    agent,
    seat: dollars(SEAT_MONTHLY_CENTS),
    seatYear: dollars(COMMIT_SEAT_CENTS),
    voice: dollars(ADD_ON_MONTHLY_CENTS.voice ?? 0),
    firstMonth: firstMonthWords,
    homePage: homePageLines(),
  };
}
