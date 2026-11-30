import Link from "next/link";
import clsx from "clsx";
import { AnalyticsOffSwitch } from "@/components/admin/analytics-off";
import { Building2, ChartLine, LifeBuoy, Mail, UserRoundSearch } from "lucide-react";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/domain/format";
import { LAUNCH_MARKET } from "@/lib/domain/market";
import { RANGES, durationWords, eventLabel, percent, rangeOf, type RangeKey } from "@/lib/domain/site-analytics";
import { dbConfigured } from "@/lib/server/db";
import { siteSummary, type Row, type SiteSummary } from "@/lib/server/site-analytics-repo";

const num = (n: number) => Math.round(n).toLocaleString("en-AU");

// RENUABL Business's own card (design-shell's `ui.card`, written out: a client module's constants can't be read here).
const CARD = "rounded-lg bg-surface shadow-[var(--shadow-soft)] ring-1 ring-line";

/** A figure tile, as RENUABL admin's. */
function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className={clsx(CARD, "px-4 py-3")}>
      <p className="text-[12px] text-muted">{label}</p>
      <p className="mt-1 text-[26px] font-semibold leading-none tabular-nums text-ink">{value}</p>
      <p className="mt-1.5 min-h-4 truncate text-[12px] text-muted">{note ?? ""}</p>
    </div>
  );
}

/** A card with its heading, as RENUABL Business's pages have them. */
function Panel({ className, title, children }: { className?: string; title?: ReactNode; children: ReactNode }) {
  return (
    <section className={clsx(CARD, "overflow-hidden", className)}>
      {title && <h2 className="border-b border-line px-5 py-3 text-[13px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>}
      {children}
    </section>
  );
}

/** RENUABL admin's tabs, the analytics lit: the others go back to its page (renuabl-hq.tsx). */
const ADMIN_TABS = [
  { label: "Enquiries", href: "/design/hq?tab=enquiries", Icon: UserRoundSearch },
  { label: "Support tickets", href: "/design/hq?tab=tickets", Icon: LifeBuoy },
  { label: "Emails", href: "/design/hq?tab=emails", Icon: Mail },
  { label: "Businesses", href: "/design/hq?tab=businesses", Icon: Building2 },
];

/** The page's head: inside RENUABL Business it is RENUABL admin's, with its tabs; on /admin its own title. */
function Head({ inBusiness, line, action }: { inBusiness: boolean; line: ReactNode; action?: ReactNode }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-xl font-semibold leading-tight tracking-[-0.02em] text-ink">
          {inBusiness ? "RENUABL admin" : "Website analytics"}
        </h1>
        {action}
      </div>
      <p className="mt-1 text-sm text-ink-2">{line}</p>
      {inBusiness && (
        <nav aria-label="RENUABL admin" className="mt-5 flex flex-wrap gap-1.5">
          {ADMIN_TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 text-sm font-medium text-ink-2 ring-1 ring-inset ring-line hover:text-ink"
            >
              <t.Icon className="size-4" aria-hidden /> {t.label}
            </Link>
          ))}
          <span
            aria-current="page"
            className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-3.5 text-sm font-medium text-primary-ink ring-1 ring-inset ring-primary"
          >
            <ChartLine className="size-4" aria-hidden /> Website analytics
          </span>
        </nav>
      )}
    </>
  );
}

/** Inside RENUABL Business the page takes RENUABL admin's room and dark look (data-admin-skin, globals.css). */
function Frame({ inBusiness, children }: { inBusiness: boolean; children: ReactNode }) {
  return inBusiness ? (
    <div className="mx-auto w-full max-w-6xl" data-admin-skin>
      {children}
    </div>
  ) : (
    <>{children}</>
  );
}

/** Sessions a day as one series of bars, each with its figures on hover. */
function DayBars({ days }: { days: SiteSummary["days"] }) {
  if (!days.length) return <p className="px-5 py-6 text-[13px] text-muted">No visits in this range yet.</p>;
  const most = Math.max(1, ...days.map((d) => d.sessions));
  return (
    <div className="px-5 py-4">
      <div className="flex h-40 items-end gap-[2px]" role="img" aria-label="Sessions each day">
        {days.map((d) => (
          <div key={d.day} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[4px] bg-primary/80 group-hover:bg-primary"
              style={{ height: `${Math.max(2, (d.sessions / most) * 100)}%` }}
            />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11.5px] text-canvas group-hover:block">
              {formatDate(d.day, { weekday: "short", day: "numeric", month: "short" })}: {d.sessions} sessions · {d.visitors} visitors ·{" "}
              {d.pageViews} page views
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted">
        <span>{formatDate(days[0].day, { day: "numeric", month: "short" })}</span>
        <span>Most in a day: {most} sessions</span>
        <span>{formatDate(days[days.length - 1].day, { day: "numeric", month: "short" })}</span>
      </div>
    </div>
  );
}

function Table({
  rows,
  head,
  cols,
  empty = "Nothing yet.",
}: {
  rows: Row[];
  head: string[];
  cols: ((r: Row) => string)[];
  empty?: string;
}) {
  if (!rows.length) return <p className="px-5 py-5 text-[13px] text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left text-[11.5px] text-muted">
            {head.map((h, i) => (
              <th key={h} className={clsx("px-5 py-2 font-normal", i > 0 && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, j) => (
            <tr key={`${r.label}-${r.sub ?? ""}-${j}`}>
              <td className="max-w-[22rem] px-5 py-2">
                <span className="block truncate">{r.label}</span>
                {r.sub && <span className="block truncate text-[11.5px] text-muted">{r.sub}</span>}
              </td>
              {cols.map((c, i) => (
                <td key={i} className="px-5 py-2 text-right tabular-nums">
                  {c(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Funnel({ title, steps }: { title: string; steps: { label: string; count: number }[] }) {
  const top = steps[0]?.count ?? 0;
  return (
    <Panel title={title}>
      <ol className="space-y-3 px-5 py-4">
        {steps.map((s, i) => (
          <li key={s.label}>
            <div className="flex justify-between text-[13px]">
              <span>
                {i + 1}. {s.label}
              </span>
              <span className="tabular-nums">
                {num(s.count)} <span className="text-muted">· {percent(s.count, top)}</span>
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-surface-2">
              <div className="h-2 rounded-full bg-primary" style={{ width: top ? `${(s.count / top) * 100}%` : "0%" }} />
            </div>
          </li>
        ))}
      </ol>
      <p className="px-5 pb-4 text-[11.5px] text-muted">A session counts at a step only if it reached every step before it.</p>
    </Panel>
  );
}

/**
 * renuabl.com.au's own website analytics, for staff: drawn on /admin/analytics and inside RENUABL Business at
 * /design/analytics (30 Nov 2026, Martin: open it as a page like any other). The caller checks it is staff.
 */
export async function SiteAnalyticsView({ range: asked, base }: { range?: string | string[]; base: string }) {
  const inBusiness = base.startsWith("/design");
  if (!dbConfigured())
    return (
      <Frame inBusiness={inBusiness}>
        <Head inBusiness={inBusiness} line="Connect the database (DATABASE_URL) first." />
      </Frame>
    );
  const range: RangeKey = rangeOf(asked);
  let s: SiteSummary;
  try {
    s = await siteSummary(range);
  } catch (e) {
    console.error("site summary", e instanceof Error ? e.message : e);
    return (
      <Frame inBusiness={inBusiness}>
        <Head inBusiness={inBusiness} line="The analytics couldn't be read just now. Try again shortly." />
      </Frame>
    );
  }
  const t = s.totals;

  return (
    <Frame inBusiness={inBusiness}>
      <Head
        inBusiness={inBusiness}
        line={
          <>
            renuabl.com.au · {s.live} on the site now
            {inBusiness ? null : (
              <>
                {" "}
                ·{" "}
                <Link href="/design/analytics" className="underline underline-offset-4">
                  Open in RENUABL Business
                </Link>{" "}
                ·{" "}
                <Link href="/admin" className="underline underline-offset-4">
                  Staff page
                </Link>
              </>
            )}
          </>
        }
        action={<AnalyticsOffSwitch />}
      />
      <nav className="mb-4 mt-4 flex flex-wrap gap-1 rounded-full bg-surface-2 p-1 sm:inline-flex" aria-label="Range">
        {(Object.keys(RANGES) as RangeKey[]).map((k) => (
          <Link
            key={k}
            href={`${base}?range=${k}`}
            className={clsx(
              "rounded-full px-3 py-1 text-[12.5px] font-medium",
              k === range ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-ink-2 hover:text-ink",
            )}
          >
            {RANGES[k]}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Visitors" value={num(t.visitors)} note={`${num(t.newVisitors)} new`} />
        <Stat label="Sessions" value={num(t.sessions)} />
        <Stat label="Page views" value={num(t.pageViews)} />
        <Stat label="Pages a session" value={t.pagesPerSession.toFixed(1)} />
        <Stat label="Bounce rate" value={percent(t.bounceRate, 1)} note="one page, nothing pressed" />
        <Stat label="Time on site" value={durationWords(t.avgSeconds)} note="average a session" />
      </div>

      <Panel className="mt-6" title="Sessions each day">
        <DayBars days={s.days} />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {s.funnels.map((f) => (
          <Funnel key={f.key} title={f.title} steps={f.steps} />
        ))}
      </div>

      <Panel className="mt-6" title="Key actions">
        <Table
          rows={s.events.map((r) => ({ ...r, label: eventLabel(r.label) }))}
          head={["Action", "Times", "Sessions", "Of sessions"]}
          cols={[(r) => num(r.count), (r) => num(r.visitors ?? 0), (r) => percent(r.visitors ?? 0, t.sessions)]}
          empty="No actions yet: demo requests, sign-ups and the like show here."
        />
      </Panel>

      <Panel className="mt-6" title="Where sessions came from">
        <Table
          rows={s.sources}
          head={["Source / medium", "Sessions", "Visitors", "Sign-ups started", "Demo requests"]}
          cols={[
            (r) => num(r.count),
            (r) => num(r.visitors ?? 0),
            (r) => num((r as SiteSummary["sources"][number]).signups),
            (r) => num((r as SiteSummary["sources"][number]).demos),
          ]}
        />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Campaigns (utm_campaign)">
          <Table rows={s.campaigns} head={["Campaign", "Sessions"]} cols={[(r) => num(r.count)]} empty="No tagged campaigns yet." />
        </Panel>
        <Panel title="Referring sites">
          <Table rows={s.referrers} head={["Site", "Sessions"]} cols={[(r) => num(r.count)]} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Pages">
          <Table rows={s.pages} head={["Page", "Views", "Visitors"]} cols={[(r) => num(r.count), (r) => num(r.visitors ?? 0)]} />
        </Panel>
        <Panel title="Landing pages">
          <Table
            rows={s.landing}
            head={["First page", "Sessions", "Bounced"]}
            cols={[(r) => num(r.count), (r) => percent(r.extra ?? 0, r.count)]}
          />
        </Panel>
      </div>

      <Panel className="mt-6" title="What people pressed">
        <Table
          rows={s.clicks}
          head={["Link or button · where it goes", "Presses", "Sessions"]}
          cols={[(r) => num(r.count), (r) => num(r.visitors ?? 0)]}
        />
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="How far down they scrolled">
          <Table rows={s.sections} head={["Section · page", "Sessions"]} cols={[(r) => num(r.count)]} empty="No sections seen yet." />
        </Panel>
        <div className="grid gap-6">
          <Panel title="Devices">
            <Table
              rows={s.devices}
              head={["Device", "Sessions", "Share"]}
              cols={[(r) => num(r.count), (r) => percent(r.count, t.sessions)]}
            />
          </Panel>
          <Panel title="Countries">
            <Table rows={s.countries} head={["Country", "Sessions"]} cols={[(r) => num(r.count)]} />
          </Panel>
        </div>
      </div>

      <Panel className="mt-6" title="Latest sessions · last 7 days">
        {s.recent.length === 0 ? (
          <p className="px-5 py-5 text-[13px] text-muted">No sessions yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {s.recent.map((r) => (
              <li key={r.session} className="px-5 py-3 text-[13px]">
                <p>
                  <span className="font-medium">
                    {new Intl.DateTimeFormat("en-AU", {
                      timeZone: LAUNCH_MARKET.timeZone,
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    }).format(new Date(r.started))}
                  </span>{" "}
                  · {r.source} / {r.medium} · {r.device}
                  {r.country ? ` · ${r.country}` : ""} · {r.pages} {r.pages === 1 ? "page" : "pages"} · {durationWords(r.seconds)}
                </p>
                {r.path.length > 0 && <p className="truncate text-muted">Pages: {r.path.join(" → ")}</p>}
                {r.actions.length > 0 && <p className="truncate text-muted">Pressed: {r.actions.map(eventLabel).join(" · ")}</p>}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <p className="mt-6 text-[12px] text-muted">
        RENUABL&apos;s own count, kept in our database: no cookies, no IP addresses, robots and staff browsers left out. Visitors are
        browsers, so one person on a phone and a computer counts twice. Ad blockers can stop it, so it reads a little under the truth.
      </p>
    </Frame>
  );
}
