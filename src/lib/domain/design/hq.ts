/**
 * RENUABL admin, inside the product (27 Nov 2026, Martin: flick between the demo account, which shows RENUABL as a
 * solar business sees it, and his own, with what runs the platform business: who asked for a demo, support tickets,
 * the emails that came in, and the businesses signed up). Staff only. Pure, tested.
 */
export const HQ_PATH = "/design/hq";

export const HQ_TABS = [
  { id: "enquiries", label: "Enquiries" },
  { id: "calls", label: "Test calls" },
  { id: "tickets", label: "Support tickets" },
  { id: "emails", label: "Emails" },
  { id: "businesses", label: "Businesses" },
  { id: "deals", label: "Test deals" },
] as const;
export type HqTab = (typeof HQ_TABS)[number]["id"];

export const cleanHqTab = (raw: unknown): HqTab => HQ_TABS.find((t) => t.id === raw)?.id ?? "enquiries";

/**
 * Someone who put their hand up: booked a demo, gave their details in a demo account (while those could be opened),
 * asked sales about Enterprise, or joined the Marketplace list.
 */
export interface HqLead {
  id: string;
  kind: string;
  email: string;
  name: string | null;
  business: string | null;
  mobile: string | null;
  users: number | null;
  note: string | null;
  at: string;
}

/**
 * A customer in the staff member's own account, with how many deals they have: what the Test deals tab lists so test
 * deals made there can be cleared (30 Nov 2026, Martin: "all the test deals need to only be in demo mode").
 */
export interface OwnCustomer {
  id: string;
  name: string;
  email: string;
  source: string;
  jobs: number;
  stage: string | null;
  createdAt: string;
}

/** Ids of customers to remove, as the browser sent them: only well-formed ones, none twice, at most 200 a press. */
export function cleanRemoveIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((v): v is string => typeof v === "string" && /^cus_[0-9a-z]{6,40}$/i.test(v)))].slice(0, 200);
}

/** What typing must match before test deals are removed for good. */
export const REMOVE_WORD = "REMOVE";

export const LEAD_WORDS: Record<string, string> = {
  "demo-request": "Book a demo",
  demo: "Demo account",
  enterprise: "Talk to sales",
  marketplace: "Marketplace list",
};
export const leadWords = (kind: string) => LEAD_WORDS[kind] ?? "Enquiry";

/** The kinds on show as filter chips, in the order worth acting on, only those that have someone in them. */
export function leadKinds(leads: readonly Pick<HqLead, "kind">[]): string[] {
  const had = new Set(leads.map((l) => l.kind));
  const known = Object.keys(LEAD_WORDS).filter((k) => had.has(k));
  return [...known, ...[...had].filter((k) => !(k in LEAD_WORDS)).sort()];
}

/** How many came in over the last `days` days. */
export function recentLeads(leads: readonly Pick<HqLead, "at">[], now: Date, days = 7): number {
  const from = now.getTime() - days * 86_400_000;
  return leads.filter((l) => new Date(l.at).getTime() >= from).length;
}

/** A made-up business: a demo someone opened, or a sample staff look through. Never counted as signed up. */
export const isMadeUpOwner = (owner: string | null) => !!owner && owner.toLowerCase().endsWith(".example");
export const isDemoOwner = (owner: string | null) => !!owner && owner.toLowerCase().endsWith("@demo.renuabl.example");

/**
 * A test call asked for on the homepage (site-call.ts), as RENUABL admin lists it (3 Dec 2026, Martin: "test calls from
 * the renuabl.com.au homepage should appear immediately in the admin login"). The whole number is kept (3 Dec 2026, Martin:
 * "Keep whole number"); calls from before then show only their last three digits.
 */
export interface HqSiteCall {
  id: string;
  at: string;
  mobile: string | null;
  tail: string | null;
  agent: string | null;
  endedAt: string | null;
  seconds: number | null;
  endedReason: string | null;
  summary: string | null;
  transcript: string | null;
  booked: boolean;
  /** Vapi's status as the call happens (queued, ringing, in-progress, forwarding, ended), when it has said. */
  liveStatus: string | null;
  /** When it was answered. */
  startedAt: string | null;
  /** What is said, line by line, as it is said; `partial` is a line still being said. */
  lines: SiteCallLine[];
  partial: SiteCallLine | null;
  /** Staff can tell the agent something now: the call is on and Vapi gave a control address (never sent here). */
  canSteer: boolean;
}

/** The two speakers, and what staff told the agent mid-call: a note (`team`) or words to say as written (`team-say`). */
export interface SiteCallLine {
  role: "assistant" | "customer" | "team" | "team-say";
  text: string;
}

/** Lines read back from the database: only the two speakers, plain text. */
export function cleanSiteLines(raw: unknown): SiteCallLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((l) => {
    const line = cleanSiteLine(l);
    return line ? [line] : [];
  });
}

const SITE_LINE_ROLES: readonly SiteCallLine["role"][] = ["assistant", "customer", "team", "team-say"];

export function cleanSiteLine(raw: unknown): SiteCallLine | null {
  const l = raw as { role?: unknown; text?: unknown } | null;
  const role = l?.role as SiteCallLine["role"];
  if (!l || !SITE_LINE_ROLES.includes(role) || typeof l.text !== "string" || !l.text.trim()) return null;
  return { role, text: l.text.trim().slice(0, 1000) };
}

/** How long after it was placed a call with no report is still counted as on (the call's own cap, and some room). */
export const CALL_ON_MINUTES = 6;

export type SiteCallState = "ringing" | "calling" | "booked" | "ended" | "unknown";

export function siteCallState(
  c: Pick<HqSiteCall, "at" | "endedAt" | "booked"> & Partial<Pick<HqSiteCall, "liveStatus">>,
  now: Date,
): SiteCallState {
  if (c.endedAt || c.liveStatus === "ended") return c.booked ? "booked" : "ended";
  if (now.getTime() - new Date(c.at).getTime() >= CALL_ON_MINUTES * 60_000) return c.booked ? "booked" : "unknown";
  if (c.liveStatus === "in-progress" || c.liveStatus === "forwarding") return "calling";
  return c.liveStatus ? "ringing" : "calling";
}

/** Whether a call is ringing or on now. */
export const isLive = (s: SiteCallState) => s === "ringing" || s === "calling";

export const SITE_CALL_STATE_WORDS: Record<SiteCallState, string> = {
  ringing: "Ringing",
  calling: "On the call",
  booked: "Booked a demo",
  ended: "Ended",
  unknown: "No report from the call",
};

const ENDED: Record<string, string> = {
  "customer-ended-call": "They hung up",
  "assistant-ended-call": "The agent ended it",
  "customer-did-not-answer": "No answer",
  "customer-busy": "Line busy",
  voicemail: "Went to voicemail",
  "exceeded-max-duration": "Reached the time limit",
  "silence-timed-out": "Went quiet",
};

/** How a call ended, in words: Vapi's reason read, else its own words with the dashes taken out. */
export function endedWords(reason: string | null): string {
  if (!reason) return "";
  return ENDED[reason] ?? reason.replace(/[-_.]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

/** The number as shown: whole while it is kept, else its last three digits. */
export function callNumberWords(c: Pick<HqSiteCall, "mobile" | "tail">): string {
  if (c.mobile) {
    const local = c.mobile.replace(/^\+61/, "0").replace(/\D/g, "");
    return local.length === 10 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : c.mobile;
  }
  return c.tail ? `•••• ••• ${c.tail}` : "Number not kept";
}

/** A call's length as "1 min 20 s" or "45 s". */
export function callLengthWords(seconds: number | null): string {
  if (seconds === null || seconds < 0) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m} min${s ? ` ${s} s` : ""}` : `${s} s`;
}

/** Calls in the last day: the tab's count. */
export const callsToday = (calls: readonly Pick<HqSiteCall, "at">[], now: Date) =>
  calls.filter((c) => now.getTime() - new Date(c.at).getTime() < 86_400_000).length;

/**
 * A demo booked (a "Book a demo" lead: the business page's form, the voice agent on a test call, the leads page), as
 * the box staff see bottom right shows it (3 Dec 2026, Martin: "show the call box for demo bookings too").
 */
export type HqBooking = Pick<HqLead, "id" | "name" | "business" | "email" | "mobile" | "note" | "at">;

/** How long a booking's box stays after it came in, unless closed first. */
export const KEEP_BOOKING_MINUTES = 10;

/**
 * The live test call's box, in pixels (3 Dec 2026, Martin: "the live call should by default open up a little larger.
 * and i should also be able to resize it"): its size to start, the least it may be, and never past the window less a
 * margin. Kept on the device once dragged.
 */
export const CALL_BOX = { width: 720, height: 440, minWidth: 420, minHeight: 260, margin: 32 } as const;

export function callBoxSize(raw: unknown, viewport: { width: number; height: number }): { width: number; height: number } {
  const r = (raw && typeof raw === "object" ? raw : {}) as { width?: unknown; height?: unknown };
  const fit = (v: unknown, start: number, min: number, room: number) => {
    const n = typeof v === "number" && Number.isFinite(v) ? v : start;
    const max = Math.max(min, room - CALL_BOX.margin);
    return Math.round(Math.min(Math.max(n, min), max));
  };
  return {
    width: fit(r.width, CALL_BOX.width, CALL_BOX.minWidth, viewport.width),
    height: fit(r.height, CALL_BOX.height, CALL_BOX.minHeight, viewport.height - 120),
  };
}

/** What staff told the agent, as the box shows it. */
export const teamLineWords = (l: SiteCallLine, agent: string | null): string =>
  l.role === "team-say" ? `You had ${agent || "it"} say: ${l.text}` : `You told ${agent || "it"}: ${l.text}`;
