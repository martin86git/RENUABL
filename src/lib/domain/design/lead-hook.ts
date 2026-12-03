/**
 * The lead webhook (3 Dec 2026, Martin: "build the lead webhook for Zapier"): a private address for each business that
 * Zapier, a website form or a lead provider posts a lead to. The lead becomes a customer and a deal at "lead" straight
 * away, with no mailbox to read and no Sol credit: the fields come named. Pure, tested in `lead-hook.test.ts`.
 *
 * What is posted is data from outside the business: every field is read as plain text, never followed.
 */

/** The address's secret part: 48 hex characters, made on the server. */
export const HOOK_TOKEN = /^[a-f0-9]{48}$/;
export const isHookToken = (raw: unknown): raw is string => typeof raw === "string" && HOOK_TOKEN.test(raw);

/** How many leads one address takes an hour, and how many of the latest the settings page lists. */
export const HOOK_PER_HOUR = 300;
export const HOOK_RECENT = 20;
/** The most fields kept in the deal's note from one post, and the words of each. */
export const EXTRA_FIELDS_MAX = 40;
const FIELD_MAX = 500;

export interface LeadHookSettings {
  on: boolean;
  /** The lead source new deals and customers carry, e.g. "Website" or "Zapier"; a post may give its own. */
  source: string;
  /** The member each new deal is given to (their email); null leaves it with no owner. */
  giveTo: string | null;
}

export const LEAD_HOOK_OFF: LeadHookSettings = { on: false, source: "", giveTo: null };
export const DEFAULT_HOOK_SOURCE = "Zapier";

/** A lead source as typed: one short plain line. */
export function cleanHookSource(raw: unknown): string {
  return typeof raw === "string"
    ? raw
        .replace(/[^\p{L}\p{N} &'().,/-]/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 40)
    : "";
}

/** The settings as sent from the page. */
export function cleanLeadHookInput(raw: unknown): LeadHookSettings {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const giveTo =
    typeof r.giveTo === "string" && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(r.giveTo.trim()) ? r.giveTo.trim().toLowerCase() : null;
  return { on: r.on === true, source: cleanHookSource(r.source), giveTo };
}

/** The address a business gives Zapier. */
export const hookUrl = (site: string, token: string) => `${site.replace(/\/+$/, "")}/api/leads/${token}`;

/** A lead as read from a post. */
export interface HookLead {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  /** What they want, for the deal's title. */
  wants: string;
  /** Their message or notes. */
  message: string;
  /** The lead source the post gives, if any. */
  source: string;
  /** The sender's own id for the lead (a provider's lead reference), so a post sent twice makes one deal. */
  ref: string;
  /** Every other field posted, as "Name: value", kept in the deal's note so nothing is lost. */
  extra: string[];
}

/** A field's name made plain: "First Name", "first_name" and "firstName" all read "firstname". */
const keyOf = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The names each of our fields is posted under, as `keyOf` reads them. Zapier, web forms and lead providers alike. */
const NAMES: Record<Exclude<keyof HookLead, "extra"> | "fullName" | "street" | "suburb" | "state" | "postcode", string[]> = {
  firstName: ["firstname", "first", "givenname", "fname"],
  lastName: ["lastname", "last", "surname", "familyname", "lname"],
  fullName: ["name", "fullname", "yourname", "customername", "contactname", "leadname"],
  email: ["email", "emailaddress", "youremail", "mail", "contactemail"],
  phone: ["phone", "mobile", "mobilephone", "phonenumber", "mobilenumber", "telephone", "tel", "cell", "contactnumber", "yourphone"],
  address: ["address", "fulladdress", "propertyaddress", "installaddress", "installationaddress", "siteaddress"],
  street: ["street", "streetaddress", "address1", "addressline1"],
  suburb: ["suburb", "city", "town", "locality"],
  state: ["state", "region", "province"],
  postcode: ["postcode", "zip", "zipcode", "postalcode"],
  wants: ["wants", "interest", "interestedin", "product", "products", "service", "requesteditems", "systemtype", "lookingfor"],
  message: ["message", "notes", "note", "comments", "comment", "enquiry", "inquiry", "details", "description", "question"],
  source: ["source", "leadsource", "utmsource", "channel"],
  ref: ["id", "leadid", "leadref", "leadreference", "reference", "ref", "submissionid", "entryid"],
};

const plain = (v: unknown, max = FIELD_MAX): string => {
  const s =
    typeof v === "string"
      ? v
      : typeof v === "number" || typeof v === "boolean"
        ? String(v)
        : Array.isArray(v)
          ? v.filter((x) => typeof x === "string" || typeof x === "number").join(", ")
          : "";
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, max);
};

/** Flattens what was posted (JSON one level deep, as Zapier sends a nested object): "contact.email" → its value. */
function flatten(body: Record<string, unknown>): [string, unknown][] {
  const out: [string, unknown][] = [];
  for (const [k, v] of Object.entries(body).slice(0, 200)) {
    if (v && typeof v === "object" && !Array.isArray(v))
      for (const [k2, v2] of Object.entries(v as Record<string, unknown>).slice(0, 100)) out.push([k2, v2], [`${k}.${k2}`, v2]);
    else out.push([k, v]);
  }
  return out;
}

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/**
 * A lead from what was posted, or why it can't be one: it needs an email or a phone number to reach them. Field names
 * are read loosely (`NAMES`); anything else posted is kept, word for word, in `extra`.
 */
export function readHookLead(body: unknown): { ok: true; lead: HookLead } | { ok: false; message: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, message: "Send the lead's fields as JSON or a form." };
  const pairs = flatten(body as Record<string, unknown>);
  const used = new Set<string>();
  const pick = (field: keyof typeof NAMES, max = FIELD_MAX): string => {
    for (const name of NAMES[field]) {
      const hit = pairs.find(([k, v]) => keyOf(k.split(".").pop() ?? k) === name && plain(v));
      if (hit) {
        used.add(hit[0].split(".").pop() ?? hit[0]);
        return plain(hit[1], max);
      }
    }
    return "";
  };
  let firstName = pick("firstName", 60);
  let lastName = pick("lastName", 60);
  const full = pick("fullName", 120);
  if (!firstName && full) {
    const [first = "", ...rest] = full.split(" ");
    firstName = first.slice(0, 60);
    lastName = lastName || rest.join(" ").slice(0, 60);
  }
  const typed = pick("email", 200).toLowerCase();
  const email = EMAIL.test(typed) ? typed : "";
  const phoneCell = pick("phone", 40);
  const phone = /\d{6,}/.test(phoneCell.replace(/\D/g, ""))
    ? phoneCell
        .replace(/[^0-9+ ()-]/g, "")
        .trim()
        .slice(0, 30)
    : "";
  if (!email && !phone) return { ok: false, message: "A lead needs an email or a phone number." };
  const whole = pick("address", 200);
  const parts = [pick("street", 120), pick("suburb", 60), [pick("state", 20), pick("postcode", 10)].filter(Boolean).join(" ")].filter(
    Boolean,
  );
  const address = (whole || parts.join(", ")).slice(0, 200);
  const lead: HookLead = {
    firstName:
      firstName ||
      (email
        ? email
            .split("@")[0]!
            .replace(/[._-]+/g, " ")
            .slice(0, 60)
        : ""),
    lastName,
    email,
    phone,
    address,
    wants: pick("wants", 80),
    message: pick("message", 2000),
    source: cleanHookSource(pick("source", 60)),
    ref: pick("ref", 120).replace(/\s+/g, ""),
    extra: [],
  };
  const seen = new Set<string>();
  for (const [k, v] of pairs) {
    const leaf = k.split(".").pop() ?? k;
    if (used.has(leaf) || k.includes(".") || seen.has(leaf)) continue;
    const value = plain(v, FIELD_MAX);
    if (!value) continue;
    seen.add(leaf);
    lead.extra.push(`${plain(leaf, 60)}: ${value}`);
    if (lead.extra.length >= EXTRA_FIELDS_MAX) break;
  }
  return { ok: true, lead };
}

/** The deal's title: what they want, else "Solar". */
export const hookTitle = (l: HookLead) => l.wants.slice(0, 60) || "Solar";

/** The source a new deal carries: the post's own, else the business's, else "Zapier". */
export const hookSource = (l: HookLead, s: Pick<LeadHookSettings, "source">) => l.source || s.source || DEFAULT_HOOK_SOURCE;

/** The note kept on the deal: what came in, field by field. */
export function hookNote(l: HookLead, source: string): string {
  return [
    `New lead from ${source} (Zapier).`,
    l.wants && `Looking for: ${l.wants}`,
    l.address && `Address: ${l.address}`,
    l.phone && `Phone: ${l.phone}`,
    l.email && `Email: ${l.email}`,
    l.ref && `Their reference: ${l.ref}`,
    l.message && `\nMessage:\n${l.message}`,
    l.extra.length ? `\nEverything else sent:\n${l.extra.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** The note put on an open deal when someone who has one comes in again by the webhook. */
export const hookAgainNote = (l: HookLead, source: string) =>
  `They came in again from ${source} (Zapier).\n${hookNote(l, source).split("\n").slice(1).join("\n")}`;

/** One post as the settings page lists it. */
export interface HookEntry {
  at: string;
  outcome: "taken" | "noted" | "already" | "refused";
  /** Who, or why it was refused. */
  words: string;
  jobId: string | null;
}

/** A test lead, sent from the page to show the address works. */
export const TEST_LEAD = {
  first_name: "Test",
  last_name: "Lead",
  email: "test.lead@example.com",
  phone: "0491 570 006",
  address: "1 Example Street, Glen Waverley VIC 3150",
  interest: "Solar and a battery",
  message: "A test lead sent from Settings to check the webhook works. Delete this deal when you're done.",
};

/** What to send from Zapier: a short guide, in the order it is done. */
export const ZAPIER_STEPS = [
  "In Zapier, make a Zap whose trigger is where your leads come from: your website form, Facebook Lead Ads, a spreadsheet, or a lead provider.",
  "For its action choose Webhooks by Zapier, then POST.",
  "Paste the address below as the URL and leave the payload type as Form or JSON.",
  "Under Data, add the lead's fields with plain names: first_name, last_name, email, phone, address, interest and message. Add source to name where it came from.",
  "Test the step. The lead shows below and as a new deal at Lead.",
] as const;
