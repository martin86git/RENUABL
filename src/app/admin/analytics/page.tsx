import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import clsx from "clsx";
import { AnalyticsOffSwitch } from "@/components/admin/analytics-off";
import { PageHeader, Panel } from "@/components/installer/bits";
import { formatDate } from "@/lib/domain/format";
import { LAUNCH_MARKET } from "@/lib/domain/market";
import { RANGES, durationWords, eventLabel, percent, rangeOf, type RangeKey } from "@/lib/domain/site-analytics";
import { currentSession } from "@/lib/server/accounts";
import { staffBehind } from "@/lib/server/design-staff-view";
import { dbConfigured } from "@/lib/server/db";
import { siteSummary, type Row, type SiteSummary } from "@/lib/server/site-analytics-repo";

export const metadata = { title: "Website analytics" };

const num = (n: number) => Math.round(n).toLocaleString("en-AU");

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-4 py-3">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="mt-1 text-[24px] font-medium tabular-nums tracking-tight">{value}</p>
      {note && <p className="text-[11.5px] text-muted">{note}</p>}
    </div>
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

export default async function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  await connection();
  // Staff signed in on /admin, or into RENUABL Business with a staff email (Settings → Website analytics).
  const session = await currentSession();
  const staff = session?.role === "staff" || Boolean(await staffBehind().catch(() => null));
  if (!staff) redirect("/login?as=partner&next=/admin/analytics");
  if (!dbConfigured()) return <PageHeader title="Website analytics" subtitle="Connect the database (DATABASE_URL) first." />;
  const range: RangeKey = rangeOf((await searchParams).range);
  let s: SiteSummary;
  try {
    s = await siteSummary(range);
  } catch (e) {
    console.error("site summary", e instanceof Error ? e.message : e);
    return <PageHeader title="Website analytics" subtitle="The analytics couldn't be read just now. Try again shortly." />;
  }
  const t = s.totals;

  return (
    <>
      <PageHeader
        title="Website analytics"
        subtitle={
          <>
            renuabl.com.au · {s.live} on the site now ·{" "}
            <Link href="/design/settings" className="underline underline-offset-4">
              Back to RENUABL Business
            </Link>{" "}
            ·{" "}
            <Link href="/admin" className="underline underline-offset-4">
              Staff page
            </Link>
          </>
        }
        action={<AnalyticsOffSwitch />}
      />
      <nav className="mb-5 flex flex-wrap gap-1.5" aria-label="Range">
        {(Object.keys(RANGES) as RangeKey[]).map((k) => (
          <Link
            key={k}
            href={`/admin/analytics?range=${k}`}
            className={clsx(
              "rounded-full px-3.5 py-1.5 text-[13px]",
              k === range ? "bg-primary text-primary-ink" : "bg-surface text-ink ring-1 ring-line hover:ring-ink/40",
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
    </>
  );
}
