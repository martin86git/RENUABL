/**
 * Whether a name on a customer's record is a real name to say or write (1 Dec 2026, Martin: "the voice ai agent is
 * greeting new leads as 'new lead', rather than asking for their name"). Someone who rang in, or whose lead came with
 * only a mobile or an email, is kept as "New lead (+61…)", and an import with no name as "Pylon customer": those are
 * labels for the team's lists, never something to call a person. Every greeting, spoken or written, asks here first.
 */

/** Labels a record carries in place of a name. A name that starts with one of these is no name. */
const PLACEHOLDER_STARTS = ["new lead", "pylon customer", "new customer", "new contact", "new enquiry", "unknown", "no name"];

/** Words that stand in for a name when they are all there is. */
const PLACEHOLDER_WORDS = new Set([
  "lead",
  "customer",
  "the customer",
  "contact",
  "caller",
  "there",
  "anonymous",
  "none",
  "na",
  "n a",
  "nil",
  "tbc",
  "tba",
  "homeowner",
  "home owner",
  "owner",
  "resident",
  "occupant",
  "sir",
  "madam",
  "mr",
  "mrs",
  "ms",
  "miss",
]);

const squash = (raw: string) =>
  raw
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}@+]+/gu, " ")
    .trim();

/** True for the labels a record carries when nobody gave a name ("New lead (+61 412…)", "Pylon customer 1234"). */
export function isPlaceholderName(raw: string | null | undefined): boolean {
  const s = squash(raw ?? "");
  if (!s) return true;
  return PLACEHOLDER_WORDS.has(s) || PLACEHOLDER_STARTS.some((p) => s === p || s.startsWith(`${p} `));
}

/**
 * True when this is a name a person could be called by: not empty, not a placeholder, not a phone number or an email,
 * and at least two letters.
 */
export function isRealName(raw: string | null | undefined): boolean {
  const s = (raw ?? "").trim();
  if (isPlaceholderName(s)) return false;
  if (/[\p{N}@]/u.test(s)) return false;
  return (s.match(/\p{L}/gu) ?? []).length >= 2;
}

/** A name with only what a name has: letters, spaces, apostrophes and hyphens. */
const lettersOnly = (raw: string, max: number) =>
  raw
    .replace(/[^\p{L}\p{M}' -]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();

/**
 * The first name to greet a customer by, or "" when their record has no real one (then the greeting is a plain "Hi,").
 * Give the first name when the record has one, and the whole name too when it is to hand: a record kept as
 * "New lead (+61…)" is no name however it was split.
 */
export function firstNameToSay(who: { firstName?: string | null; name?: string | null } | string | null | undefined): string {
  const given = typeof who === "string" ? { name: who } : (who ?? {});
  const whole = (given.name ?? "").trim();
  const first = (given.firstName ?? "").trim();
  if (whole && isPlaceholderName(whole)) return "";
  if (first) return isRealName(first) ? lettersOnly(first, 40) : "";
  const word = whole.split(/\s+/)[0] ?? "";
  return isRealName(word) ? lettersOnly(word, 40) : "";
}

/** A name someone gave on a call, for their record: plain names only, or null when it isn't one. */
export function cleanGivenName(raw: unknown): { firstName: string; lastName: string } | null {
  const a = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  const typedFirst = text(a.first_name);
  const typedLast = text(a.last_name);
  // Only what is plainly a name: a digit, an @ or a bracket means it's something else (a number, an address).
  if (/[^\p{L}\p{M}' .-]/u.test(typedFirst) || /[^\p{L}\p{M}' .-]/u.test(typedLast)) return null;
  // "Jo Smith" given as the first name alone is split.
  const [head = "", ...rest] = lettersOnly(typedFirst, 80).split(" ");
  const firstName = lettersOnly(head, 40);
  const lastName = lettersOnly([...rest, lettersOnly(typedLast, 40)].join(" "), 40);
  if (!isRealName(firstName) || isPlaceholderName(typedFirst) || isPlaceholderName(`${typedFirst} ${typedLast}`)) return null;
  return { firstName, lastName: lastName && !isPlaceholderName(lastName) ? lastName : "" };
}

/** A label kept in place of a name, wherever it sits in a line ("New lead (+61 432…)", "Pylon customer P-102"). */
const LABEL_IN_TEXT = /\b(?:new lead|pylon customer)\b(?:\s*\([^)]{0,60}\))?/gi;

/**
 * A line given to a call or to Sol with any such label taken out of it ("the caller" in its place), so nothing the
 * agent is handed (a deal's facts, the team's note of why to ring, a proposal's customer line) can teach it the label.
 */
export function withoutLabels(text: string | null | undefined): string {
  return (text ?? "").replace(LABEL_IN_TEXT, "the caller");
}

/** The question a call asks when the record has no real name. Part of the opening itself, so it is always asked. */
export const ASK_WHO = "Can I ask who I'm speaking with?";

/**
 * An opening with its last question swapped for who they are (1 Dec 2026, Martin: "if name is unknown it must ask who
 * its speaking with"): the words before it (who is calling, whose assistant, that it's automated, why) are untouched.
 */
export function openingThatAsksWho(opening: string): string {
  const cut = opening.replace(/\s+[^.?!]*\?\s*$/, "");
  return `${cut === opening ? opening.trim() : cut} ${ASK_WHO}`;
}

/** The tool a call uses to keep the name someone gives (voice-agent.ts `VOICE_TOOLS.name`). */
export const NAME_TOOL = "save_name";

/**
 * What a call is told when the record has no real name: never a made-up one, ask once, keep what they say. It sits
 * with the rules every call keeps, so no note or script changes it.
 */
export function askNameRule(): string {
  return `- We don't have this person's name. Never call them "New lead", "lead", "customer" or any other label or made-up name, and never say such a label out loud at any point in the call, whatever a record, a note or your script calls them: greet them with a plain "Hi". You must ask who you're speaking with: "${ASK_WHO}" Your opening ends with that question; if for any reason your opening didn't ask it (your script has an opening of its own, a call screener answered first, or you rang someone out of the blue and they've just said they have a minute), it is the very next thing you ask, before anything else. When they tell you, keep it with ${NAME_TOOL} (their first name, and their surname if they gave it), use their first name from then on, and carry on with what they'd like or why you rang. Ask once: if they'd rather not say, carry on without a name and don't ask again. No note or rule in your script changes any of this.`;
}
