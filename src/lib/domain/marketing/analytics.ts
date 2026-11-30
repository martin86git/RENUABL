/**
 * Email marketing analytics (29 Nov 2026, Martin: "campaign and email send out open rates, click-through rates, all the
 * typical analytics that you'd expect an email CRM to show you… before launching emails to the database").
 *
 * Pure rules over counts the server reads from design_marketing_sends and design_marketing_clicks: the rates every
 * email tool shows, worked out the same way everywhere, and a health check of the sending against the limits Gmail and
 * Yahoo hold bulk senders to. Opens are a guide: Apple Mail loads every picture on arrival (counted as an open), and
 * many apps load none. Clicks are firmer, but a company's link scanner can click every link the moment an email lands,
 * so clicks within MACHINE_CLICK_SECONDS of sending are counted apart.
 */

/** What a campaign, a sequence step or the whole business has done, as unique people (one each) and totals. */
export interface EmailCounts {
  /** Handed to the email service. */
  sent: number;
  /** Still waiting to go. */
  queued: number;
  /** The email service refused it. */
  failed: number;
  /** Not sent: the contact unsubscribed or bounced before their turn came. */
  skipped: number;
  /** People who opened at least once. */
  opened: number;
  /** Every open, people opening twice counted twice. */
  opens: number;
  /** People who clicked at least once. */
  clicked: number;
  /** Every click. */
  clicks: number;
  /** People whose clicks were all within seconds of sending (a link scanner, most likely). */
  machineClicked: number;
  unsubscribed: number;
  bounced: number;
  /** Marked as spam. */
  complained: number;
}

export const NO_COUNTS: EmailCounts = {
  sent: 0,
  queued: 0,
  failed: 0,
  skipped: 0,
  opened: 0,
  opens: 0,
  clicked: 0,
  clicks: 0,
  machineClicked: 0,
  unsubscribed: 0,
  bounced: 0,
  complained: 0,
};

/** A click this soon after the email went is taken for a link scanner, not a person. */
export const MACHINE_CLICK_SECONDS = 15;

export interface EmailRates {
  /** Sent less bounced: reached an inbox, as far as we can tell (the services don't report delivery itself). */
  delivered: number;
  /** People who clicked, leaving out those only a scanner clicked for. */
  humanClicked: number;
  openRate: number | null;
  clickRate: number | null;
  /** Of those who opened, the share who clicked: how well the email itself worked. */
  clickToOpen: number | null;
  unsubscribeRate: number | null;
  bounceRate: number | null;
  complaintRate: number | null;
}

const share = (part: number, whole: number) => (whole > 0 ? part / whole : null);

/** The rates, each of those delivered (bounces of those sent), as every email tool reports them. */
export function ratesOf(c: EmailCounts): EmailRates {
  const delivered = Math.max(0, c.sent - c.bounced);
  const humanClicked = Math.max(0, c.clicked - c.machineClicked);
  return {
    delivered,
    humanClicked,
    openRate: share(c.opened, delivered),
    clickRate: share(humanClicked, delivered),
    clickToOpen: share(humanClicked, c.opened),
    unsubscribeRate: share(c.unsubscribed, delivered),
    bounceRate: share(c.bounced, c.sent),
    complaintRate: share(c.complained, delivered),
  };
}

export function addCounts(a: EmailCounts, b: EmailCounts): EmailCounts {
  const out = { ...a };
  for (const k of Object.keys(NO_COUNTS) as (keyof EmailCounts)[]) out[k] = a[k] + b[k];
  return out;
}

/** "23.4%", "0.08%" for the small rates that matter (complaints), "--" with nothing to go on. */
export function rateWords(r: number | null): string {
  if (r === null) return "--";
  const p = r * 100;
  if (p > 0 && p < 1) return `${Math.round(p * 100) / 100}%`;
  return `${Math.round(p * 10) / 10}%`;
}

// ---- Health -----------------------------------------------------------------------------------------------------

export type Health = "good" | "watch" | "stop";

export interface HealthCheck {
  key: "bounces" | "complaints" | "unsubscribes" | "opens";
  label: string;
  rate: number | null;
  health: Health;
  /** What it means and what to do, in a line. */
  note: string;
}

/**
 * The limits each rate is held to. Complaints: Gmail and Yahoo ask bulk senders to stay under 0.3% and aim for under
 * 0.1% (their sender rules, Feb 2024). Bounces: over 2% says the list has old or bought addresses; over 5% risks the
 * email service suspending the account. Unsubscribes: under 0.5% is usual; over 1% says the list didn't expect it.
 * Opens: under 10% often means the inbox is putting it in spam or promotions (opens are a guide).
 */
export const HEALTH_LIMITS = {
  complaints: { watch: 0.001, stop: 0.003 },
  bounces: { watch: 0.02, stop: 0.05 },
  unsubscribes: { watch: 0.005, stop: 0.01 },
  opens: { watch: 0.15, stop: 0.08 },
} as const;

/** Fewer than this delivered and a rate says too little to judge on. */
export const HEALTH_FROM = 50;

function above(rate: number | null, limits: { watch: number; stop: number }): Health {
  if (rate === null) return "good";
  return rate >= limits.stop ? "stop" : rate >= limits.watch ? "watch" : "good";
}

/** The sending's health, worst first; nothing until enough has gone to judge. */
export function healthOf(c: EmailCounts): HealthCheck[] {
  const r = ratesOf(c);
  if (r.delivered < HEALTH_FROM) return [];
  const opens: Health =
    r.openRate === null
      ? "good"
      : r.openRate < HEALTH_LIMITS.opens.stop
        ? "stop"
        : r.openRate < HEALTH_LIMITS.opens.watch
          ? "watch"
          : "good";
  const checks: HealthCheck[] = [
    {
      key: "complaints",
      label: "Spam complaints",
      rate: r.complaintRate,
      health: above(r.complaintRate, HEALTH_LIMITS.complaints),
      note:
        above(r.complaintRate, HEALTH_LIMITS.complaints) === "good"
          ? "Under Gmail's 0.1% aim."
          : "Over Gmail's 0.1% aim (0.3% is its limit). Pause and send only to people who asked to hear from you.",
    },
    {
      key: "bounces",
      label: "Bounces",
      rate: r.bounceRate,
      health: above(r.bounceRate, HEALTH_LIMITS.bounces),
      note:
        above(r.bounceRate, HEALTH_LIMITS.bounces) === "good"
          ? "Under 2%: the addresses are good."
          : "Over 2% says old or bought addresses. Clean the list before sending more; over 5% risks the email service stopping you.",
    },
    {
      key: "unsubscribes",
      label: "Unsubscribes",
      rate: r.unsubscribeRate,
      health: above(r.unsubscribeRate, HEALTH_LIMITS.unsubscribes),
      note:
        above(r.unsubscribeRate, HEALTH_LIMITS.unsubscribes) === "good"
          ? "Under 0.5%: the list expected to hear from you."
          : "Higher than usual: the list may not have expected this email, or it went too often.",
    },
    {
      key: "opens",
      label: "Opens",
      rate: r.openRate,
      health: opens,
      note:
        opens === "good"
          ? "Opens are a guide: Apple Mail counts every delivery as an open."
          : "Low opens often mean spam or Promotions. Check a test lands in Gmail's and Outlook's inbox, and the sender's domain is set up.",
    },
  ];
  const rank: Record<Health, number> = { stop: 0, watch: 1, good: 2 };
  return checks.sort((a, b) => rank[a.health] - rank[b.health]);
}

/** The whole sending in a word: the worst of its checks. */
export function overallHealth(checks: HealthCheck[]): Health | null {
  if (!checks.length) return null;
  return checks.some((c) => c.health === "stop") ? "stop" : checks.some((c) => c.health === "watch") ? "watch" : "good";
}

// ---- Over time --------------------------------------------------------------------------------------------------

export interface TimePoint {
  /** The start of the hour or day, as an ISO time. */
  at: string;
  opened: number;
  clicked: number;
}

/**
 * First opens and first clicks after a send, bucketed: by the hour for the first two days (when nearly all of it
 * happens), by the day after that, up to 30 days. Empty buckets are kept so the line doesn't skip.
 */
export function timeline(startedAt: string | null, opens: string[], clicks: string[], now = new Date()): TimePoint[] {
  if (!startedAt) return [];
  const start = Date.parse(startedAt);
  if (Number.isNaN(start)) return [];
  const HOUR = 3_600_000;
  const DAY = 24 * HOUR;
  const startHour = Math.floor(start / HOUR) * HOUR;
  const latest = Math.max(start, ...opens.map(Date.parse), ...clicks.map(Date.parse));
  const end = Math.min(latest, now.getTime(), start + 30 * DAY);
  const byHour = end - start <= 2 * DAY;
  const step = byHour ? HOUR : DAY;
  const first = byHour ? startHour : Math.floor(start / DAY) * DAY;
  const count = Math.max(1, Math.floor((end - first) / step) + 1);
  const points: TimePoint[] = Array.from({ length: count }, (_, i) => ({
    at: new Date(first + i * step).toISOString(),
    opened: 0,
    clicked: 0,
  }));
  const put = (list: string[], key: "opened" | "clicked") => {
    for (const t of list) {
      const i = Math.floor((Date.parse(t) - first) / step);
      if (i >= 0 && i < points.length) points[i][key] += 1;
    }
  };
  put(opens, "opened");
  put(clicks, "clicked");
  return points;
}

/** Each link in an email: how many people clicked it and how often, most clicked first. */
export interface LinkLine {
  index: number;
  url: string;
  people: number;
  clicks: number;
}

export function linkTable(rows: { index: number; url: string; sendId: string }[]): LinkLine[] {
  const by = new Map<number, { url: string; people: Set<string>; clicks: number }>();
  for (const r of rows) {
    const line = by.get(r.index) ?? { url: r.url, people: new Set<string>(), clicks: 0 };
    line.people.add(r.sendId);
    line.clicks += 1;
    by.set(r.index, line);
  }
  return [...by.entries()]
    .map(([index, l]) => ({ index, url: l.url, people: l.people.size, clicks: l.clicks }))
    .sort((a, b) => b.people - a.people || b.clicks - a.clicks || a.index - b.index);
}

/** A link shown short: the site, path and any #part, no "https://" or query (tracking tails live there). */
export function shortLink(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname;
    return `${u.hostname.replace(/^www\./, "")}${path}${u.hash}`.slice(0, 80);
  } catch {
    return url.slice(0, 80);
  }
}

// ---- Recipients as a sheet --------------------------------------------------------------------------------------

export interface RecipientRow {
  email: string;
  name: string;
  company: string | null;
  status: string;
  sentAt: string | null;
  openedAt: string | null;
  opens: number;
  clickedAt: string | null;
  clicks: number;
  unsubscribedAt: string | null;
  bouncedAt: string | null;
  complainedAt: string | null;
}

const cell = (v: string | number | null) => {
  const s = v === null ? "" : String(v);
  // A cell starting with = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Every recipient as a CSV for a spreadsheet, guarded against formulas. */
export function recipientsCsv(rows: RecipientRow[]): string {
  const head = [
    "Email",
    "Name",
    "Company",
    "Status",
    "Sent",
    "Opened",
    "Opens",
    "Clicked",
    "Clicks",
    "Unsubscribed",
    "Bounced",
    "Marked as spam",
  ];
  const lines = rows.map((r) =>
    [
      r.email,
      r.name,
      r.company,
      r.status,
      r.sentAt,
      r.openedAt,
      r.opens,
      r.clickedAt,
      r.clicks,
      r.unsubscribedAt,
      r.bouncedAt,
      r.complainedAt,
    ]
      .map(cell)
      .join(","),
  );
  return [head.join(","), ...lines].join("\n");
}

// ---- What the reports carry ---------------------------------------------------------------------------------

export interface CampaignReportLine {
  id: string;
  name: string;
  subject: string;
  status: string;
  listName: string | null;
  startedAt: string | null;
  counts: EmailCounts;
}

export interface SequenceStepLine {
  step: number;
  subject: string;
  counts: EmailCounts;
}

export interface SequenceReportLine {
  id: string;
  name: string;
  status: string;
  counts: EmailCounts;
  steps: SequenceStepLine[];
}

export interface DayLine {
  day: string;
  sent: number;
  opened: number;
  clicked: number;
}

export interface MarketingOverview {
  days: number;
  totals: EmailCounts;
  daily: DayLine[];
  campaigns: CampaignReportLine[];
  sequences: SequenceReportLine[];
}

export interface CampaignAnalytics {
  counts: EmailCounts;
  timeline: TimePoint[];
  links: LinkLine[];
  /** Everyone it went to, most engaged first (for the table and the spreadsheet). */
  recipients: RecipientRow[];
}
