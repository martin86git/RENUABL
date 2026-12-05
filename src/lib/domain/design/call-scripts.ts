/**
 * A voice agent's scripts (18 Nov 2026, Martin: "we need to be able to create new scripts and select which one to
 * use"). An agent had one script: its notes, the rules locked in, who it rings and why. Now it keeps several by name,
 * and one is in use: the one every call is given, the one its chat changes and the one shown in its settings.
 *
 * Choosing another swaps them whole: the one in use is filed away as it stands and the chosen one takes its place.
 * A script carries its notes (locked rules among them), who it rings and the reason for the call, so "Enquiries" and
 * "Cold calls" can be two scripts. The agent's name, how it is said, its voice and how it speaks stay the agent's.
 * No rule changes with a script: what every call keeps is fixed (coaching.ts FIXED_RULES). Pure, tested.
 *
 * **Roles (1 Dec 2026, Martin: "its almost like i need to select the persona… you can only set one at a time and not
 * have two existing at once… each role would contain a name / title, and a description").** A script is a role, and
 * every role is live at once. Each kind of call (`CALL_KINDS`) belongs to exactly one role (`uses`), so the kind of
 * call picks its role (`scriptForCall`), never whichever was last opened. The one "in use" is now only the one open
 * beside the chat: the one the chat coaches, the settings show and a test call plays.
 */
import { cleanNotes, type CoachNote } from "./coaching";
import {
  CALL_AUDIENCES,
  DEFAULT_CALL_SETUP,
  cleanReason,
  withBrief,
  withObjective,
  type CallAudience,
  type CallObjective,
  type CallSetup,
  type ScriptBrief,
} from "./call-setup";

/** The kinds of call a sales agent makes or takes. Each belongs to one role. */
export const CALL_KINDS = ["lead", "inbound", "asked", "handed"] as const;
export type CallKind = (typeof CALL_KINDS)[number];

export const KIND_WORDS: Record<CallKind, { label: string; hint: string }> = {
  lead: { label: "New leads", hint: "Rung by itself when someone leaves their number on your website." },
  inbound: { label: "Calls coming in", hint: "Someone rings your business number." },
  asked: { label: "Calls they asked for", hint: "Call me on a proposal, or a yes to a call by email." },
  handed: { label: "Calls you hand over", hint: "From a deal's Call menu or a routine, unless you pick another role there." },
};

export const DESCRIPTION_MAX = 200;

/** A role's description: one plain line. */
export function cleanDescription(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001f\u007f<>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, DESCRIPTION_MAX)
    .trim();
}

/** The kinds of call a role is used for: only ones we know, none twice, in their own order. */
export const cleanUses = (raw: unknown): CallKind[] => (Array.isArray(raw) ? CALL_KINDS.filter((k) => raw.includes(k)) : []);

const withRole = (v: { description?: unknown; uses?: unknown }): { description?: string; uses?: CallKind[] } => {
  const description = cleanDescription(v.description);
  const uses = cleanUses(v.uses);
  return { ...(description ? { description } : {}), ...(uses.length > 0 ? { uses } : {}) };
};

/** The open role's description and kinds of call, as kept beside its notes (`design_caller.script_meta`). */
export const cleanScriptMeta = (raw: unknown) => withRole((raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>);

/** A script not open beside the chat, kept as it stands. */
export interface SavedScript {
  id: string;
  name: string;
  /** What the role is, in a line. */
  description?: string;
  /** The kinds of call it is used for. */
  uses?: CallKind[];
  notes: CoachNote[];
  audience: CallAudience;
  reason: string;
  /** What its calls work towards (call-setup.ts); unset for scripts filed before 26 Nov 2026. */
  objective?: CallObjective;
  /** The objective typed, when `objective` is "own". */
  objectiveOwn?: string;
  /** Its fields: objective, intro, dos, don'ts, close (call-setup.ts); unset when none was filled in. */
  brief?: ScriptBrief;
  /** When it was last in use, or made. */
  at: string;
}

/** The script in use, as the agent's own columns hold it. */
export interface LiveScript {
  name: string;
  description?: string;
  uses?: CallKind[];
  notes: CoachNote[];
  setup: CallSetup;
}

/** A script as the picker lists it: `id` null is the one in use. */
export interface ScriptLine {
  id: string | null;
  name: string;
  lines: number;
  locked: number;
  audience: CallAudience;
  description: string;
  uses: CallKind[];
}

/** Scripts an agent may keep, the one in use among them. */
export const MAX_SCRIPTS = 12;
export const SCRIPT_NAME_MAX = 40;
/** What the one script every agent starts with is called until it is named. */
export const DEFAULT_SCRIPT_NAME = "Main script";

export const isScriptId = (raw: unknown): raw is string => typeof raw === "string" && /^sc_[0-9a-f]{8,32}$/.test(raw);

/** A script's name: one plain line, or null when nothing is left of it. */
export function cleanScriptName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const t = raw
    .replace(/[^\p{L}\p{M}\p{N} ,.'&()/+-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SCRIPT_NAME_MAX)
    .trim();
  return t || null;
}

/** The name of the script in use as kept, else the usual one. */
export const liveName = (raw: unknown): string => cleanScriptName(raw) ?? DEFAULT_SCRIPT_NAME;

/** The scripts filed away, as read from the database: only whole ones, no id twice. */
export function cleanScripts(raw: unknown): SavedScript[] {
  if (!Array.isArray(raw)) return [];
  const out: SavedScript[] = [];
  for (const r of raw) {
    const v = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
    const name = cleanScriptName(v.name);
    if (!isScriptId(v.id) || !name || out.some((s) => s.id === v.id)) continue;
    out.push({
      id: v.id,
      name,
      ...withRole(v),
      notes: cleanNotes(v.notes),
      audience: CALL_AUDIENCES.find((a) => a === v.audience) ?? DEFAULT_CALL_SETUP.audience,
      reason: cleanReason(v.reason),
      ...withObjective(v.objective, v.objectiveOwn),
      ...withBrief(v.brief),
      at: typeof v.at === "string" ? v.at : "",
    });
    if (out.length >= MAX_SCRIPTS - 1) break;
  }
  return out;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Whether a script of that name is already there (any case); `except` is the one being renamed (null: the one in use). */
export function nameTaken(live: LiveScript, saved: readonly SavedScript[], name: string, except?: string | null): boolean {
  if (except !== null && same(live.name, name)) return true;
  return saved.some((s) => s.id !== except && same(s.name, name));
}

const fileAway = (live: LiveScript, id: string, at: string): SavedScript => ({
  id,
  name: live.name,
  ...withRole(live),
  notes: live.notes,
  audience: live.setup.audience,
  reason: live.setup.reason,
  ...withObjective(live.setup.objective, live.setup.objectiveOwn),
  ...withBrief(live.setup.brief),
  at,
});

export type ScriptChange = { ok: true; live: LiveScript; saved: SavedScript[] } | { ok: false; message: string };

export const SCRIPT_PROBLEMS = {
  name: "Give the script a name.",
  taken: "There's already a script with that name.",
  full: `An agent keeps up to ${MAX_SCRIPTS} scripts. Remove one first.`,
  gone: "That script isn't here any more.",
} as const;

/**
 * A new script, put in use at once: blank, or a copy of the one in use. The one in use is filed away as it stands.
 * How the agent's name is said stays.
 */
export function startScript(
  open: LiveScript,
  others: readonly SavedScript[],
  o: { name: unknown; copy: boolean; audience?: unknown; description?: unknown; uses?: unknown; fileId: string; at: string },
): ScriptChange {
  // Each kind of call settled on its role first, so the role being filed keeps the calls it had.
  const { live, saved } = settleUses(open, others);
  const name = cleanScriptName(o.name);
  if (!name) return { ok: false, message: SCRIPT_PROBLEMS.name };
  if (nameTaken(live, saved, name)) return { ok: false, message: SCRIPT_PROBLEMS.taken };
  if (saved.length + 1 >= MAX_SCRIPTS) return { ok: false, message: SCRIPT_PROBLEMS.full };
  // The kinds of call the new role takes leave the roles that had them.
  const takes = cleanUses(o.uses);
  const filed = [fileAway(live, o.fileId, o.at), ...saved].map((s) => without(s, takes));
  return {
    ok: true,
    live: {
      name,
      ...withRole({ description: o.description, uses: takes }),
      notes: o.copy ? live.notes : [],
      // A blank one rings who it was made for (18 Nov 2026, Martin: a script named Cold calls opened as an enquiry call).
      setup: o.copy
        ? live.setup
        : { ...DEFAULT_CALL_SETUP, saidAs: live.setup.saidAs, audience: CALL_AUDIENCES.find((a) => a === o.audience) ?? "enquired" },
    },
    saved: filed,
  };
}

/** A filed script put in use; the one in use takes its place among the filed, newest first. */
export function chooseScript(
  open: LiveScript,
  others: readonly SavedScript[],
  id: unknown,
  o: { fileId: string; at: string },
): ScriptChange {
  const { live, saved } = settleUses(open, others);
  const chosen = saved.find((s) => s.id === id);
  if (!chosen) return { ok: false, message: SCRIPT_PROBLEMS.gone };
  return {
    ok: true,
    live: {
      name: chosen.name,
      ...withRole(chosen),
      notes: chosen.notes,
      setup: {
        saidAs: live.setup.saidAs,
        audience: chosen.audience,
        reason: chosen.reason,
        ...withObjective(chosen.objective, chosen.objectiveOwn),
        ...withBrief(chosen.brief),
      },
    },
    saved: [fileAway(live, o.fileId, o.at), ...saved.filter((s) => s.id !== chosen.id)],
  };
}

/** A script renamed: `id` null is the one in use. */
export function renameScript(live: LiveScript, saved: readonly SavedScript[], id: unknown, rawName: unknown): ScriptChange {
  const name = cleanScriptName(rawName);
  if (!name) return { ok: false, message: SCRIPT_PROBLEMS.name };
  const which = id === null || id === undefined ? null : isScriptId(id) ? id : "";
  if (which !== null && !saved.some((s) => s.id === which)) return { ok: false, message: SCRIPT_PROBLEMS.gone };
  if (nameTaken(live, saved, name, which)) return { ok: false, message: SCRIPT_PROBLEMS.taken };
  if (which === null) return { ok: true, live: { ...live, name }, saved: [...saved] };
  return { ok: true, live, saved: saved.map((s) => (s.id === which ? { ...s, name } : s)) };
}

/** A filed script removed for good. The one in use can't be: choose another first. */
export function forgetScript(live: LiveScript, saved: readonly SavedScript[], id: unknown): ScriptChange {
  if (!saved.some((s) => s.id === id)) return { ok: false, message: SCRIPT_PROBLEMS.gone };
  return { ok: true, live, saved: saved.filter((s) => s.id !== id) };
}

function without<T extends { uses?: CallKind[] }>(s: T, kinds: readonly CallKind[]): T {
  const uses = (s.uses ?? []).filter((k) => !kinds.includes(k));
  const rest = { ...s };
  delete rest.uses;
  return uses.length > 0 ? { ...rest, uses } : rest;
}

/**
 * Every kind of call with exactly one role: a kind two roles hold stays with the first (the open one, then the
 * others in order), and a kind nobody holds goes to the open one. So an agent with one script, as every agent was,
 * uses it for every call. Read through this whenever the book is read, so what is shown is what calls do.
 */
export function settleUses(live: LiveScript, saved: readonly SavedScript[]): { live: LiveScript; saved: SavedScript[] } {
  const taken = new Set<CallKind>();
  const keep = <T extends { uses?: CallKind[] }>(s: T): T => {
    const mine = (s.uses ?? []).filter((k) => !taken.has(k));
    mine.forEach((k) => taken.add(k));
    const bare = without(s, CALL_KINDS);
    return mine.length > 0 ? { ...bare, uses: mine } : bare;
  };
  const first = keep(live);
  const rest = saved.map(keep);
  const spare = CALL_KINDS.filter((k) => !taken.has(k));
  return { live: spare.length > 0 ? { ...first, uses: cleanUses([...(first.uses ?? []), ...spare]) } : first, saved: rest };
}

/**
 * A role's description set, and kinds of call given to it (`id` null is the open one). A kind given to it leaves the
 * role that had it; a kind is never left with no role, so none is taken away here: give it to another role instead.
 */
export function describeScript(
  live: LiveScript,
  saved: readonly SavedScript[],
  id: unknown,
  o: { description?: unknown; uses?: unknown },
): ScriptChange {
  const which = id === null || id === undefined ? null : isScriptId(id) ? id : "";
  if (which !== null && !saved.some((s) => s.id === which)) return { ok: false, message: SCRIPT_PROBLEMS.gone };
  const takes = cleanUses(o.uses);
  const set = <T extends { description?: string; uses?: CallKind[] }>(s: T, mine: boolean): T => {
    if (!mine) return without(s, takes);
    const description = o.description === undefined ? (s.description ?? "") : cleanDescription(o.description);
    const uses = cleanUses([...(s.uses ?? []), ...takes]);
    const bare = { ...without(s, CALL_KINDS) };
    delete bare.description;
    return { ...bare, ...(description ? { description } : {}), ...(uses.length > 0 ? { uses } : {}) };
  };
  const next = settleUses(
    set(live, which === null),
    saved.map((s) => set(s, s.id === which)),
  );
  return { ok: true, ...next };
}

/** Which kind of call this is, for picking its role. */
export const kindOfCall = (c: { inbound?: boolean; asked?: boolean; handed?: boolean }): CallKind =>
  c.inbound ? "inbound" : c.asked ? "asked" : c.handed ? "handed" : "lead";

/**
 * The role a call is given: the one picked for it by name (`id`: a role's id, or "open" for the one open), else the
 * one its kind belongs to, else the open one. Its notes, who it rings, reason, objective and fields; how the agent's
 * name is said stays the agent's.
 */
export function scriptForCall(
  live: LiveScript,
  saved: readonly SavedScript[],
  pick?: { kind?: CallKind; id?: string | null } | null,
): { name: string; notes: CoachNote[]; setup: CallSetup } {
  const book = settleUses(live, saved);
  const open = { name: book.live.name, notes: book.live.notes, setup: book.live.setup };
  if (!pick) return open;
  const kind = pick.kind;
  const picked = pick.id && pick.id !== "open" ? book.saved.find((s) => s.id === pick.id) : null;
  const byKind = !pick.id && kind && !(book.live.uses ?? []).includes(kind) ? book.saved.find((s) => (s.uses ?? []).includes(kind)) : null;
  const s = picked ?? byKind;
  if (!s) return open;
  return {
    name: s.name,
    notes: s.notes,
    setup: {
      saidAs: book.live.setup.saidAs,
      audience: s.audience,
      reason: s.reason,
      ...withObjective(s.objective, s.objectiveOwn),
      ...withBrief(s.brief),
    },
  };
}

/** A role picked for a call, as sent from a browser: a role's id, "open", or nothing. */
export const cleanScriptPick = (raw: unknown): string | null => (raw === "open" || isScriptId(raw) ? raw : null);

/** What a role is used for, in a few words: "New leads · Calls coming in", or that it is only used when picked. */
export const usesWords = (uses: readonly CallKind[]): string =>
  uses.length === 0
    ? "Only when you pick it"
    : uses.length === CALL_KINDS.length
      ? "Every call"
      : uses.map((k) => KIND_WORDS[k].label).join(" · ");

/** Whether a script's name says it is for cold calls, so the form can start on that choice. */
export const namedForColdCalls = (name: string) => /\bcold\b/i.test(name);

/** The scripts as the picker lists them: the one in use first. */
export function scriptLines(live: LiveScript, saved: readonly SavedScript[]): ScriptLine[] {
  const line = (
    id: string | null,
    s: { name: string; notes: readonly CoachNote[]; description?: string; uses?: CallKind[] },
    audience: CallAudience,
  ): ScriptLine => ({
    id,
    name: s.name,
    lines: s.notes.length,
    locked: s.notes.filter((n) => n.locked).length,
    audience,
    description: s.description ?? "",
    uses: s.uses ?? [],
  });
  const book = settleUses(live, saved);
  return [line(null, book.live, book.live.setup.audience), ...book.saved.map((s) => line(s.id, s, s.audience))];
}

/** A script's line in a few words: "6 lines · 2 locked · cold calls". */
export function scriptWords(s: ScriptLine, sales = true): string {
  const parts = [s.lines === 0 ? "Empty" : `${s.lines} line${s.lines === 1 ? "" : "s"}`];
  if (s.locked > 0) parts.push(`${s.locked} locked`);
  if (sales && s.audience === "cold") parts.push("cold calls");
  return parts.join(" · ");
}

export const ROLES_COPY = {
  title: (name: string) => `${name}'s roles`,
  what: (name: string) =>
    `A role is a kind of conversation ${name} has: its own script, reason for the call and objective. Every role is live at once, and each kind of call goes to one role.`,
  open: "Open",
  openNote: "Your chat coaches this role, and a test call plays it.",
  add: "New role",
  namePlaceholder: "e.g. Website enquiries, Cold calls",
  descriptionPlaceholder: "Who it talks to and what about, in a line",
  usedFor: "Used for",
  usesHint: "Tick a kind of call to give it to this role. It leaves the role that had it.",
  held: "To move this one, give it to another role.",
  websiteLeads: "Website leads",
  ringsLeads: (name: string) => `${name} rings new leads from your website by itself, in the role that takes New leads.`,
  othersLeads: (other: string) => `${other} rings new leads from your website now.`,
  takeLeads: (name: string) => `Have ${name} ring them`,
} as const;

export const SCRIPTS_COPY = {
  inUse: "In use",
  use: "Use",
  add: "New script",
  blank: "Start blank",
  copy: "Copy this one",
  note: (name: string) =>
    `${name} uses one script at a time, from the next call. Choosing another keeps this one as it is. Every script keeps the rules no call can change.`,
  namePlaceholder: "e.g. Cold calls, Battery offer",
} as const;
