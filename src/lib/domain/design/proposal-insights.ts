/**
 * What customers do on their proposal and configurator (30 Nov 2026, Martin: "insights that let us know what prospects
 * have been viewing on the proposal, what options they were clicking on most, where they spent the most amount of time,
 * what their scrolling behaviour was like… potential problems, possibly things they're looking for that they can't
 * find", for the business sending it and for RENUABL improving the proposal and the configurator).
 *
 * The customer's page sends a beat every few seconds (`Beat`): time on each part, how far down, the system on show,
 * what they pressed, taps on things that do nothing, and big scrolls back up. No words they type, no keystrokes and
 * no address of theirs are ever sent. Visits add up (`mergeBeat`); the insights are read from them by rule, no AI.
 */
import { BLOCKS } from "./blocks";

export const INSIGHT_PAGES = ["proposal", "configure", "order"] as const;
export type InsightPage = (typeof INSIGHT_PAGES)[number];
export type Device = "phone" | "computer";
/** What a tap that did nothing landed on, kept for RENUABL's view without any words from the page. */
export const TAP_KINDS = ["picture", "figure", "heading", "text"] as const;
export type TapKind = (typeof TAP_KINDS)[number];

export interface DeadTap {
  block: string;
  /** The words tapped, up to `INSIGHT_LIMITS.what` (the business sees these; RENUABL's view never does). */
  what: string;
  kind: TapKind;
  /** Tapped again and again in a second or so: a sign of being stuck. */
  rage?: boolean;
}

/** One beat from the page: what happened since the last one. */
export interface Beat {
  visit: string;
  page: InsightPage;
  device: Device;
  /** Seconds the page was in view and in use. */
  active: number;
  /** Seconds each part of the page was the one being read. */
  blocks: Record<string, number>;
  /** Times a part came back into view after they had moved on from it. */
  returns: Record<string, number>;
  /** How far down they have been, 0 to 100. */
  scroll: number;
  /** Seconds each system was the one on show. */
  options: Record<string, number>;
  /** Presses: a system chosen ("pick:<key>"), liked ("like:<key>"), a configurator step ("cfg-<step>"). */
  picks: Record<string, number>;
  taps: DeadTap[];
  /** Big scrolls back up the page. */
  ups: number;
  /** The parts this page shows, in its order (so "never reached" is only ever a part that was there). */
  shown: string[];
}

/** One visit, as kept: the beats added up. */
export interface Visit extends Omit<Beat, "taps"> {
  startedAt: string;
  lastAt: string;
  taps: DeadTap[];
}

export const INSIGHT_LIMITS = {
  /** Most seconds a beat may carry (beats go every 15 s, and as the page is left). */
  beatSeconds: 120,
  keys: 40,
  taps: 10,
  /** Taps kept on a visit. */
  visitTaps: 40,
  what: 50,
  /** Visits kept for one proposal link: a guard, not a limit anyone reaches by reading. */
  visits: 300,
  /** The page sends a beat this often while in view. */
  beatMs: 15_000,
} as const;

const KEY = /^[a-z0-9:-]{1,48}$/;
const VISIT = /^[a-z0-9]{8,32}$/;
const num = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);

function cleanMap(raw: unknown, max: number): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>).slice(0, INSIGHT_LIMITS.keys)) {
    if (!KEY.test(k)) continue;
    const n = num(v, max);
    if (n > 0) out[k] = n;
  }
  return out;
}

/** The words of a tap, plain and short. Long runs of digits (a phone or reference) are left out. */
export function cleanWhat(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\b\d{6,}\b/g, "…")
    .replace(/\S+@\S+/g, "…")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, INSIGHT_LIMITS.what);
}

const cleanList = (raw: unknown): string[] =>
  [...new Set((Array.isArray(raw) ? raw : []).filter((k): k is string => typeof k === "string" && KEY.test(k)))].slice(
    0,
    INSIGHT_LIMITS.keys,
  );

function cleanTap(t: unknown): DeadTap {
  const x = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
  const kind = TAP_KINDS.find((k) => k === x.kind) ?? "text";
  const block = typeof x.block === "string" && KEY.test(x.block) ? x.block : "page";
  return { block, what: cleanWhat(x.what), kind, ...(x.rage === true ? { rage: true } : {}) };
}

/** A beat as the page sent it, checked; null when it isn't one. */
export function cleanBeat(raw: unknown): Beat | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.visit !== "string" || !VISIT.test(o.visit)) return null;
  const page = INSIGHT_PAGES.find((p) => p === o.page);
  if (!page) return null;
  const s = INSIGHT_LIMITS.beatSeconds;
  const taps = (Array.isArray(o.taps) ? o.taps : []).slice(0, INSIGHT_LIMITS.taps).map(cleanTap);
  return {
    visit: o.visit,
    page,
    device: o.device === "phone" ? "phone" : "computer",
    active: num(o.active, s),
    blocks: cleanMap(o.blocks, s),
    returns: cleanMap(o.returns, 50),
    scroll: num(o.scroll, 100),
    options: cleanMap(o.options, s),
    picks: cleanMap(o.picks, 50),
    taps,
    ups: num(o.ups, 50),
    shown: cleanList(o.shown),
  };
}

const addMaps = (a: Record<string, number>, b: Record<string, number>) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = (out[k] ?? 0) + v;
  return out;
};

/** A beat added to its visit (or starting one). */
export function mergeBeat(visit: Visit | null, beat: Beat, now: string): Visit {
  if (!visit) return { ...beat, startedAt: now, lastAt: now };
  return {
    ...visit,
    device: beat.device,
    lastAt: now,
    active: visit.active + beat.active,
    blocks: addMaps(visit.blocks, beat.blocks),
    returns: addMaps(visit.returns, beat.returns),
    scroll: Math.max(visit.scroll, beat.scroll),
    options: addMaps(visit.options, beat.options),
    picks: addMaps(visit.picks, beat.picks),
    taps: [...visit.taps, ...beat.taps].slice(-INSIGHT_LIMITS.visitTaps),
    ups: visit.ups + beat.ups,
    shown: beat.shown.length ? beat.shown : visit.shown,
  };
}

/** A kept visit read back from the database, whatever is in it. */
export function readVisit(raw: unknown): Visit | null {
  const beat = cleanBeat(raw);
  if (!beat) return null;
  const o = raw as Record<string, unknown>;
  const day = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);
  const startedAt = day(o.startedAt);
  const lastAt = day(o.lastAt);
  if (!startedAt || !lastAt) return null;
  // A visit carries more than a beat's limits: read its totals without the per-beat caps.
  const big = (m: unknown) => cleanMap(m, 1_000_000);
  return {
    ...beat,
    active: num(o.active, 1_000_000),
    blocks: big(o.blocks),
    returns: big(o.returns),
    options: big(o.options),
    picks: big(o.picks),
    ups: num(o.ups, 100_000),
    taps: (Array.isArray(o.taps) ? o.taps : []).slice(-INSIGHT_LIMITS.visitTaps).map(cleanTap),
    startedAt,
    lastAt,
  };
}

/** "45s", "3m", "1h 10m". */
export function timeWords(seconds: number): string {
  const s = Math.round(seconds);
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** The configurator's steps, as its pads are titled. */
export const CONFIG_STEPS: Record<string, string> = {
  "cfg-size": "Size",
  "cfg-panels": "Panels",
  "cfg-inverter": "Inverter",
  "cfg-battery": "Battery",
  "cfg-add-ons": "Add-ons",
  "cfg-installation": "Installation",
  "cfg-price": "Price",
};

/** A part of the page in words: the business's own heading where it gave one, else ours. */
export function partName(id: string, headings: Record<string, string> = {}): string {
  if (CONFIG_STEPS[id]) return `Configurator · ${CONFIG_STEPS[id]}`;
  if (headings[id]) return headings[id];
  const b = BLOCKS.find((x) => x.id === id);
  if (!b) return id === "page" ? "The page" : id;
  return b.heading || b.name;
}

export type SignalTone = "good" | "watch" | "act";
export interface Signal {
  tone: SignalTone;
  text: string;
}

export interface ProposalInsights {
  visits: number;
  days: number;
  seconds: number;
  firstAt: string | null;
  lastAt: string | null;
  devices: Device[];
  configured: boolean;
  /** The furthest down any visit went, 0 to 100. */
  scroll: number;
  parts: { id: string; name: string; seconds: number; share: number; returns: number }[];
  notReached: string[];
  options: { key: string; name: string; seconds: number; picks: number; liked: boolean }[];
  steps: { id: string; name: string; picks: number }[];
  taps: { what: string; part: string; count: number; rage: boolean }[];
  signals: Signal[];
}

const melbDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
const PRICE_PARTS = ["price", "payment", "cfg-price"];

/**
 * The business's view of one proposal: where the time went, the systems and steps they pressed, what they never
 * reached, taps that did nothing, and what it may mean. `options` are the systems on offer by key.
 */
export function proposalInsights(
  visits: readonly Visit[],
  ctx: { headings?: Record<string, string>; options?: { key: string; name: string }[]; firstName?: string },
): ProposalInsights {
  const who = ctx.firstName?.trim() || "They";
  const name = (id: string) => partName(id, ctx.headings);
  const seconds = visits.reduce((n, v) => n + v.active, 0);
  const blocks = visits.reduce<Record<string, number>>((m, v) => addMaps(m, v.blocks), {});
  const returns = visits.reduce<Record<string, number>>((m, v) => addMaps(m, v.returns), {});
  const optionSecs = visits.reduce<Record<string, number>>((m, v) => addMaps(m, v.options), {});
  const picks = visits.reduce<Record<string, number>>((m, v) => addMaps(m, v.picks), {});
  const inParts = Object.values(blocks).reduce((a, b) => a + b, 0) || 1;
  const parts = Object.entries(blocks)
    .map(([id, s]) => ({ id, name: name(id), seconds: s, share: s / inParts, returns: returns[id] ?? 0 }))
    .sort((a, b) => b.seconds - a.seconds);
  const proposalVisits = visits.filter((v) => v.page === "proposal");
  const seen = new Set(proposalVisits.flatMap((v) => Object.keys(v.blocks)));
  // The parts the page showed, in its order, from the latest visit that said.
  const order = [...proposalVisits].reverse().find((v) => v.shown.length)?.shown ?? [];
  const notReached = order.filter((id) => !seen.has(id)).map(name);
  const options = (ctx.options ?? [])
    .map((o) => ({
      key: o.key,
      name: o.name,
      seconds: optionSecs[o.key] ?? 0,
      picks: picks[`pick:${o.key}`] ?? 0,
      liked: (picks[`like:${o.key}`] ?? 0) > 0,
    }))
    .filter((o) => o.seconds || o.picks || o.liked)
    .sort((a, b) => b.seconds + b.picks * 30 - (a.seconds + a.picks * 30));
  const steps = Object.keys(CONFIG_STEPS)
    .map((id) => ({ id, name: CONFIG_STEPS[id], picks: picks[id] ?? 0 }))
    .filter((s) => s.picks > 0)
    .sort((a, b) => b.picks - a.picks);
  const tapMap = new Map<string, { what: string; part: string; count: number; rage: boolean }>();
  for (const t of visits.flatMap((v) => v.taps)) {
    const what = t.what || (t.kind === "picture" ? "a picture" : "the page");
    const key = `${t.block}|${what}`;
    const now = tapMap.get(key) ?? { what, part: name(t.block), count: 0, rage: false };
    now.count++;
    now.rage ||= Boolean(t.rage);
    tapMap.set(key, now);
  }
  const taps = [...tapMap.values()].sort((a, b) => Number(b.rage) - Number(a.rage) || b.count - a.count).slice(0, 6);
  const days = new Set(visits.map((v) => melbDay(v.startedAt))).size;
  const devices = [...new Set(visits.map((v) => v.device))];
  const sorted = [...visits].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const scroll = Math.max(0, ...proposalVisits.map((v) => v.scroll));

  const signals: Signal[] = [];
  if (visits.length) {
    if (seconds < 45) signals.push({ tone: "act", text: `${who} only glanced at it (${timeWords(seconds)} in all).` });
    if (days >= 2) signals.push({ tone: "good", text: `Came back on ${days} different days: still weighing it up.` });
    else if (visits.length >= 3) signals.push({ tone: "good", text: `Opened it ${visits.length} times.` });
    if (devices.length > 1) signals.push({ tone: "good", text: "Opened on a phone and a computer: they may be showing someone at home." });
    const price = PRICE_PARTS.reduce((n, id) => n + (blocks[id] ?? 0), 0);
    const priceBack = PRICE_PARTS.reduce((n, id) => n + (returns[id] ?? 0), 0);
    if (price >= 60 && (priceBack >= 2 || price / inParts >= 0.3))
      signals.push({
        tone: "watch",
        text: `Spent ${timeWords(price)} on the price${priceBack ? ` and went back to it ${priceBack} time${priceBack === 1 ? "" : "s"}` : ""}. Price may be the question: a call about payment options could help.`,
      });
    if ((blocks.terms ?? 0) >= 60)
      signals.push({ tone: "good", text: `Read the terms for ${timeWords(blocks.terms)}: they may be close to deciding.` });
    if ((blocks.roof ?? 0) >= 60) signals.push({ tone: "good", text: `Looked closely at their roof layout (${timeWords(blocks.roof)}).` });
    if ((blocks.warranty ?? 0) >= 45)
      signals.push({ tone: "watch", text: "Spent a while on the warranty: worth saying what it covers on a call." });
    if (order.includes("price") && !seen.has("price"))
      signals.push({ tone: "act", text: `${who === "They" ? "They" : who} never scrolled as far as the price.` });
    else if (proposalVisits.length && scroll < 40) signals.push({ tone: "act", text: "Left before halfway down the proposal." });
    const top = options[0];
    if (options.length > 1 && top && (top.seconds >= 30 || top.picks >= 2))
      signals.push({ tone: "good", text: `Most interested in ${top.name}.` });
    const battery = picks["cfg-battery"] ?? 0;
    if (battery >= 4) signals.push({ tone: "good", text: `Tried the battery ${battery} ways in the configurator.` });
    const ups = visits.reduce((n, v) => n + v.ups, 0);
    if (ups >= 4) signals.push({ tone: "watch", text: `Scrolled back up ${ups} times: they may have been looking for something.` });
    const stuck = taps.find((t) => t.rage || t.count >= 2);
    if (stuck)
      signals.push({
        tone: "act",
        text: `Tapped "${stuck.what}" ${stuck.count} time${stuck.count === 1 ? "" : "s"}, which does nothing: they may have wanted more there.`,
      });
  }
  const rank: Record<SignalTone, number> = { act: 0, watch: 1, good: 2 };
  signals.sort((a, b) => rank[a.tone] - rank[b.tone]);

  return {
    visits: visits.length,
    days,
    seconds,
    firstAt: sorted[0]?.startedAt ?? null,
    lastAt: sorted.length ? sorted.reduce((a, v) => (v.lastAt > a ? v.lastAt : a), sorted[0].lastAt) : null,
    devices,
    configured: visits.some((v) => v.page === "configure"),
    scroll,
    parts: parts.slice(0, 8),
    notReached,
    options,
    steps,
    taps,
    signals,
  };
}

/** What RENUABL sees across every business: no words from any page, no link, no business named. */
export interface PlatformInsights {
  visits: number;
  proposals: number;
  medianSeconds: number;
  phoneShare: number;
  configureShare: number;
  /** Share of proposal visits reaching 25, 50, 75 and 100% of the page. */
  depth: { at: number; share: number }[];
  parts: { id: string; name: string; reach: number; avgSeconds: number; returns: number }[];
  taps: { part: string; kind: TapKind; count: number; rage: number }[];
  steps: { id: string; name: string; share: number; avgPicks: number }[];
  watch: string[];
}

/** Visits from every business's proposals (each with its proposal's link hashed to tell them apart). */
export function platformInsights(rows: readonly (Visit & { proposal: string })[]): PlatformInsights {
  const visits = rows.filter((v) => v.active > 0);
  const prop = visits.filter((v) => v.page === "proposal");
  const conf = visits.filter((v) => v.page === "configure");
  const secs = [...visits.map((v) => v.active)].sort((a, b) => a - b);
  const medianSeconds = secs.length ? secs[Math.floor(secs.length / 2)] : 0;
  const share = (n: number, of: number) => (of ? n / of : 0);
  const ids = [...BLOCKS.map((b) => b.id as string), ...Object.keys(CONFIG_STEPS)];
  const parts = ids
    .map((id) => {
      const pool = id.startsWith("cfg-") ? conf : prop;
      const reached = pool.filter((v) => (v.blocks[id] ?? 0) > 0);
      return {
        id,
        name: partName(id),
        reach: share(reached.length, pool.length),
        avgSeconds: reached.length ? reached.reduce((n, v) => n + v.blocks[id], 0) / reached.length : 0,
        returns: reached.length ? reached.reduce((n, v) => n + (v.returns[id] ?? 0), 0) / reached.length : 0,
      };
    })
    .filter((p) => p.reach > 0);
  const tapMap = new Map<string, { part: string; kind: TapKind; count: number; rage: number }>();
  for (const t of visits.flatMap((v) => v.taps)) {
    const key = `${t.block}|${t.kind}`;
    const now = tapMap.get(key) ?? { part: partName(t.block), kind: t.kind, count: 0, rage: 0 };
    now.count++;
    if (t.rage) now.rage++;
    tapMap.set(key, now);
  }
  const taps = [...tapMap.values()].sort((a, b) => b.count - a.count).slice(0, 10);
  const steps = Object.keys(CONFIG_STEPS).map((id) => {
    const used = conf.filter((v) => (v.picks[id] ?? 0) > 0);
    return {
      id,
      name: CONFIG_STEPS[id],
      share: share(used.length, conf.length),
      avgPicks: used.length ? used.reduce((n, v) => n + v.picks[id], 0) / used.length : 0,
    };
  });
  const watch: string[] = [];
  const price = parts.find((p) => p.id === "price");
  if (price && prop.length >= 10 && price.reach < 0.6)
    watch.push(`Only ${Math.round(price.reach * 100)}% of visits reach the price: think about bringing it higher.`);
  for (const p of parts.filter((x) => x.returns >= 1.5 && x.avgSeconds >= 30).slice(0, 3))
    watch.push(`${p.name}: people keep going back to it (${p.returns.toFixed(1)} times a visit). It may be unclear.`);
  for (const t of taps.filter((x) => x.count >= 5).slice(0, 3))
    watch.push(`${t.count} taps on a ${t.kind} in ${t.part} that does nothing: people expect it to open or explain more.`);
  for (const s of steps.filter((x) => conf.length >= 10 && x.share < 0.1 && x.id !== "cfg-price"))
    watch.push(`Hardly anyone uses the configurator's ${s.name} step (${Math.round(s.share * 100)}%).`);
  return {
    visits: visits.length,
    proposals: new Set(visits.map((v) => v.proposal)).size,
    medianSeconds,
    phoneShare: share(visits.filter((v) => v.device === "phone").length, visits.length),
    configureShare: share(new Set(conf.map((v) => v.proposal)).size, new Set(visits.map((v) => v.proposal)).size),
    depth: [25, 50, 75, 100].map((at) => ({ at, share: share(prop.filter((v) => v.scroll >= at - 2).length, prop.length) })),
    parts,
    taps,
    steps,
    watch,
  };
}

/** A visit goes on the deal's timeline once it has had this many seconds of use (a glance in passing doesn't). */
export const VISIT_LINE_FROM = 15;

const PAGE_WORDS: Record<InsightPage, string> = {
  proposal: "viewed their proposal",
  configure: "tried the configurator",
  order: "looked at the order page",
};

/**
 * One visit in a line for the deal's timeline (30 Nov 2026, Martin: "add this into a timeline event in the deal"):
 * which page, on what, for how long, where the time went, how far down, the systems on show and pressed, and taps
 * on things that do nothing. Read by rule; null while the visit is under `VISIT_LINE_FROM` seconds of use.
 */
export function visitLine(
  v: Visit,
  ctx: { headings?: Record<string, string>; options?: readonly { key: string; name: string }[] } = {},
): string | null {
  if (v.active < VISIT_LINE_FROM) return null;
  const optionName = (key: string) => ctx.options?.find((o) => o.key === key)?.name ?? null;
  const bits = [`The customer ${PAGE_WORDS[v.page]} on a ${v.device} for ${timeWords(v.active)}`];

  const top = Object.entries(v.blocks)
    .filter(([id]) => !id.startsWith("cfg-"))
    .sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 10) {
    const back = v.returns[top[0]] ?? 0;
    bits.push(`most time on ${partName(top[0], ctx.headings)} (${timeWords(top[1])}${back ? `, back ${back}×` : ""})`);
  }
  if (v.page !== "configure" && v.scroll > 0) bits.push(v.scroll >= 95 ? "read to the end" : `read ${v.scroll}% of the way down`);

  const shown = Object.entries(v.options)
    .map(([key, s]) => ({ name: optionName(key), s }))
    .filter((o): o is { name: string; s: number } => Boolean(o.name))
    .sort((a, b) => b.s - a.s);
  if (shown.length > 1) bits.push(`looked at ${shown[0].name} most`);
  const pressed = (prefix: string) =>
    Object.keys(v.picks)
      .filter((k) => k.startsWith(prefix))
      .map((k) => optionName(k.slice(prefix.length)))
      .filter((n): n is string => Boolean(n));
  const picked = pressed("pick:");
  if (picked.length) bits.push(`picked ${picked.join(", ")}`);
  const liked = pressed("like:");
  if (liked.length) bits.push(`liked ${liked.join(", ")}`);

  const steps = Object.keys(CONFIG_STEPS)
    .filter((id) => (v.picks[id] ?? 0) > 0)
    .sort((a, b) => v.picks[b] - v.picks[a])
    .slice(0, 3)
    .map((id) => `${CONFIG_STEPS[id]} ${v.picks[id]}×`);
  if (steps.length) bits.push(`pressed ${steps.join(", ")}`);
  if (v.ups >= 2) bits.push(`scrolled back up ${v.ups} times`);

  const tap = v.taps.find((t) => t.rage) ?? v.taps[0];
  if (tap?.what) bits.push(`tapped "${tap.what}"${tap.rage ? " again and again" : ""} (nothing happens there)`);
  return `${bits.join(" · ")}.`;
}
