"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight, Check, ChevronDown, CircleAlert, KeyRound, Loader2, SearchCheck } from "lucide-react";
import type { StageNames } from "@/lib/domain/design/crm";
import { pipelineStageChoices, pipelinesFor, type OwnStage } from "@/lib/domain/design/pipeline-stages";
import {
  CHECK_LIST_MAX,
  OLD_MONTHS_CHOICES,
  OLD_MONTHS_DEFAULT,
  oldDealsWords,
  oldMonthsWords,
  type OldDeals,
  HUBSPOT_BATCH,
  HUBSPOT_CHECK_BATCH,
  HUBSPOT_KEY_HELP,
  HUBSPOT_SCOPES,
  HUBSPOT_WORDS,
  checkLines,
  checkWhy,
  hubspotProgress,
  tallyChecks,
  type EngagementType,
  type HsCheck,
  type HsOutcome,
  type HubSpotMap,
  type StageChoice,
} from "@/lib/domain/design/hubspot-import";
import { setPipelines } from "@/lib/domain/design/deal";
import { listPipelines } from "@/lib/services/crm";
import {
  bringFromHubSpot,
  checkHubSpot,
  lookAtHubSpot,
  loseOldHubSpot,
  copyPrimeroNext,
  oldHubSpotDeals,
  primeroCopyState,
  retryPrimeroFailed,
  type HubSpotLookView,
  type PrimeroCopyView,
} from "@/lib/services/hubspot-import";
import { COPY_WORDS, countsWords, type CopyCounts } from "@/lib/domain/design/primero-proposals";
import { PATHS, ui } from "./design-shell";

type Run = {
  done: number;
  total: number;
  already: number;
  failed: number;
  skipped: number;
  lines: number;
  joined: number;
  running: boolean;
  stopped: boolean;
};

/** A check of what bringing the deals in would do: nothing is written while it runs. */
type Checked = {
  done: number;
  total: number;
  running: boolean;
  stopped: boolean;
  checks: HsCheck[];
  names: Record<string, string>;
  of: string;
};

const ENGAGEMENT_WORDS: Record<EngagementType, string> = { notes: "notes", emails: "emails", calls: "calls", meetings: "meetings" };

/**
 * While HubSpot is being read (26 Nov 2026, Martin: the greyed button looked frozen): a bar that keeps moving, what is
 * being done and how long it has been, counted each second, so it is plain the page is still working.
 */
function StillLooking() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  const doing = seconds < 6 ? "Reading your pipelines and stages" : seconds < 20 ? "Reading your deals" : "Still reading your deals";
  return (
    <div className="mt-3 rounded-xl bg-surface-2 px-3 py-2.5" role="status" aria-live="polite">
      <p className="flex items-center justify-between gap-3 text-sm text-ink">
        <span>{doing}…</span>
        <span className="tabular-nums text-muted">{seconds}s</span>
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
        <div className="hubspot-looking h-full w-1/3 rounded-full bg-sun-line" />
      </div>
      <p className="mt-2 text-xs text-muted">
        {seconds < 20
          ? "This can take up to a minute with a lot of deals. Leave this page open."
          : "Still working: a large HubSpot takes a while. Nothing has failed; you'll see a message here if it does."}
      </p>
      <style>{`
        @keyframes hubspot-looking { from { transform: translateX(-100%); } to { transform: translateX(300%); } }
        .hubspot-looking { animation: hubspot-looking 1.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .hubspot-looking { animation: none; width: 100%; opacity: 0.5; } }
      `}</style>
    </div>
  );
}

/**
 * Settings → CRM → Bring in from HubSpot (23 Nov 2026, Martin). The token is held in this page only while it runs; the
 * business matches HubSpot's stages and fields to its own, and each deal becomes a customer and a deal with its record.
 */
export function HubSpotImportSettings() {
  const [key, setKey] = useState("");
  const [look, setLook] = useState<HubSpotLookView | null>(null);
  const [map, setMap] = useState<HubSpotMap>({ stages: {}, fields: {} });
  const [pipelinesOn, setPipelinesOn] = useState<string[]>([]);
  const [fieldsOpen, setFieldsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [failures, setFailures] = useState<{ name: string; why: string }[]>([]);
  const [unread, setUnread] = useState<EngagementType[]>([]);
  const [broughtIn, setBroughtIn] = useState<string[]>([]);
  const stop = useRef(false);
  const [checked, setChecked] = useState<Checked | null>(null);
  const stopCheck = useRef(false);
  // Every stage the business has, its own included (2 Dec 2026, Martin: "new deal signed is missing").
  const [own, setOwn] = useState<OwnStage[]>([]);
  const [pipes, setPipes] = useState<{ name: string; stages: string[] }[]>([]);
  const [names, setNames] = useState<StageNames>({});
  useEffect(() => {
    void listPipelines().then((res) => {
      if (!res.ok) return;
      setOwn(res.stages);
      setPipes(pipelinesFor(res.pipelines, res.stages, setPipelines(res.wonLeavesSales ?? true)));
      setNames(res.names);
    });
  }, []);
  const stageGroups = useMemo(() => pipelineStageChoices(pipes, own, names), [pipes, own, names]);

  const check = async () => {
    setBusy(true);
    setProblem(null);
    setLook(null);
    setChecked(null);
    setRun(null);
    setFailures([]);
    setUnread([]);
    const res = await lookAtHubSpot(key);
    setBusy(false);
    if (!res.ok) return setProblem(res.message);
    setLook(res);
    setMap(res.guess);
    setPipelinesOn(res.pipelines.map((p) => p.id));
    setUnread(res.unread);
    setBroughtIn(res.already);
  };

  const counts = useMemo(() => {
    const byStage = new Map<string, number>();
    const byPipeline = new Map<string, number>();
    for (const d of look?.deals ?? []) {
      byStage.set(d.stage, (byStage.get(d.stage) ?? 0) + 1);
      byPipeline.set(d.pipeline, (byPipeline.get(d.pipeline) ?? 0) + 1);
    }
    return { byStage, byPipeline };
  }, [look]);

  const toBring = useMemo(() => {
    if (!look) return [];
    const have = new Set(broughtIn);
    return look.deals.filter((d) => {
      const s = map.stages[d.stage];
      return pipelinesOn.includes(d.pipeline) && !have.has(d.id) && s && s !== "skip";
    });
  }, [look, map, pipelinesOn, broughtIn]);

  // What the check was made for: a stage or pipeline changed since makes it out of date.
  const matchKey = useMemo(
    () => JSON.stringify([map.stages, map.oldMonths ?? 0, [...pipelinesOn].sort(), broughtIn.length]),
    [map.stages, map.oldMonths, pipelinesOn, broughtIn],
  );

  /** Check first (27 Nov 2026, Martin): reads every deal that would come in and says what would happen, writing nothing. */
  const checkFirst = async () => {
    if (!look) return;
    stopCheck.current = false;
    const list = toBring;
    const names = Object.fromEntries(list.map((d) => [d.id, d.name || `Deal ${d.id}`]));
    let state: Checked = { done: 0, total: list.length, running: true, stopped: false, checks: [], names, of: matchKey };
    setChecked(state);
    setProblem(null);
    for (let i = 0; i < list.length; i += HUBSPOT_CHECK_BATCH) {
      if (stopCheck.current) {
        state = { ...state, stopped: true };
        break;
      }
      const res = await checkHubSpot(
        key,
        list.slice(i, i + HUBSPOT_CHECK_BATCH).map((d) => d.id),
        map,
      );
      if (!res.ok) {
        setProblem(res.message);
        state = { ...state, stopped: true };
        break;
      }
      state = { ...state, done: Math.min(list.length, i + HUBSPOT_CHECK_BATCH), checks: [...state.checks, ...res.checks] };
      setChecked(state);
    }
    setChecked({ ...state, running: false });
  };

  const matched = look ? look.targets.filter((t) => map.fields[t.key]).length : 0;

  const bring = async () => {
    if (!look) return;
    stop.current = false;
    const names = new Map(look.deals.map((d) => [d.id, d.name || `Deal ${d.id}`]));
    const list = toBring;
    let state: Run = { done: 0, total: list.length, already: 0, failed: 0, skipped: 0, lines: 0, joined: 0, running: true, stopped: false };
    setRun(state);
    setProblem(null);
    const failed: { name: string; why: string }[] = [];
    const missing = new Set<EngagementType>();
    const kept: string[] = [];
    for (let i = 0; i < list.length; i += HUBSPOT_BATCH) {
      if (stop.current) {
        state = { ...state, running: false, stopped: true };
        break;
      }
      const res = await bringFromHubSpot(
        key,
        list.slice(i, i + HUBSPOT_BATCH).map((d) => d.id),
        map,
      );
      if (!res.ok) {
        setProblem(res.message);
        state = { ...state, running: false, stopped: true };
        break;
      }
      for (const u of res.unread) missing.add(u);
      for (const r of res.results as HsOutcome[]) {
        if (r.result === "in") {
          kept.push(r.id);
          state = { ...state, done: state.done + 1, lines: state.lines + r.lines, joined: state.joined + (r.joined ? 1 : 0) };
        } else if (r.result === "already") {
          kept.push(r.id);
          state = { ...state, done: state.done + 1, already: state.already + 1 };
        } else if (r.result === "skipped") state = { ...state, skipped: state.skipped + 1 };
        else {
          state = { ...state, failed: state.failed + 1 };
          failed.push({ name: names.get(r.id) ?? r.id, why: r.why });
        }
      }
      setRun({ ...state });
      setFailures([...failed]);
      setUnread([...missing]);
    }
    state = { ...state, running: false };
    setRun(state);
    setBroughtIn((b) => [...b, ...kept]);
    // Done with the token: it isn't kept on the page once a whole run ends.
    if (!state.stopped) setKey("");
  };

  const share = run && run.total ? (run.done + run.failed + run.skipped) / run.total : 0;
  const stageChoice = (id: string): StageChoice => map.stages[id] ?? "skip";

  return (
    <div className={clsx(ui.page, "max-w-3xl")}>
      <p className={ui.eyebrow}>Settings · CRM</p>
      <h1 className="mt-2 text-[28px] leading-tight tracking-tight text-ink">{HUBSPOT_WORDS.title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">{HUBSPOT_WORDS.intro}</p>

      <OldDealsCard />
      <PrimeroProposalsCard />

      <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
        <p className="flex items-center gap-2 text-[15px] font-medium text-ink">
          <KeyRound className="size-4 text-muted" aria-hidden /> Your HubSpot service key or private app token
        </p>
        <p className="mt-1 text-sm text-ink-2">{HUBSPOT_WORDS.keyHow}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {HUBSPOT_SCOPES.map((s) => (
            <li key={s} className="rounded-md bg-surface-2 px-2 py-0.5 font-mono text-xs text-ink-2">
              {s}
            </li>
          ))}
        </ul>
        <a
          href={HUBSPOT_KEY_HELP}
          target="_blank"
          rel="noreferrer noopener"
          className={clsx(ui.link, "mt-2 inline-flex items-center gap-0.5 text-sm")}
        >
          HubSpot&rsquo;s help on private apps <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (key.trim() && !busy && !run?.running) void check();
          }}
        >
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Paste the key"
            aria-label="HubSpot service key or private app token"
            className={clsx(ui.input, "min-w-0 flex-1 font-mono")}
            disabled={run?.running}
          />
          <button type="submit" className={ui.primary} disabled={!key.trim() || busy || run?.running}>
            {busy && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
            {busy ? "Looking in HubSpot…" : look ? "Look again" : "Find my deals"}
          </button>
        </form>
        <p className="mt-2 text-xs text-muted">{HUBSPOT_WORDS.keyKept}</p>
        {busy && <StillLooking />}
      </div>

      {problem && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-ink" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {problem}
        </p>
      )}

      {look && (
        <>
          <div className="mt-4 rounded-2xl border border-line bg-surface p-5">
            <p className="text-[15px] font-medium text-ink">
              {look.deals.length ? `${look.deals.length.toLocaleString("en-AU")} deals in HubSpot` : "No deals found in HubSpot"}
              {broughtIn.length > 0 && (
                <span className="font-normal text-muted"> · {broughtIn.length.toLocaleString("en-AU")} already brought in</span>
              )}
            </p>
            {unread.length > 0 && !run && (
              <p className="mt-2 flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2 text-sm text-ink">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                The token can&rsquo;t read {unread.map((u) => ENGAGEMENT_WORDS[u]).join(", ")}. Add the read scope for{" "}
                {unread.length === 1 ? "it" : "them"} to the private app in HubSpot and press Look again, or bring the deals in without{" "}
                {unread.length === 1 ? "it" : "them"}.
              </p>
            )}
            {look.more && (
              <p className="mt-1 text-sm text-ink-2">That&rsquo;s as many as one import reads. Run it again once these are in.</p>
            )}

            <p className="mt-4 text-sm font-medium text-ink">1. Match each HubSpot stage to one of yours</p>
            <p className="mt-0.5 text-xs text-muted">
              We&rsquo;ve guessed from each stage&rsquo;s name. Leave a stage in HubSpot to bring none of its deals.
            </p>
            <div className="mt-3 space-y-4">
              {look.pipelines.map((p) => {
                const on = pipelinesOn.includes(p.id);
                return (
                  <fieldset key={p.id} className="rounded-xl border border-line p-3" disabled={run?.running}>
                    <legend className="px-1">
                      <label className="flex items-center gap-2 text-sm font-medium text-ink">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={(e) => setPipelinesOn((list) => (e.target.checked ? [...list, p.id] : list.filter((x) => x !== p.id)))}
                        />
                        {p.label}
                        <span className="font-normal text-muted">· {(counts.byPipeline.get(p.id) ?? 0).toLocaleString("en-AU")} deals</span>
                      </label>
                    </legend>
                    {on && (
                      <ul className="divide-y divide-line text-sm">
                        {p.stages.map((s) => (
                          <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                            <span className="min-w-0 text-ink">
                              {s.label}
                              <span className="text-muted"> · {counts.byStage.get(s.id) ?? 0}</span>
                            </span>
                            <div className="w-full sm:w-56">
                              <select
                                aria-label={`Where ${s.label} goes`}
                                value={stageChoice(s.id)}
                                onChange={(e) => setMap((m) => ({ ...m, stages: { ...m.stages, [s.id]: e.target.value as StageChoice } }))}
                                className={ui.input}
                              >
                                {stageGroups.map((g) => (
                                  <optgroup key={g.name} label={g.name}>
                                    {g.choices.map((c) => (
                                      <option key={c.key} value={c.key}>
                                        {c.name}
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                                <option value="skip">Leave in HubSpot</option>
                              </select>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </fieldset>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl bg-surface-2 px-3 py-3" data-hs-old>
              <label className="text-sm font-medium text-ink" htmlFor="hs-old">
                Old deals still open in HubSpot
              </label>
              <p className="mt-0.5 text-xs text-ink-2">
                A deal matched to Lead, Designed or Proposal sent that was made longer ago than this comes in as Lost, so years-old leads
                don&rsquo;t fill your sales pipeline. Its note says so.
              </p>
              <select
                id="hs-old"
                className={clsx(ui.input, "mt-2 max-w-xs")}
                value={map.oldMonths ?? 0}
                onChange={(e) => setMap((m) => ({ ...m, oldMonths: Number(e.target.value) }))}
              >
                {OLD_MONTHS_CHOICES.map((m) => (
                  <option key={m} value={m}>
                    {m === 0 ? "Keep them open, however old" : `Lost when made over ${oldMonthsWords(m)} ago`}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="mt-5 flex w-full items-center justify-between text-left text-sm font-medium text-ink"
              aria-expanded={fieldsOpen}
              data-hs-fields
              onClick={() => setFieldsOpen((o) => !o)}
            >
              <span>
                2. Match your deal fields{" "}
                <span className="font-normal text-muted">
                  · {matched} of {look.targets.length} matched
                </span>
              </span>
              <ChevronDown className={clsx("size-4 text-muted transition-transform", fieldsOpen && "rotate-180")} aria-hidden />
            </button>
            <p className="mt-0.5 text-xs text-muted">
              Anything you don&rsquo;t match still comes across, written in the deal&rsquo;s note. A choice field takes a value only when
              it&rsquo;s one of its own choices.
            </p>
            {fieldsOpen && (
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line text-sm">
                {look.targets.map((t) => (
                  <li key={t.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                    <span className="text-ink">{t.label}</span>
                    <div className="w-full sm:w-64">
                      <select
                        aria-label={`HubSpot property for ${t.label}`}
                        value={map.fields[t.key] ?? ""}
                        disabled={run?.running}
                        onChange={(e) =>
                          setMap((m) => {
                            const fields = { ...m.fields };
                            if (e.target.value) fields[t.key] = e.target.value;
                            else delete fields[t.key];
                            return { ...m, fields };
                          })
                        }
                        className={ui.input}
                      >
                        <option value="">Not from HubSpot</option>
                        {look.properties.map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.label}
                            {p.custom ? "" : " (HubSpot's)"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-5 text-xs leading-relaxed text-muted">{HUBSPOT_WORDS.notCarried}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{HUBSPOT_WORDS.again}</p>

            {!run?.running && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className={ui.quiet}
                  data-hs-check
                  onClick={() => void checkFirst()}
                  disabled={!key.trim() || !toBring.length || checked?.running}
                >
                  {checked?.running ? (
                    <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />
                  ) : (
                    <SearchCheck className="size-4" aria-hidden />
                  )}
                  {checked?.running ? "Checking…" : checked ? "Check again" : "Check first"}
                </button>
                <button
                  type="button"
                  className={ui.primary}
                  onClick={() => void bring()}
                  disabled={!key.trim() || !toBring.length || checked?.running}
                >
                  {toBring.length
                    ? `${run?.stopped ? "Carry on: bring in" : "Bring in"} ${toBring.length.toLocaleString("en-AU")} deal${toBring.length === 1 ? "" : "s"}`
                    : "Nothing new to bring in"}
                </button>
              </div>
            )}
            {!run?.running && !checked && toBring.length > 0 && (
              <p className="mt-2 text-xs text-muted">
                Check first reads every deal and says how many would join a deal already here, and which might be doubles. It changes
                nothing.
              </p>
            )}
            {!key.trim() && look && toBring.length > 0 && !run?.running && (
              <p className="mt-2 text-xs text-muted">Paste the token again to carry on.</p>
            )}
          </div>
        </>
      )}

      {checked && !run?.running && (
        <CheckCard checked={checked} outOfDate={checked.of !== matchKey && !checked.running} onStop={() => (stopCheck.current = true)} />
      )}

      {run && (
        <div className="mt-4 rounded-2xl border border-line bg-surface p-5" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-medium text-ink">{run.running ? "Bringing them in…" : run.stopped ? "Stopped" : "Done"}</p>
            {run.running && (
              <button type="button" className={ui.link} onClick={() => (stop.current = true)}>
                Stop
              </button>
            )}
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-sun-line transition-[width] duration-300"
              style={{ width: `${Math.round(share * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-ink-2">{hubspotProgress(run)}</p>
          {run.lines > 0 && (
            <p className="mt-1 text-sm text-ink-2">
              {run.lines.toLocaleString("en-AU")} notes, emails, calls and meetings put on their deals
            </p>
          )}
          {unread.length > 0 && (
            <p className="mt-2 flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2 text-sm text-ink">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              The token can&rsquo;t read {unread.map((u) => ENGAGEMENT_WORDS[u]).join(", ")}, so those weren&rsquo;t brought across.
            </p>
          )}
          {!run.running && !run.stopped && (
            <p className="mt-3 flex items-center gap-2 text-sm text-ink">
              <Check className="size-4 text-positive" aria-hidden />
              <span>
                Your HubSpot deals are in.{" "}
                <Link href={PATHS.sales} className={ui.link}>
                  Open Deals
                </Link>
              </span>
            </p>
          )}
          {failures.length > 0 && (
            <div className="mt-4">
              <p className={ui.label}>Couldn&rsquo;t come across</p>
              <ul className="mt-1.5 max-h-60 divide-y divide-line overflow-y-auto rounded-xl border border-line text-sm">
                {failures.map((f, i) => (
                  <li key={i} className="px-3 py-2">
                    <span className="text-ink">{f.name}</span> <span className="text-muted">· {f.why}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** What the check found: the counts, then the deals worth a look by name with why. Nothing here has been brought in. */
function CheckCard({ checked, outOfDate, onStop }: { checked: Checked; outOfDate: boolean; onStop: () => void }) {
  const tally = tallyChecks(checked.checks);
  const share = checked.total ? checked.done / checked.total : 0;
  const lists: { title: string; rows: HsCheck[] }[] = [
    { title: "Another deal for a customer already here", rows: checked.checks.filter((c) => c.result === "second") },
    {
      title: "New customer with the same name as one here",
      rows: checked.checks.filter((c) => c.result === "new" && c.namesakes > 0),
    },
    { title: "Couldn't be read", rows: checked.checks.filter((c) => c.result === "failed") },
  ].filter((l) => l.rows.length > 0);
  return (
    <div className="mt-4 rounded-2xl border border-line bg-surface p-5" aria-live="polite" data-hs-checked>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[15px] font-medium text-ink">
          {checked.running
            ? "Checking: nothing is being brought in"
            : checked.stopped
              ? "Check stopped part way"
              : "What bringing them in would do"}
        </p>
        {checked.running && (
          <button type="button" className={ui.link} onClick={onStop}>
            Stop
          </button>
        )}
      </div>
      {(checked.running || checked.stopped) && (
        <>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-sun-line transition-[width] duration-300"
              style={{ width: `${Math.round(share * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-ink-2">
            {checked.done.toLocaleString("en-AU")} of {checked.total.toLocaleString("en-AU")} deals read
          </p>
        </>
      )}
      {outOfDate && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-warning-soft px-3 py-2 text-sm text-ink">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
          The stages or pipelines have changed since this check. Press Check again.
        </p>
      )}
      {checked.checks.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {checkLines(tally).map((l) => (
            <li key={l.words} className="flex items-start gap-2 text-ink">
              {l.look ? (
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              ) : (
                <Check className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden />
              )}
              <span>{l.words}</span>
            </li>
          ))}
        </ul>
      )}
      {!checked.running && checked.checks.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Read against what is in RENUABL now. A customer is matched by the email, then the mobile, of the deal&rsquo;s first HubSpot
          contact. Nothing has been brought in or changed.
        </p>
      )}
      {lists.map((l) => (
        <details key={l.title} className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-ink">
            {l.title} <span className="font-normal text-muted">· {l.rows.length.toLocaleString("en-AU")}</span>
          </summary>
          <ul className="mt-1.5 max-h-72 divide-y divide-line overflow-y-auto rounded-xl border border-line text-sm">
            {l.rows.slice(0, CHECK_LIST_MAX).map((c) => (
              <li key={c.id} className="px-3 py-2">
                <span className="text-ink">{"customer" in c && c.customer ? c.customer : (checked.names[c.id] ?? c.id)}</span>
                <span className="text-muted"> · {checked.names[c.id] ?? `Deal ${c.id}`}</span>
                <span className="block text-xs text-ink-2">{checkWhy(c)}</span>
              </li>
            ))}
          </ul>
          {l.rows.length > CHECK_LIST_MAX && <p className="mt-1 text-xs text-muted">The first {CHECK_LIST_MAX} are listed.</p>}
        </details>
      ))}
    </div>
  );
}

/**
 * Old open deals already brought in (2 Dec 2026, Martin: leads five and six years old sat in the sales pipeline):
 * counts them for the age chosen, shows the oldest few, and moves them to Lost on a second press. Needs no token.
 */
function OldDealsCard() {
  const [months, setMonths] = useState<number>(OLD_MONTHS_DEFAULT);
  const [found, setFound] = useState<(OldDeals & { months: number }) | null>(null);
  const [busy, setBusy] = useState<"find" | "move" | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const find = async (m = months) => {
    setBusy("find");
    setProblem(null);
    setSaid(null);
    const res = await oldHubSpotDeals(m);
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setFound(res);
  };
  const move = async () => {
    if (!found) return;
    setBusy("move");
    setProblem(null);
    const res = await loseOldHubSpot(found.months);
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setFound(null);
    setSaid(
      `${res.moved.toLocaleString("en-AU")} deal${res.moved === 1 ? "" : "s"} moved to Lost. Each has a line on its record saying why.`,
    );
  };

  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5" data-hs-old-card>
      <p className="text-[15px] font-medium text-ink">Old leads already brought in</p>
      <p className="mt-1 text-sm text-ink-2">
        Deals from HubSpot still at Lead, Designed or Proposal sent, made longer ago than you choose, with nothing on them since. Move them
        to Lost in one go. A deal anyone has called, emailed or noted since is left alone.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          className={clsx(ui.input, "w-auto")}
          aria-label="Made longer ago than"
          value={months}
          onChange={(e) => {
            setMonths(Number(e.target.value));
            setFound(null);
          }}
        >
          {OLD_MONTHS_CHOICES.filter((m) => m > 0).map((m) => (
            <option key={m} value={m}>
              Made over {oldMonthsWords(m)} ago
            </option>
          ))}
        </select>
        <button type="button" className={ui.quiet} disabled={busy !== null} onClick={() => void find()}>
          {busy === "find" ? "Counting…" : "Find them"}
        </button>
      </div>
      {found && (
        <div className="mt-3 rounded-xl bg-surface-2 px-3 py-3 text-sm" aria-live="polite">
          <p className="text-ink">{oldDealsWords(found.count, found.months)}</p>
          {found.sample.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-xs text-ink-2">
              {found.sample.map((d, i) => (
                <li key={i}>
                  {d.customer} · {d.title} · made {d.madeOn}
                </li>
              ))}
              {found.count > found.sample.length && (
                <li className="text-muted">and {(found.count - found.sample.length).toLocaleString("en-AU")} more</li>
              )}
            </ul>
          )}
          {found.count > 0 && (
            <button type="button" className={clsx(ui.primary, "mt-3")} disabled={busy !== null} onClick={() => void move()}>
              {busy === "move" ? "Moving…" : `Move ${found.count.toLocaleString("en-AU")} to Lost`}
            </button>
          )}
        </div>
      )}
      {said && <p className="mt-3 text-sm text-positive">{said}</p>}
      {problem && (
        <p className="mt-3 text-sm text-ink" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

/**
 * Primero's proposals copied into the Attachments of the deals brought in from HubSpot (primero-proposals.ts): shown
 * only to Primero's own business. Works through every deal a few at a time, with Stop and Carry on.
 */
function PrimeroProposalsCard() {
  const [view, setView] = useState<PrimeroCopyView | null>(null);
  const [counts, setCounts] = useState<CopyCounts | null>(null);
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const stop = useRef(false);

  useEffect(() => {
    void primeroCopyState().then((res) => {
      if (!res.ok) return;
      setView(res);
      setCounts(res.counts);
    });
  }, []);

  if (!view?.primero) return null;

  const go = async () => {
    stop.current = false;
    setRunning(true);
    setProblem(null);
    for (;;) {
      const res = await copyPrimeroNext();
      if (!res.ok) {
        setProblem(res.message);
        break;
      }
      setCounts(res.counts);
      if (!res.done.length || stop.current) break;
    }
    setRunning(false);
  };
  const retry = async () => {
    const res = await retryPrimeroFailed();
    if (!res.ok) return setProblem(res.message);
    setCounts(res.counts);
  };

  const share = counts && counts.total ? Math.round(((counts.total - counts.left) / counts.total) * 100) : 0;
  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5" data-primero-copy>
      <p className="text-[15px] font-medium text-ink">Primero&apos;s proposals</p>
      <p className="mt-1 text-sm text-ink-2">
        Copies each deal&apos;s proposal from the Primero app into its Attachments: the copy the customer signed where they signed, else the
        proposal that was out. Deals are matched by their HubSpot deal, and only when the customer&apos;s email agrees. Each deal is asked
        for once, so you can stop and carry on.
      </p>
      {!view.on ? (
        <p className="mt-3 text-sm text-ink">{COPY_WORDS.off}</p>
      ) : (
        <>
          {counts && (
            <div className="mt-3" aria-live="polite">
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-sun-line transition-[width]" style={{ width: `${share}%` }} />
              </div>
              <p className="mt-2 text-sm text-ink-2">{countsWords(counts)}</p>
            </div>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {running ? (
              <button type="button" className={ui.quiet} onClick={() => (stop.current = true)}>
                <Loader2 className="mr-1.5 inline size-4 animate-spin" aria-hidden />
                Stop
              </button>
            ) : (
              <button type="button" className={ui.primary} disabled={!counts?.left} onClick={() => void go()}>
                {counts && counts.left < counts.total ? "Carry on" : "Copy Primero's proposals"}
              </button>
            )}
            {!running && counts && counts.failed > 0 && (
              <button type="button" className={ui.quiet} onClick={() => void retry()}>
                Try the {counts.failed.toLocaleString("en-AU")} that couldn&apos;t be made again
              </button>
            )}
          </div>
        </>
      )}
      {problem && (
        <p className="mt-3 text-sm text-ink" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
