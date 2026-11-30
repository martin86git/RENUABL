/**
 * RENUABL's own website analytics, for staff on /admin/analytics (29 Nov 2026, Martin: "see people that visit
 * renuabl.com.au… what they're clicking on, whether they're clicking on book a demo, whether they're looking at the
 * pricing, how many people have initiated starting to check out, to sign up… the traffic for sessions… the session
 * sources"). First party: the browser sends events to our own database, nothing goes to another company. No cookies, no
 * IP address kept: a random visitor id in the browser's storage and a session that ends after 30 minutes idle.
 *
 * Pure and tested. What may be recorded, how a session's source is read, and the funnels.
 */

/** A visit ends after this long with nothing happening. */
export const SESSION_IDLE_MINUTES = 30;

/** Public pages counted. Never a private page (sign-in links, record keys, proposals, the app). */
const PAGES = [
  "/business",
  "/homeowners",
  "/learn",
  "/start",
  "/battery",
  "/quote",
  "/book-a-call",
  "/partners",
  "/privacy",
  "/terms",
  "/contact",
  "/offer-terms",
  "/marketplace",
  "/get-started",
];

export function analyticsPath(pathname: string): boolean {
  if (pathname === "/") return true;
  return PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Where a named event may come from besides the public pages: back from Stripe after signing up. */
const EVENT_PAGES = ["/design/welcome"];

/** The actions that matter, by name. Anything else a page names is kept as it is, if it reads as a name. */
export const KEY_EVENTS = {
  "demo-open": "Opened Request a demo",
  "demo-sent": "Sent a demo request",
  "try-demo": "Started the self-serve demo",
  "pricing-view": "Saw the pricing",
  "signup-start": "Pressed Make my account on Get started",
  "account-made": "Made a RENUABL Business account",
  "checkout-open": "Sent to Stripe checkout",
  "signup-done": "Signed up (back from Stripe)",
  "enterprise-sent": "Sent an Enterprise enquiry",
  "quote-lead": "Left details on /quote",
} as const;
export type KeyEvent = keyof typeof KEY_EVENTS;

export const EVENT_KINDS = ["page", "click", "view", "event"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export interface Attribution {
  source: string;
  medium: string;
  campaign: string | null;
  referrer: string | null;
}

export interface CleanEvent {
  kind: EventKind;
  name: string;
  path: string;
  target: string | null;
  at: number;
}

export interface CleanBatch {
  visitor: string;
  session: string;
  attribution: Attribution;
  device: "mobile" | "tablet" | "desktop";
  events: CleanEvent[];
}

const ID = /^[A-Za-z0-9_-]{8,40}$/;
const MAX_EVENTS = 40;

const text = (v: unknown, max: number): string =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max)
    : "";

/** A tag from the address bar: lower case letters, digits and - _ . only. */
export function tag(v: unknown, max = 60): string | null {
  const t = text(v, max * 2)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max);
  return t || null;
}

/** A path with no query, no fragment and nothing that looks like a token (a long run of letters and digits). */
export function cleanPath(v: unknown): string | null {
  const raw = text(v, 300).split(/[?#]/)[0] ?? "";
  if (!raw.startsWith("/")) return null;
  const path = raw
    .split("/")
    .map((part) => (/[A-Za-z0-9]{20,}/.test(part) ? ":id" : part))
    .join("/")
    .replace(/\/+$/, "");
  return path || "/";
}

/** Where a click goes, said safely: a path on our own site, a host elsewhere, or tel / mail. */
export function cleanTarget(v: unknown, ownHosts: readonly string[]): string | null {
  const raw = text(v, 400);
  if (!raw) return null;
  if (raw.startsWith("tel:")) return "phone";
  if (raw.startsWith("mailto:")) return "email";
  if (raw.startsWith("#")) return tag(raw.slice(1)) ? `#${tag(raw.slice(1))}` : null;
  try {
    const u = new URL(raw, "https://www.renuabl.com.au");
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.replace(/^www\./, "");
    if (ownHosts.includes(host)) {
      const p = cleanPath(u.pathname);
      if (!p) return null;
      return u.hash && tag(u.hash.slice(1)) ? `${p}#${tag(u.hash.slice(1))}` : p;
    }
    return host;
  } catch {
    return null;
  }
}

export function referrerHost(v: unknown): string | null {
  const raw = text(v, 400);
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.hostname.replace(/^www\./, "").toLowerCase() || null;
  } catch {
    return null;
  }
}

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|brave)\./;
const SOCIAL: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|m\.facebook\.com|l\.facebook\.com|lm\.facebook\.com)$/, "facebook"],
  [/(^|\.)(instagram\.com|l\.instagram\.com)$/, "instagram"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)reddit\.com$/, "reddit"],
];
const MAIL = /(^|\.)(mail\.google\.com|outlook\.live\.com|outlook\.office\.com|outlook\.office365\.com|mail\.yahoo\.com)$/;

/**
 * A session's source and medium, as Google Analytics reads them: the address's utm tags first, then an ad click's id
 * (Google's gclid, Meta's fbclid), then where they came from, else direct. Our own site as the referrer is direct.
 */
export function attributionOf(
  input: {
    utmSource?: unknown;
    utmMedium?: unknown;
    utmCampaign?: unknown;
    gclid?: unknown;
    fbclid?: unknown;
    msclkid?: unknown;
    referrer?: unknown;
  },
  ownHosts: readonly string[],
): Attribution {
  const ref = referrerHost(input.referrer);
  const referrer = ref && !ownHosts.includes(ref) ? ref : null;
  const campaign = tag(input.utmCampaign, 80);
  const utmSource = tag(input.utmSource);
  if (utmSource) return { source: utmSource, medium: tag(input.utmMedium) ?? "(not set)", campaign, referrer };
  if (text(input.gclid, 200) || text(input.msclkid, 200))
    return { source: text(input.gclid, 200) ? "google" : "bing", medium: "cpc", campaign, referrer };
  if (text(input.fbclid, 200)) {
    const social = referrer ? SOCIAL.find(([re]) => re.test(referrer))?.[1] : null;
    return { source: social ?? "facebook", medium: "paid-social", campaign, referrer };
  }
  if (!referrer) return { source: "(direct)", medium: "(none)", campaign, referrer: null };
  if (SEARCH.test(referrer)) return { source: referrer.match(SEARCH)![2], medium: "organic", campaign, referrer };
  const social = SOCIAL.find(([re]) => re.test(referrer))?.[1];
  if (social) return { source: social, medium: "social", campaign, referrer };
  if (MAIL.test(referrer)) return { source: referrer, medium: "email", campaign, referrer };
  return { source: referrer, medium: "referral", campaign, referrer };
}

export function deviceOf(width: unknown, userAgent: string): CleanBatch["device"] {
  if (/iPad|Tablet/i.test(userAgent)) return "tablet";
  if (/Mobi|iPhone|Android/i.test(userAgent)) return "mobile";
  const w = typeof width === "number" ? width : 0;
  if (w > 0 && w < 768) return "mobile";
  if (w >= 768 && w < 1024 && /Macintosh/.test(userAgent) && /Safari/.test(userAgent)) return "tablet";
  return "desktop";
}

const BOT =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|quora link|whatsapp|vercel|curl|wget|python|axios|node-fetch|go-http|java\/|playwright|puppeteer|phantom|monitor|uptime/i;

/** Robots, link previews and test browsers (ours included) aren't people. */
export function isBot(userAgent: string): boolean {
  return !userAgent || BOT.test(userAgent);
}

/**
 * What the browser sent, made safe to keep, or null to drop it whole. Page views only from the public pages; a named
 * event also from the page Stripe sends people back to. The time is the browser's, kept within the last day.
 */
export function cleanBatch(body: unknown, userAgent: string, ownHosts: readonly string[], now = Date.now()): CleanBatch | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const visitor = typeof b.v === "string" && ID.test(b.v) ? b.v : null;
  const session = typeof b.s === "string" && ID.test(b.s) ? b.s : null;
  if (!visitor || !session || isBot(userAgent)) return null;
  const a = (b.a && typeof b.a === "object" ? b.a : {}) as Record<string, unknown>;
  const attribution = attributionOf(
    {
      utmSource: a.utm_source,
      utmMedium: a.utm_medium,
      utmCampaign: a.utm_campaign,
      gclid: a.gclid,
      fbclid: a.fbclid,
      msclkid: a.msclkid,
      referrer: a.referrer,
    },
    ownHosts,
  );
  const events: CleanEvent[] = [];
  for (const raw of Array.isArray(b.e) ? b.e.slice(0, MAX_EVENTS) : []) {
    if (!raw || typeof raw !== "object") continue;
    const e = raw as Record<string, unknown>;
    const kind = EVENT_KINDS.find((k) => k === e.k);
    const path = cleanPath(e.p);
    if (!kind || !path) continue;
    const allowed = analyticsPath(path) || (kind === "event" && EVENT_PAGES.includes(path));
    if (!allowed) continue;
    const at = typeof e.t === "number" && e.t <= now + 60_000 && e.t >= now - 86_400_000 ? Math.round(e.t) : now;
    let name: string;
    if (kind === "page") name = path;
    else if (kind === "click") name = text(e.n, 80);
    else name = tag(e.n, 60) ?? "";
    if (!name) continue;
    events.push({ kind, name, path, target: kind === "click" ? cleanTarget(e.h, ownHosts) : null, at });
  }
  if (!events.length) return null;
  return { visitor, session, attribution, device: deviceOf(b.w, userAgent), events };
}

/** The ranges staff look at. */
export const RANGES = { today: "Today", "7d": "Last 7 days", "30d": "Last 30 days", "90d": "Last 90 days" } as const;
export type RangeKey = keyof typeof RANGES;

export function rangeOf(v: unknown): RangeKey {
  return typeof v === "string" && v in RANGES ? (v as RangeKey) : "30d";
}

/** How many of the market's days a range covers, today included. */
export function rangeDays(r: RangeKey): number {
  return r === "today" ? 1 : r === "7d" ? 7 : r === "30d" ? 30 : 90;
}

/** The funnels, each a run of steps a session reaches in any order (a step counts only if every step before it did). */
export interface FunnelStep {
  label: string;
  /** A page path the session viewed, or a named event it sent. */
  page?: string;
  event?: string;
}

export const FUNNELS: { key: string; title: string; steps: FunnelStep[] }[] = [
  {
    key: "signup",
    title: "Signing up",
    steps: [
      { label: "Visited the front page", page: "/" },
      { label: "Saw the pricing", event: "pricing-view" },
      { label: "Opened Get started", page: "/get-started" },
      { label: "Pressed Make my account", event: "signup-start" },
      { label: "Made an account", event: "account-made" },
      { label: "Sent to Stripe checkout", event: "checkout-open" },
      { label: "Signed up", event: "signup-done" },
    ],
  },
  {
    key: "demo",
    title: "Asking for a demo",
    steps: [
      { label: "Visited the front page", page: "/" },
      { label: "Opened Request a demo", event: "demo-open" },
      { label: "Sent the request", event: "demo-sent" },
    ],
  },
];

/** Each step's sessions, given which steps every session reached (a set of step indexes per session). */
export function funnelCounts(steps: FunnelStep[], sessions: { pages: Set<string>; events: Set<string> }[]): number[] {
  const counts = steps.map(() => 0);
  for (const s of sessions) {
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      const hit = st.page ? s.pages.has(st.page) : st.event ? s.events.has(st.event) : false;
      if (!hit) break;
      counts[i]++;
    }
  }
  return counts;
}

/** A share as a whole percent, or a dash when there's nothing to divide by. */
export function percent(part: number, whole: number): string {
  if (!whole) return "–";
  const p = (part / whole) * 100;
  return `${p < 10 && p > 0 ? p.toFixed(1) : Math.round(p)}%`;
}

/** A length of time in words: "45s", "3m 20s". */
export function durationWords(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function eventLabel(name: string): string {
  return (KEY_EVENTS as Record<string, string>)[name] ?? name;
}

/** The range's every day, oldest first, days with no visits as zeros (so the chart has no holes). */
export function fillDays<T extends { day: string }>(rows: T[], today: string, days: number, zero: (day: string) => T): T[] {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const end = new Date(`${today}T00:00:00Z`).getTime();
  const out: T[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(end - i * 86_400_000).toISOString().slice(0, 10);
    out.push(byDay.get(day) ?? zero(day));
  }
  return out;
}
