"use client";

import { AlertTriangle, CheckCircle2, Download, ExternalLink, Loader2, OctagonAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/components/ui/primitives";
import {
  HEALTH_FROM,
  healthOf,
  overallHealth,
  rateWords,
  ratesOf,
  shortLink,
  type CampaignAnalytics,
  type EmailCounts,
  type Health,
  type MarketingOverview,
  type RecipientRow,
  type TimePoint,
} from "@/lib/domain/marketing/analytics";
import { campaignCsvUrl, loadCampaignReport, loadMarketingReport } from "@/lib/services/marketing";

const box = "rounded-2xl bg-surface p-5 shadow-[var(--shadow-soft)]";
const n = (v: number) => v.toLocaleString("en-AU");
const people = (v: number) => `${n(v)} ${v === 1 ? "person" : "people"}`;
const MEL = "Australia/Melbourne";
const dayWords = (iso: string) => new Date(iso).toLocaleDateString("en-AU", { timeZone: MEL, day: "numeric", month: "short" });
const timeWords = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", { timeZone: MEL, weekday: "short", day: "numeric", month: "short", hour: "numeric" });
/** "Sat 11 am": a day and an hour, short enough for the axis. */
const hourTick = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", { timeZone: MEL, weekday: "short", hour: "numeric" }).replace(",", "");
const whenWords = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-AU", { timeZone: MEL, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "--";

/** The series colours, in the reference palette's fixed order (as the Usage page uses it). */
const SERIES = { sent: "#2a78d6", opened: "#eb6834", clicked: "#1baf7a" } as const;

// ---- Rates --------------------------------------------------------------------------------------------------------

/** The eight figures every email tool shows, each with what it is out of. */
export function RateTiles({ counts }: { counts: EmailCounts }) {
  const r = ratesOf(counts);
  const tiles: { label: string; value: string; note: string; tip: string }[] = [
    {
      label: "Sent",
      value: n(counts.sent),
      note: counts.queued ? `${n(counts.queued)} still to go` : counts.failed ? `${n(counts.failed)} failed` : "emails",
      tip: "Handed to the email service.",
    },
    { label: "Delivered", value: n(r.delivered), note: "sent less bounced", tip: "Sent less those that bounced back." },
    {
      label: "Open rate",
      value: rateWords(r.openRate),
      note: `${people(counts.opened)} · ${n(counts.opens)} opens`,
      tip: "People who opened, of those delivered. A guide: Apple Mail counts every delivery as an open.",
    },
    {
      label: "Click rate",
      value: rateWords(r.clickRate),
      note: `${people(r.humanClicked)} · ${n(counts.clicks)} clicks`,
      tip: "People who clicked a link, of those delivered. Clicks within seconds of sending (link scanners) are left out.",
    },
    {
      label: "Click-to-open",
      value: rateWords(r.clickToOpen),
      note: "of those who opened",
      tip: "Of the people who opened, the share who clicked: how well the email itself worked.",
    },
    { label: "Unsubscribed", value: rateWords(r.unsubscribeRate), note: people(counts.unsubscribed), tip: "Of those delivered." },
    {
      label: "Bounced",
      value: rateWords(r.bounceRate),
      note: `${n(counts.bounced)} ${counts.bounced === 1 ? "address" : "addresses"}`,
      tip: "Of those sent.",
    },
    {
      label: "Marked as spam",
      value: rateWords(r.complaintRate),
      note: people(counts.complained),
      tip: "Of those delivered. Gmail asks bulk senders to stay under 0.1%.",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className={box} title={t.tip}>
          <p className="text-[12px] text-muted">{t.label}</p>
          <p className="mt-1 font-mono text-[22px] tabular-nums">{t.value}</p>
          <p className="truncate text-[12px] text-muted">{t.note}</p>
        </div>
      ))}
      {counts.machineClicked > 0 && (
        <p className="col-span-full text-[12px] text-muted">
          {n(counts.machineClicked)} {counts.machineClicked === 1 ? "person's clicks" : "people's clicks"} came within seconds of sending,
          most likely a company&apos;s link scanner, and aren&apos;t counted in the click rate.
        </p>
      )}
    </div>
  );
}

const HEALTH_LOOK: Record<Health, { ring: string; icon: typeof CheckCircle2; text: string; word: string }> = {
  good: { ring: "ring-positive/30", icon: CheckCircle2, text: "text-positive", word: "Healthy" },
  watch: { ring: "ring-warning/40", icon: AlertTriangle, text: "text-warning", word: "Keep an eye on it" },
  stop: { ring: "ring-danger/40", icon: OctagonAlert, text: "text-danger", word: "Fix before sending more" },
};

/** How the sending is going against the limits inboxes hold bulk senders to; says so plainly until there's enough to judge. */
export function HealthCard({ counts, title = "Sending health" }: { counts: EmailCounts; title?: string }) {
  const checks = healthOf(counts);
  const overall = overallHealth(checks);
  if (!overall)
    return (
      <div className={box}>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <p className="mt-1 text-[13px] text-muted">
          Shown once {n(HEALTH_FROM)} emails have been delivered: fewer than that says too little about bounces and complaints. Send the
          first campaign to a small list you know well, then check here before sending to the whole database.
        </p>
      </div>
    );
  const look = HEALTH_LOOK[overall];
  const Icon = look.icon;
  return (
    <div className={cn(box, "ring-1", look.ring)}>
      <div className="flex items-center gap-2">
        <Icon className={cn("size-5", look.text)} aria-hidden />
        <h2 className="flex-1 text-[15px] font-semibold">{title}</h2>
        <span className={cn("text-[13px] font-medium", look.text)}>{look.word}</span>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {checks.map((c) => {
          const l = HEALTH_LOOK[c.health];
          const CIcon = l.icon;
          return (
            <li key={c.key} className="flex items-start gap-3 py-2.5 text-[13px]">
              <CIcon className={cn("mt-0.5 size-4 flex-none", l.text)} aria-hidden />
              <span className="w-32 flex-none font-medium">{c.label}</span>
              <span className="w-16 flex-none font-mono tabular-nums">{rateWords(c.rate)}</span>
              <span className="text-ink-2">{c.note}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---- A line chart with a hover crosshair -------------------------------------------------------------------------

interface Series {
  key: string;
  label: string;
  colour: string;
  values: number[];
}

/**
 * One axis, people on it; a crosshair and a tooltip on hover; a legend for the series. Drawn at the width it really has
 * (measured), so the type stays its size however wide the page. `bars` draws each point as a group of bars (a day's
 * sending, which happens at once), else lines (how opens and clicks build over hours).
 */
function LineChart({
  labels,
  ticks = labels,
  series,
  label,
  bars = false,
}: {
  labels: string[];
  /** Shorter words for the axis; the tooltip says the whole of `labels`. */
  ticks?: string[];
  series: Series[];
  label: string;
  bars?: boolean;
}) {
  const [at, setAt] = useState<number | null>(null);
  const [W, setW] = useState(720);
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 220;
  const PAD = { l: 40, r: 10, t: 10, b: 24 };
  const most = Math.max(1, ...series.flatMap((s) => s.values));
  const top = niceTop(most);
  const count = labels.length;
  const inner = W - PAD.l - PAD.r;
  const slot = inner / Math.max(1, count);
  const x = (i: number) => (bars ? PAD.l + slot * (i + 0.5) : PAD.l + (count <= 1 ? inner / 2 : (i / (count - 1)) * inner));
  const y = (v: number) => PAD.t + (1 - v / top) * (H - PAD.t - PAD.b);
  const tickRoom = Math.max(...ticks.map((t) => t.length), 4) * 7 + 18;
  const every = Math.max(1, Math.ceil(count / Math.max(2, Math.floor(inner / tickRoom))));
  const barW = Math.max(2, Math.min(14, (slot - 4) / series.length - 2));
  return (
    <figure className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-[12px] text-ink-2" aria-hidden>
        {series.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className={cn("rounded-full", bars ? "size-2.5 rounded-[3px]" : "h-0.5 w-4")} style={{ background: s.colour }} />
            {s.label}
          </span>
        ))}
      </div>
      <div ref={holder} className="relative">
        <svg
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          className="block max-w-full"
          role="img"
          aria-label={label}
          onMouseLeave={() => setAt(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - r.left;
            const i = bars ? Math.floor((px - PAD.l) / slot) : count <= 1 ? 0 : Math.round(((px - PAD.l) / inner) * (count - 1));
            setAt(Math.max(0, Math.min(count - 1, i)));
          }}
        >
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(top * f)} y2={y(top * f)} stroke="var(--line)" strokeWidth={1} />
              <text x={PAD.l - 6} y={y(top * f) + 3} textAnchor="end" fontSize={11} fill="var(--muted)">
                {n(Math.round(top * f))}
              </text>
            </g>
          ))}
          {ticks.map((l, i) =>
            i % every === 0 ? (
              <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize={11} fill="var(--muted)">
                {l}
              </text>
            ) : null,
          )}
          {at !== null &&
            (bars ? (
              <rect x={PAD.l + slot * at} y={PAD.t} width={slot} height={H - PAD.t - PAD.b} fill="var(--line)" opacity={0.45} />
            ) : (
              <line x1={x(at)} x2={x(at)} y1={PAD.t} y2={H - PAD.b} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
            ))}
          {bars
            ? labels.map((_, i) =>
                series.map((s, k) => {
                  const v = s.values[i];
                  if (!v) return null;
                  const left = x(i) - (series.length * (barW + 2)) / 2 + k * (barW + 2) + 1;
                  const h = Math.max(1, y(0) - y(v));
                  return (
                    <rect key={`${i}-${s.key}`} x={left} y={y(0) - h} width={barW} height={h} rx={Math.min(3, barW / 2)} fill={s.colour} />
                  );
                }),
              )
            : series.map((s) => (
                <g key={s.key}>
                  <polyline
                    points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
                    fill="none"
                    stroke={s.colour}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  {at !== null && <circle cx={x(at)} cy={y(s.values[at])} r={4} fill={s.colour} stroke="var(--surface)" strokeWidth={2} />}
                </g>
              ))}
        </svg>
        {at !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg bg-surface p-3 text-xs shadow-lg ring-1 ring-line"
            style={x(at) > W * 0.6 ? { right: W - x(at) + 12 } : { left: x(at) + 12 }}
          >
            <p className="mb-1 font-medium text-ink">{labels[at]}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2 text-ink-2">
                <span className="h-0.5 w-3 rounded-full" style={{ background: s.colour }} aria-hidden />
                <span className="flex-1">{s.label}</span>
                <span className="tabular-nums text-ink">{n(s.values[at])}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>When</th>
            {series.map((s) => (
              <th key={s.key}>{s.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((l, i) => (
            <tr key={i}>
              <td>{l}</td>
              {series.map((s) => (
                <td key={s.key}>{s.values[i]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function niceTop(v: number): number {
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

// ---- The Reports page ----------------------------------------------------------------------------------------------

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
];

export function ReportsPage() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<MarketingOverview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    loadMarketingReport(days).then((r) => {
      if (!live) return;
      if (r.ok) {
        setReport(r.report);
        setProblem(null);
      } else setProblem(r.message);
    });
    return () => {
      live = false;
    };
  }, [days]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">Reports</h1>
          <p className="mt-1 text-[13px] text-muted">
            Every campaign and sequence: who it reached, opened, clicked, unsubscribed and bounced. Opens are a guide; clicks are firmer.
          </p>
        </div>
        <div className="flex gap-1 rounded-full bg-surface p-1 shadow-[var(--shadow-soft)]" role="radiogroup" aria-label="Time range">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              role="radio"
              aria-checked={days === r.days}
              onClick={() => setDays(r.days)}
              className={cn(
                "rounded-full px-3 py-1 text-[12px] font-medium",
                days === r.days ? "bg-ink text-canvas" : "text-ink-2 hover:bg-canvas",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {problem && <p className="text-[13px] text-danger">{problem}</p>}
      {!report ? (
        !problem && <Loader2 className="mx-auto size-5 animate-spin text-muted" />
      ) : (
        <>
          <RateTiles counts={report.totals} />
          <HealthCard counts={report.totals} title={`Sending health · last ${RANGES.find((r) => r.days === days)?.label}`} />
          <div className={box}>
            <h2 className="mb-3 text-[15px] font-semibold">Each day</h2>
            {report.daily.length ? (
              <DailyChart daily={report.daily} days={days} />
            ) : (
              <p className="text-[13px] text-muted">Nothing sent in this time.</p>
            )}
          </div>
          <CampaignTable lines={report.campaigns} />
          <SequenceTable sequences={report.sequences} />
        </>
      )}
    </div>
  );
}

/** Every day in the range, days with nothing kept at zero, so the line doesn't skip. */
function DailyChart({ daily, days }: { daily: MarketingOverview["daily"]; days: number }) {
  const filled = useMemo(() => {
    const by = new Map(daily.map((d) => [d.day, d]));
    const out: MarketingOverview["daily"] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86_400_000).toLocaleDateString("en-CA", { timeZone: MEL });
      out.push(by.get(d) ?? { day: d, sent: 0, opened: 0, clicked: 0 });
    }
    // A long range starts at the first day anything went.
    const first = out.findIndex((d) => d.sent > 0);
    return first > 0 && days > 30 ? out.slice(first) : out;
  }, [daily, days]);
  return (
    <LineChart
      bars
      label="Emails sent, opened and clicked each day"
      labels={filled.map((d) => dayWords(`${d.day}T12:00:00`))}
      series={[
        { key: "sent", label: "Sent", colour: SERIES.sent, values: filled.map((d) => d.sent) },
        { key: "opened", label: "Opened", colour: SERIES.opened, values: filled.map((d) => d.opened) },
        { key: "clicked", label: "Clicked", colour: SERIES.clicked, values: filled.map((d) => d.clicked) },
      ]}
    />
  );
}

const th = "px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wide text-muted";
const td = "px-3 py-2.5 font-mono text-[13px] tabular-nums";

function RateCells({ counts }: { counts: EmailCounts }) {
  const r = ratesOf(counts);
  return (
    <>
      <td className={td}>{n(counts.sent)}</td>
      <td className={td}>{rateWords(r.openRate)}</td>
      <td className={td}>{rateWords(r.clickRate)}</td>
      <td className={td}>{rateWords(r.clickToOpen)}</td>
      <td className={td}>{rateWords(r.unsubscribeRate)}</td>
      <td className={cn(td, (r.bounceRate ?? 0) >= 0.02 && "text-warning")}>{rateWords(r.bounceRate)}</td>
      <td className={cn(td, (r.complaintRate ?? 0) >= 0.001 && "text-danger")}>{rateWords(r.complaintRate)}</td>
    </>
  );
}

const RATE_HEADS = ["Sent", "Opened", "Clicked", "Click-to-open", "Unsubscribed", "Bounced", "Spam"];

function CampaignTable({ lines }: { lines: MarketingOverview["campaigns"] }) {
  return (
    <div className={cn(box, "overflow-hidden p-0")}>
      <h2 className="border-b border-line px-5 py-3 text-[15px] font-semibold">Campaigns</h2>
      {lines.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-muted">No campaign has been sent yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Campaign</th>
                {RATE_HEADS.map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lines.map((c) => (
                <tr key={c.id} className="hover:bg-canvas">
                  <td className="max-w-72 px-3 py-2.5">
                    <Link href={`/design/marketing/campaigns/${c.id}`} className="block truncate text-[13px] font-medium hover:underline">
                      {c.name}
                    </Link>
                    <span className="block truncate text-[12px] text-muted">
                      {c.startedAt ? whenWords(c.startedAt) : c.status} · {c.listName ?? "list removed"}
                    </span>
                  </td>
                  <RateCells counts={c.counts} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SequenceTable({ sequences }: { sequences: MarketingOverview["sequences"] }) {
  if (!sequences.length) return null;
  return (
    <div className={cn(box, "overflow-hidden p-0")}>
      <h2 className="border-b border-line px-5 py-3 text-[15px] font-semibold">Sequences, email by email</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead className="border-b border-line">
            <tr>
              <th className={th}>Sequence</th>
              {RATE_HEADS.map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          {sequences.map((q) => (
            <tbody key={q.id} className="divide-y divide-line border-b border-line">
              <tr className="bg-canvas/60">
                <td className="px-3 py-2.5">
                  <Link href={`/design/marketing/sequences/${q.id}`} className="text-[13px] font-semibold hover:underline">
                    {q.name}
                  </Link>
                  <span className="ml-2 text-[12px] text-muted">{q.status === "on" ? "On" : "Off"} · all its emails</span>
                </td>
                <RateCells counts={q.counts} />
              </tr>
              {q.steps.map((s, i) => (
                <tr key={s.step}>
                  <td className="max-w-72 truncate px-3 py-2 pl-6 text-[13px] text-ink-2">
                    {i + 1}. {s.subject}
                  </td>
                  <RateCells counts={s.counts} />
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

// ---- One campaign's report -----------------------------------------------------------------------------------------

/** The report on a sent campaign's page: rates, health, opens and clicks over time, each link, and everyone it went to. */
export function CampaignReport({ id }: { id: string }) {
  const [report, setReport] = useState<CampaignAnalytics | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const read = () =>
      loadCampaignReport(id).then((r) => {
        if (!live) return;
        if (r.ok) setReport(r.report);
        else setProblem(r.message);
      });
    read();
    // While it is fresh, opens and clicks come in by the minute.
    const t = setInterval(read, 60_000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id]);
  if (problem) return <p className="text-[13px] text-danger">{problem}</p>;
  if (!report) return <Loader2 className="mx-auto size-5 animate-spin text-muted" />;
  return (
    <div className="space-y-4">
      <RateTiles counts={report.counts} />
      <HealthCard counts={report.counts} title="This campaign's health" />
      {report.timeline.length > 1 && <OverTime points={report.timeline} />}
      <Links links={report.links} />
      <Recipients id={id} rows={report.recipients} />
    </div>
  );
}

function OverTime({ points }: { points: TimePoint[] }) {
  const hourly = points.length > 1 && Date.parse(points[1].at) - Date.parse(points[0].at) < 86_400_000;
  return (
    <div className={box}>
      <h2 className="text-[15px] font-semibold">First opens and clicks, {hourly ? "by the hour" : "by the day"}</h2>
      <p className="mb-3 text-[12px] text-muted">Each person counted once, when they first opened and first clicked.</p>
      <LineChart
        label="First opens and first clicks over time"
        labels={points.map((p) => (hourly ? timeWords(p.at) : dayWords(p.at)))}
        ticks={points.map((p) => (hourly ? hourTick(p.at) : dayWords(p.at)))}
        series={[
          { key: "opened", label: "Opened", colour: SERIES.opened, values: points.map((p) => p.opened) },
          { key: "clicked", label: "Clicked", colour: SERIES.clicked, values: points.map((p) => p.clicked) },
        ]}
      />
    </div>
  );
}

function Links({ links }: { links: CampaignAnalytics["links"] }) {
  const most = Math.max(1, ...links.map((l) => l.people));
  return (
    <div className={cn(box, "p-0")}>
      <h2 className="border-b border-line px-5 py-3 text-[15px] font-semibold">Links clicked</h2>
      {links.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-muted">
          No clicks yet. (Clicks from before 30 November 2026 were counted without which link.)
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {links.map((l) => (
            <li key={l.index} className="flex items-center gap-3 px-5 py-2.5 text-[13px]">
              <a
                href={l.url}
                target="_blank"
                rel="noreferrer noopener"
                className="flex min-w-0 flex-1 items-center gap-1.5 hover:underline"
              >
                <span className="truncate">{shortLink(l.url)}</span>
                <ExternalLink className="size-3 flex-none text-muted" aria-hidden />
              </a>
              <span className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-canvas sm:block" aria-hidden>
                <span className="block h-full rounded-full" style={{ width: `${(l.people / most) * 100}%`, background: SERIES.clicked }} />
              </span>
              <span className="w-28 text-right font-mono tabular-nums text-ink-2">
                {n(l.people)} {l.people === 1 ? "person" : "people"}
              </span>
              <span className="w-20 text-right font-mono tabular-nums text-muted">{n(l.clicks)} clicks</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const FILTERS = [
  { key: "all", label: "Everyone", test: () => true },
  { key: "clicked", label: "Clicked", test: (r: RecipientRow) => Boolean(r.clickedAt) },
  { key: "opened", label: "Opened", test: (r: RecipientRow) => Boolean(r.openedAt) },
  { key: "unopened", label: "Not opened", test: (r: RecipientRow) => r.status === "sent" && !r.openedAt && !r.bouncedAt },
  { key: "unsubscribed", label: "Unsubscribed", test: (r: RecipientRow) => Boolean(r.unsubscribedAt) && !r.complainedAt },
  { key: "bounced", label: "Bounced", test: (r: RecipientRow) => Boolean(r.bouncedAt) },
  { key: "spam", label: "Marked as spam", test: (r: RecipientRow) => Boolean(r.complainedAt) },
  { key: "unsent", label: "Not sent", test: (r: RecipientRow) => r.status !== "sent" },
] as const;

const SHOWN = 200;

function Recipients({ id, rows }: { id: string; rows: RecipientRow[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [q, setQ] = useState("");
  const test = FILTERS.find((f) => f.key === filter)!.test;
  const words = q.trim().toLowerCase();
  const shown = rows.filter((r) => test(r) && (!words || `${r.email} ${r.name} ${r.company ?? ""}`.toLowerCase().includes(words)));
  return (
    <div className={cn(box, "p-0")}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <h2 className="flex-1 text-[15px] font-semibold">Recipients</h2>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search"
          className="h-8 w-40 rounded-lg border border-line bg-canvas px-2.5 text-[13px]"
        />
        <a
          href={campaignCsvUrl(id)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12px] font-medium hover:bg-canvas"
        >
          <Download className="size-3.5" aria-hidden /> Spreadsheet
        </a>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-line px-4 py-2">
        {FILTERS.map((f) => {
          const count = rows.filter(f.test).length;
          if (!count && f.key !== "all" && f.key !== filter) return null;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-full px-3 py-1 text-[12px] font-medium",
                filter === f.key ? "bg-ink text-canvas" : "text-ink-2 hover:bg-canvas",
              )}
            >
              {f.label} <span className="font-mono tabular-nums opacity-70">{n(count)}</span>
            </button>
          );
        })}
      </div>
      {shown.length === 0 ? (
        <p className="px-5 py-4 text-[13px] text-muted">Nobody here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Who</th>
                <th className={th}>Opened</th>
                <th className={th}>Clicked</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.slice(0, SHOWN).map((r) => (
                <tr key={r.email}>
                  <td className="max-w-72 px-3 py-2">
                    <span className="block truncate font-medium">{r.name || r.email}</span>
                    <span className="block truncate text-[12px] text-muted">
                      {r.name ? r.email : ""}
                      {r.company ? `${r.name ? " · " : ""}${r.company}` : ""}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-ink-2">
                    {r.openedAt ? `${whenWords(r.openedAt)}${r.opens > 1 ? ` · ${r.opens}×` : ""}` : "--"}
                  </td>
                  <td className="px-3 py-2 text-ink-2">
                    {r.clickedAt ? `${whenWords(r.clickedAt)}${r.clicks > 1 ? ` · ${r.clicks}×` : ""}` : "--"}
                  </td>
                  <td className="px-3 py-2 text-ink-2">{statusWords(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length > SHOWN && (
            <p className="border-t border-line px-5 py-2 text-[12px] text-muted">
              Showing {SHOWN} of {n(shown.length)}. The spreadsheet has everyone.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function statusWords(r: RecipientRow): string {
  if (r.complainedAt) return "Marked as spam";
  if (r.bouncedAt) return "Bounced";
  if (r.unsubscribedAt) return "Unsubscribed";
  if (r.status === "sent") return "Delivered";
  if (r.status === "queued" || r.status === "sending") return "Waiting to go";
  if (r.status === "failed") return "Failed to send";
  return "Not sent";
}
