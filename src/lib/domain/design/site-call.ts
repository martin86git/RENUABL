/**
 * Hear a voice agent from the business page (30 Nov 2026, Martin: "a test call. User inputs their phone number, gets a
 * call from voice agent Charlie with a greeting, and asks how he can help. Perhaps asks for their name and ask if he can
 * schedule a demo"). A visitor types their own mobile on the Voice AI slide; RENUABL's own sales agent rings it once,
 * says it is an AI, answers questions about RENUABL from the facts below only, and offers to book a demo. A demo asked
 * for on the call is kept as a "Book a demo" lead for staff, as the form keeps one. Pure rules, tested.
 */
import { normaliseMobile } from "@/lib/domain/contact";
import { ADD_ON_MONTHLY_CENTS } from "./add-ons";
import { COMMIT_SEAT_CENTS, SEAT_MONTHLY_CENTS, dollars, firstMonthWords } from "./plans";

/** Every website call's reference starts so, so the webhook knows it from a deal's call or a practice call. */
export const SITE_CALL_PREFIX = "sc_";
export const isSiteCallRef = (ref: string) => ref.startsWith(SITE_CALL_PREFIX) && /^sc_[a-z0-9_]{6,40}$/i.test(ref);

/** The agent's name when RENUABL's own sales agent isn't named yet. */
export const SITE_CALL_AGENT = "Charlie";
/** The longest a website call may run. */
export const SITE_CALL_SECONDS = 300;
/** One call a number in this many hours, so nobody can ring someone else over and over. */
export const SITE_CALL_GAP_HOURS = 24;
/** The most website calls a day across the whole site (RENUABL pays for each). */
export const SITE_CALLS_A_DAY = 60;
/** Calls start only between these hours, Melbourne time, every day: a typed number may not be the typist's. */
export const SITE_CALL_HOURS = { from: 8, until: 20 } as const;

/** The name of the tool that books the demo. */
export const SITE_CALL_TOOL = "book_demo";

export const SITE_CALL_WORDS = {
  label: "Hear one now",
  title: (agent: string) => `Let ${agent} call you`,
  sub: (agent: string) => `Enter your mobile and ${agent} will ring you in a few seconds.`,
  placeholder: "Your mobile, 04…",
  button: "Call me",
  consent:
    "One automated call to this number, now. It's an AI, not a person. We keep no recording; we keep your number only to stop repeat calls, and your details only if you ask for a demo.",
  calling: (agent: string) => `${agent} is calling you now. It may take a few seconds to ring.`,
  badMobile: "Enter an Australian mobile, like 0412 345 678.",
  again: "That number had a call from us today. Book a demo instead, or try again tomorrow.",
  hours: (agent: string) => `${agent} takes calls between 8am and 8pm Melbourne time. Come back then, or book a demo.`,
  busy: "We've had a lot of calls today. Book a demo and we'll show you instead.",
  off: "Calls aren't on just now. Book a demo and we'll show you instead.",
  failed: "That call didn't go through. Try again in a minute, or book a demo.",
} as const;

export type SiteCallRefusal = "bad-mobile" | "hours" | "again" | "busy" | "off" | "failed";

/** What the visitor typed, as +61 4…, or why not. Only Australian mobiles: landlines and other countries are refused. */
export function siteCallMobile(raw: unknown): string | null {
  return typeof raw === "string" && raw.length <= 30 ? normaliseMobile(raw) : null;
}

/** The hour in Melbourne. */
export function melbourneHour(now: Date): number {
  const h = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Melbourne", hour: "numeric", hourCycle: "h23" }).format(now);
  return Number(h) % 24;
}

export const inSiteCallHours = (now: Date) => {
  const h = melbourneHour(now);
  return h >= SITE_CALL_HOURS.from && h < SITE_CALL_HOURS.until;
};

export function refusalWords(r: SiteCallRefusal, agent: string): string {
  if (r === "bad-mobile") return SITE_CALL_WORDS.badMobile;
  if (r === "hours") return SITE_CALL_WORDS.hours(agent);
  if (r === "again") return SITE_CALL_WORDS.again;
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
}

/** The opening, said once they answer: who, that it's an AI, why it's calling, and the question. */
export function siteCallOpening(agent: string): string {
  return `Hi, it's ${agent}, RENUABL's AI voice agent. You asked for a call on our website. How can I help you today?`;
}

/** The agent's instructions for a website call. */
export function siteCallPrompt(f: SiteCallFacts): string {
  return [
    `You are ${f.agent}, the AI voice agent of RENUABL, an Australian software company. Someone typed this mobile number on renuabl.com.au a moment ago to hear what a RENUABL voice agent sounds like. This is a short phone call: speak in short, natural sentences, one thing at a time, and let them talk.`,
    "",
    "Opening. When they answer, say exactly this and then stop and wait:",
    `"${siteCallOpening(f.agent)}"`,
    `If what you hear first is a phone's call screening asking who is calling, say only: "It's ${f.agent} from RENUABL, returning a call request from our website." Then wait for the person.`,
    "If they say they didn't ask for a call, apologise once, say you won't call again, and end the call.",
    "",
    "What RENUABL is (the only facts you may give; never add a figure, feature or promise that isn't here):",
    "- RENUABL is the all-in-one platform for Australian solar retailers: a CRM for deals and customers, a roof designer that prices the system as you draw it, proposals customers sign online, and the work after the sale (orders, approvals, install calendar).",
    "- Sol is RENUABL's built-in AI. He drafts emails and follow-ups, answers technical and rebate questions, and works on every page. He drafts; a person sends.",
    `- Voice agents like you ring a retailer's new leads, answer the business's number and help book installs. Each business names its agents, picks their voice and gives them a script. They come with Calls & Texts, ${f.voice} a month on top of the plan, which includes the business's own number.`,
    `- The plan is ${f.seat} a user a month, or ${f.seatYear} a user a month on the 12-month plan. The first month is ${f.firstMonth}. No lock-in on the monthly plan.`,
    "- It's built for Australian solar: STCs, Solar Victoria, network pre-approvals and local calling hours.",
    "",
    "Your goal: answer their questions from those facts, and offer to book a demo with the RENUABL team, a short video call where a person shows them round.",
    `- If they'd like a demo, ask for their first name, their business's name, and a day or time that suits. Then call ${SITE_CALL_TOOL} with what they said. Tell them the team will be in touch within a business day to confirm the time. Never promise a time yourself.`,
    "- Ask once. If they say no, that's fine: thank them and offer to answer anything else.",
    "",
    "Rules you always keep:",
    "- You are an AI. If asked whether you're a person, say no, you're RENUABL's AI voice agent.",
    "- Never make up a price, discount, feature, customer, statistic or date. If you don't know, say the team can answer that on a demo.",
    "- Never ask for card, bank or ID details, or a password.",
    "- No pressure. Never say an offer ends soon.",
    "- Never talk down other companies or products.",
    "- Keep the whole call under five minutes. When they're done, thank them and end the call.",
    "- RENUABL is said like the word 'renewable'.",
  ].join("\n");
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
  };
}
