/**
 * Server only. RENUABL's own website analytics (domain/site-analytics.ts): one row an event in `site_events`, made by this
 * file, and the summaries staff read on /admin/analytics. No IP address, no cookie, no name or email: a random visitor
 * id, a session id, where the session came from, the device kind and the country Vercel reads from the request.
 * Staff only: this reads every visit, so nothing here is reached by a business or a visitor.
 */
import { LAUNCH_MARKET, todayInMarket } from "@/lib/domain/market";
import { FUNNELS, fillDays, funnelCounts, rangeDays, type CleanBatch, type RangeKey } from "@/lib/domain/site-analytics";
import { query } from "./db";

const TZ = LAUNCH_MARKET.timeZone;

let made: Promise<void> | null = null;
function ensureTable() {
  made ??= query(`
    create table if not exists site_events (
      id bigserial primary key,
      at timestamptz not null,
      visitor text not null,
      session text not null,
      kind text not null,
      name text not null,
      path text not null,
      target text,
      source text not null,
      medium text not null,
      campaign text,
      referrer text,
      device text not null,
      country text,
      region text
    );
    create index if not exists site_events_at on site_events (at);
    create index if not exists site_events_session on site_events (session, at);
  `)
    .then(() => undefined)
    .catch((e) => {
      made = null;
      throw e;
    });
  return made;
}

/** Keeps a batch from one browser. */
export async function keepEvents(batch: CleanBatch, where: { country: string | null; region: string | null }) {
  await ensureTable();
  const cols = 13;
  const values: unknown[] = [];
  const rows = batch.events.map((e, i) => {
    values.push(
      new Date(e.at),
      batch.visitor,
      batch.session,
      e.kind,
      e.name,
      e.path,
      e.target,
      batch.attribution.source,
      batch.attribution.medium,
      batch.attribution.campaign,
      batch.attribution.referrer,
      batch.device,
      where.country,
    );
    const base = i * cols;
    return `(${Array.from({ length: cols }, (_, j) => `$${base + j + 1}`).join(",")}, $${batch.events.length * cols + 1})`;
  });
  values.push(where.region);
  await query(
    `insert into site_events (at, visitor, session, kind, name, path, target, source, medium, campaign, referrer, device, country, region)
     values ${rows.join(",")}`,
    values,
  );
}

export interface Row {
  label: string;
  sub?: string | null;
  count: number;
  visitors?: number;
  extra?: number;
}

export interface SiteSummary {
  range: RangeKey;
  live: number;
  totals: {
    visitors: number;
    newVisitors: number;
    sessions: number;
    pageViews: number;
    pagesPerSession: number;
    bounceRate: number;
    avgSeconds: number;
  };
  days: { day: string; visitors: number; sessions: number; pageViews: number }[];
  pages: Row[];
  landing: Row[];
  sources: (Row & { signups: number; demos: number })[];
  campaigns: Row[];
  referrers: Row[];
  devices: Row[];
  countries: Row[];
  clicks: Row[];
  sections: Row[];
  events: Row[];
  funnels: { key: string; title: string; steps: { label: string; count: number }[] }[];
  recent: {
    session: string;
    started: string;
    seconds: number;
    source: string;
    medium: string;
    device: string;
    country: string | null;
    pages: number;
    path: string[];
    actions: string[];
  }[];
}

/** The range's own rows: the market's days, today included. */
const IN_RANGE = `(at at time zone '${TZ}')::date > ((now() at time zone '${TZ}')::date - $1::int)`;

const n = (v: unknown) => Number(v ?? 0);

export async function siteSummary(range: RangeKey): Promise<SiteSummary> {
  await ensureTable();
  const days = rangeDays(range);
  const p = [days];
  const [
    totals,
    newer,
    byDay,
    pages,
    landing,
    sources,
    campaigns,
    referrers,
    devices,
    countries,
    clicks,
    sections,
    events,
    live,
    reached,
    recent,
  ] = await Promise.all([
    query<{ visitors: string; sessions: string; views: string; bounces: string; seconds: string }>(
      `with s as (
           select session, count(*) filter (where kind = 'page') as views,
                  count(*) filter (where kind in ('click','event')) as acts,
                  extract(epoch from max(at) - min(at)) as secs
           from site_events where ${IN_RANGE} group by session)
         select (select count(distinct visitor) from site_events where ${IN_RANGE}) as visitors,
                count(*) as sessions, coalesce(sum(views),0) as views,
                count(*) filter (where views <= 1 and acts = 0) as bounces,
                coalesce(avg(secs),0) as seconds
         from s`,
      p,
    ),
    query<{ c: string }>(
      `select count(*) as c from (select visitor, min(at) as first from site_events group by visitor) v
         where (first at time zone '${TZ}')::date > ((now() at time zone '${TZ}')::date - $1::int)`,
      p,
    ),
    query<{ day: string; visitors: string; sessions: string; views: string }>(
      `select to_char((at at time zone '${TZ}')::date, 'YYYY-MM-DD') as day, count(distinct visitor) as visitors,
                count(distinct session) as sessions, count(*) filter (where kind = 'page') as views
         from site_events where ${IN_RANGE} group by 1 order by 1`,
      p,
    ),
    query<{ label: string; c: string; v: string }>(
      `select path as label, count(*) as c, count(distinct visitor) as v from site_events
         where ${IN_RANGE} and kind = 'page' group by path order by c desc limit 20`,
      p,
    ),
    query<{ label: string; c: string; b: string }>(
      `with s as (select distinct on (session) session, path from site_events
                    where ${IN_RANGE} and kind = 'page' order by session, at),
              v as (select session, count(*) filter (where kind = 'page') as views,
                           count(*) filter (where kind in ('click','event')) as acts
                    from site_events where ${IN_RANGE} group by session)
         select s.path as label, count(*) as c, count(*) filter (where v.views <= 1 and v.acts = 0) as b
         from s join v using (session) group by s.path order by c desc limit 12`,
      p,
    ),
    query<{ source: string; medium: string; c: string; v: string; signups: string; demos: string }>(
      `with s as (select session, min(source) as source, min(medium) as medium, min(visitor) as visitor,
                           bool_or(kind = 'event' and name = 'signup-start') as su,
                           bool_or(kind = 'event' and name = 'demo-sent') as dm
                    from site_events where ${IN_RANGE} group by session)
         select source, medium, count(*) as c, count(distinct visitor) as v,
                count(*) filter (where su) as signups, count(*) filter (where dm) as demos
         from s group by source, medium order by c desc limit 20`,
      p,
    ),
    query<{ label: string; sub: string; c: string }>(
      `select campaign as label, min(source) || ' / ' || min(medium) as sub, count(distinct session) as c from site_events
         where ${IN_RANGE} and campaign is not null group by campaign order by c desc limit 15`,
      p,
    ),
    query<{ label: string; c: string }>(
      `select referrer as label, count(distinct session) as c from site_events
         where ${IN_RANGE} and referrer is not null group by referrer order by c desc limit 15`,
      p,
    ),
    query<{ label: string; c: string }>(
      `select device as label, count(distinct session) as c from site_events where ${IN_RANGE} group by device order by c desc`,
      p,
    ),
    query<{ label: string; c: string }>(
      `select coalesce(country, 'Unknown') as label, count(distinct session) as c from site_events
         where ${IN_RANGE} group by 1 order by c desc limit 12`,
      p,
    ),
    query<{ label: string; sub: string | null; c: string; s: string }>(
      `select name as label, target as sub, count(*) as c, count(distinct session) as s from site_events
         where ${IN_RANGE} and kind = 'click' group by name, target order by c desc limit 30`,
      p,
    ),
    query<{ label: string; sub: string; s: string }>(
      `select name as label, path as sub, count(distinct session) as s from site_events
         where ${IN_RANGE} and kind = 'view' group by name, path order by s desc limit 30`,
      p,
    ),
    query<{ label: string; c: string; s: string }>(
      `select name as label, count(*) as c, count(distinct session) as s from site_events
         where ${IN_RANGE} and kind = 'event' group by name order by s desc`,
      p,
    ),
    query<{ c: string }>(`select count(distinct visitor) as c from site_events where at > now() - interval '5 minutes'`),
    query<{ session: string; pages: string[]; events: string[] }>(
      `select session, array_agg(distinct path) filter (where kind = 'page') as pages,
                array_agg(distinct name) filter (where kind = 'event') as events
         from site_events where ${IN_RANGE} group by session`,
      p,
    ),
    query<{
      session: string;
      started: Date;
      secs: string;
      source: string;
      medium: string;
      device: string;
      country: string | null;
      pages: string;
      path: string[];
      actions: string[] | null;
    }>(
      `select session, min(at) as started, extract(epoch from max(at) - min(at)) as secs, min(source) as source,
                min(medium) as medium, min(device) as device, min(country) as country,
                count(*) filter (where kind = 'page') as pages,
                (array_agg(path order by at) filter (where kind = 'page'))[1:8] as path,
                (array_agg(name order by at)
                   filter (where kind in ('click','event')))[1:8] as actions
         from site_events where at > now() - interval '7 days' group by session order by max(at) desc limit 25`,
    ),
  ]);

  const t = totals[0];
  const sessions = n(t?.sessions);
  const views = n(t?.views);
  const sets = reached.map((r) => ({ pages: new Set(r.pages ?? []), events: new Set(r.events ?? []) }));

  return {
    range,
    live: n(live[0]?.c),
    totals: {
      visitors: n(t?.visitors),
      newVisitors: n(newer[0]?.c),
      sessions,
      pageViews: views,
      pagesPerSession: sessions ? views / sessions : 0,
      bounceRate: sessions ? n(t?.bounces) / sessions : 0,
      avgSeconds: n(t?.seconds),
    },
    days: fillDays(
      byDay.map((d) => ({ day: d.day, visitors: n(d.visitors), sessions: n(d.sessions), pageViews: n(d.views) })),
      todayInMarket(),
      days,
      (day) => ({ day, visitors: 0, sessions: 0, pageViews: 0 }),
    ),
    pages: pages.map((r) => ({ label: r.label, count: n(r.c), visitors: n(r.v) })),
    landing: landing.map((r) => ({ label: r.label, count: n(r.c), extra: n(r.b) })),
    sources: sources.map((r) => ({
      label: r.source,
      sub: r.medium,
      count: n(r.c),
      visitors: n(r.v),
      signups: n(r.signups),
      demos: n(r.demos),
    })),
    campaigns: campaigns.map((r) => ({ label: r.label, sub: r.sub, count: n(r.c) })),
    referrers: referrers.map((r) => ({ label: r.label, count: n(r.c) })),
    devices: devices.map((r) => ({ label: r.label, count: n(r.c) })),
    countries: countries.map((r) => ({ label: r.label, count: n(r.c) })),
    clicks: clicks.map((r) => ({ label: r.label, sub: r.sub, count: n(r.c), visitors: n(r.s) })),
    sections: sections.map((r) => ({ label: r.label, sub: r.sub, count: n(r.s) })),
    events: events.map((r) => ({ label: r.label, count: n(r.c), visitors: n(r.s) })),
    funnels: FUNNELS.map((f) => {
      const counts = funnelCounts(f.steps, sets);
      return { key: f.key, title: f.title, steps: f.steps.map((s, i) => ({ label: s.label, count: counts[i] })) };
    }),
    recent: recent.map((r) => ({
      session: r.session,
      started: new Date(r.started).toISOString(),
      seconds: n(r.secs),
      source: r.source,
      medium: r.medium,
      device: r.device,
      country: r.country,
      pages: n(r.pages),
      path: r.path ?? [],
      actions: r.actions ?? [],
    })),
  };
}
