"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, CircleAlert, Inbox, Plus, RefreshCw } from "lucide-react";
import {
  CHECK_TIMES_WORDS,
  KNOWN_CHOICES,
  KNOWN_WORDS,
  LOOKBACK_DAYS,
  runWords,
  type KnownChoice,
  type LeadInboxEntry,
} from "@/lib/domain/design/lead-inbox";
import { connectGmailHere } from "@/lib/services/inbox";
import { checkLeadInbox, loadLeadInbox, saveLeadInbox, type LeadInboxView } from "@/lib/services/lead-inbox";
import { ui } from "./design-shell";
import { LeadSourcesFields, type LeadSources } from "./settings-lead-sources";

const NO_SOURCES: LeadSources = { leadSenders: [], ignoreSenders: [], leadSubjects: [], onlyListed: false };
const sameSources = (a: LeadSources, b: LeadSources) =>
  JSON.stringify([a.leadSenders, a.ignoreSenders, a.leadSubjects, a.onlyListed]) ===
  JSON.stringify([b.leadSenders, b.ignoreSenders, b.leadSubjects, b.onlyListed]);

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Melbourne",
  });

/**
 * Settings → CRM → Lead inbox (20 Nov 2026, Martin: leads arriving in an email inbox synced into the CRM as new leads).
 * Choose one of the business's connected Gmail mailboxes (or connect another there and then), optionally a label, say
 * what happens to a lead (2 Dec 2026, Martin: who the new deal goes to, and an email from someone with a deal), switch
 * it on; then the latest emails it took and why it passed others over.
 */
export function LeadInboxSettings() {
  const [view, setView] = useState<LeadInboxView | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [box, setBox] = useState("");
  const [label, setLabel] = useState("");
  const [giveTo, setGiveTo] = useState("");
  const [known, setKnown] = useState<KnownChoice>("skip");
  const [sources, setSources] = useState<LeadSources>(NO_SOURCES);
  const [busy, setBusy] = useState<"save" | "check" | "connect" | null>(null);
  const [said, setSaid] = useState<string | null>(null);

  useEffect(() => {
    void loadLeadInbox().then((res) => {
      if (!res.ok) return setProblem(res.message);
      setView(res);
      setBox(
        res.settings.owner && res.settings.address
          ? `${res.settings.owner}|${res.settings.address}`
          : res.mailboxes[0]
            ? `${res.mailboxes[0].owner}|${res.mailboxes[0].address}`
            : "",
      );
      setLabel(res.settings.label ?? "");
      setGiveTo(res.settings.giveTo ?? "");
      setKnown(res.settings.known);
      setSources({
        leadSenders: res.settings.leadSenders ?? [],
        ignoreSenders: res.settings.ignoreSenders ?? [],
        leadSubjects: res.settings.leadSubjects ?? [],
        onlyListed: res.settings.onlyListed ?? false,
      });
    });
  }, []);

  const save = async (on: boolean) => {
    const [owner, address] = box ? box.split("|") : [null, null];
    const was = view?.settings.on ?? false;
    setBusy("save");
    setProblem(null);
    setSaid(null);
    const res = await saveLeadInbox({
      on,
      owner: owner ?? null,
      address: address ?? null,
      label: label.trim() || null,
      giveTo: giveTo || null,
      known,
      ...sources,
    });
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setView((v) => (v ? { ...v, settings: res.settings, lastRunAt: res.lastRunAt, lastRun: res.lastRun } : v));
    setSaid(
      on && !was ? `Switched on. It checks at ${CHECK_TIMES_WORDS} each day, or press Check now.` : !on && was ? "Switched off." : "Saved.",
    );
  };

  /** Connects another Gmail in a small window over the page, then offers it here, chosen. */
  const connect = async () => {
    const had = new Set((view?.mailboxes ?? []).map((m) => `${m.owner}|${m.address}`));
    setBusy("connect");
    setProblem(null);
    setSaid(null);
    const outcome = await connectGmailHere(true);
    const res = await loadLeadInbox();
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setView(res);
    const fresh = res.mailboxes.find((m) => !had.has(`${m.owner}|${m.address}`));
    if (fresh) {
      setBox(`${fresh.owner}|${fresh.address}`);
      setSaid(
        `${fresh.address} is connected and chosen. ${res.settings.on ? "Press Save changes to read it instead." : "Press Switch on to start."}`,
      );
    } else if (outcome !== "closed")
      setProblem("No new mailbox was connected. If Google asked which account, choose the one your leads arrive in.");
  };

  const check = async () => {
    setBusy("check");
    setProblem(null);
    setSaid(null);
    const res = await checkLeadInbox();
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setView((v) => (v ? { ...v, recent: res.recent, lastRun: res.run, lastRunAt: new Date().toISOString() } : v));
    if (res.run.problem) setProblem(res.run.problem);
    else setSaid(runWords(res.run));
  };

  const s = view?.settings;
  const changed =
    s &&
    ((s.address !== null && box !== `${s.owner}|${s.address}`) ||
      (label.trim() || null) !== s.label ||
      (giveTo || null) !== s.giveTo ||
      known !== s.known ||
      !sameSources(sources, {
        leadSenders: s.leadSenders ?? [],
        ignoreSenders: s.ignoreSenders ?? [],
        leadSubjects: s.leadSubjects ?? [],
        onlyListed: s.onlyListed ?? false,
      }));

  return (
    <div className={clsx(ui.page, "max-w-3xl")}>
      <p className={ui.eyebrow}>Settings · CRM</p>
      <h1 className="mt-2 text-[28px] leading-tight tracking-tight text-ink">Lead inbox</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
        Choose the mailbox your enquiries arrive in. Twice a day, at {CHECK_TIMES_WORDS}, Sol reads what&rsquo;s new there and turns each
        lead into a customer and a deal at Lead, with the email on the deal. He passes over automated emails, your own and spam. An existing
        customer is never changed.
      </p>

      {!view && !problem && <p className="mt-6 text-sm text-muted">Loading…</p>}

      {view && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-start justify-between gap-4">
            <p className="flex items-center gap-2 text-[15px] font-medium text-ink">
              <Inbox className="size-4 text-muted" aria-hidden /> The mailbox
            </p>
            <span
              className={clsx(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                s?.on ? "bg-positive-soft text-positive" : "bg-surface-2 text-muted",
              )}
            >
              {s?.on ? "On" : "Off"}
            </span>
          </div>
          {view.mailboxes.length === 0 ? (
            <p className="mt-2 text-sm text-ink-2">
              No Gmail is connected in your business yet.{" "}
              <Link href="/design/inbox" className={ui.link}>
                Connect one in Email
              </Link>
              , or{" "}
              <button type="button" className={ui.link} disabled={busy !== null} onClick={() => void connect()}>
                connect a Gmail here
              </button>
              .
            </p>
          ) : (
            <>
              <label className={clsx(ui.label, "mt-3")} htmlFor="lead-box">
                Where your leads arrive
              </label>
              <select id="lead-box" className={clsx(ui.input, "mt-1.5")} value={box} onChange={(e) => setBox(e.target.value)}>
                {view.mailboxes.map((m) => (
                  <option key={`${m.owner}|${m.address}`} value={`${m.owner}|${m.address}`}>
                    {m.address}
                    {m.owner !== m.address ? ` (connected by ${m.owner})` : ""}
                  </option>
                ))}
              </select>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="text-xs text-muted">
                  {view.mailboxes.length === 1
                    ? "This is the only mailbox connected in your business. To read another, connect it."
                    : "Every mailbox connected in your business. Choose another to change where leads are read from."}
                </p>
                <button
                  type="button"
                  className={clsx(ui.link, "inline-flex items-center gap-1 text-xs")}
                  disabled={busy !== null}
                  onClick={() => void connect()}
                  data-lead-connect
                >
                  <Plus className="size-3.5" aria-hidden /> {busy === "connect" ? "Connecting…" : "Connect another Gmail"}
                </button>
              </div>
              <label className={clsx(ui.label, "mt-4")} htmlFor="lead-label">
                Only emails with this Gmail label <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="lead-label"
                className={clsx(ui.input, "mt-1.5")}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Leads"
                maxLength={60}
              />
              <p className="mt-1.5 text-xs text-muted">
                Leave it blank to read everything coming into the inbox. With a label, automated form emails with it are read too.
              </p>
              <LeadSourcesFields value={sources} onChange={setSources} />
              <div className="mt-5 border-t border-line pt-4" data-lead-happens>
                <p className="text-[15px] font-medium text-ink">What happens to a lead</p>
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-ink-2">
                  A new lead <ArrowRight className="size-3.5 text-muted" aria-hidden /> a customer and a new deal at
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink">Lead</span>
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={ui.label} htmlFor="lead-give">
                      Who the deal is given to
                    </label>
                    <select id="lead-give" className={clsx(ui.input, "mt-1.5")} value={giveTo} onChange={(e) => setGiveTo(e.target.value)}>
                      <option value="">No one yet</option>
                      {view.people.map((m) => (
                        <option key={m.email} value={m.email}>
                          {m.name}
                        </option>
                      ))}
                      {giveTo && !view.people.some((m) => m.email === giveTo) && <option value={giveTo}>{giveTo} (no longer here)</option>}
                    </select>
                    <p className="mt-1.5 text-xs text-muted">
                      {giveTo
                        ? "They own each new deal, so it shows under My deals for them."
                        : "The deal has no owner until someone takes it."}
                    </p>
                  </div>
                  <div>
                    <label className={ui.label} htmlFor="lead-known">
                      An email from someone who already has a deal
                    </label>
                    <select
                      id="lead-known"
                      className={clsx(ui.input, "mt-1.5")}
                      value={known}
                      onChange={(e) => setKnown(e.target.value as KnownChoice)}
                    >
                      {KNOWN_CHOICES.map((k) => (
                        <option key={k} value={k}>
                          {KNOWN_WORDS[k]}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1.5 text-xs text-muted">It is a reply, not a new lead, so it never makes a second deal.</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {s?.on ? (
                  <>
                    {changed && (
                      <button type="button" className={ui.primary} disabled={busy !== null} onClick={() => void save(true)}>
                        Save changes
                      </button>
                    )}
                    <button type="button" className={ui.quiet} disabled={busy !== null} onClick={() => void check()}>
                      <RefreshCw className={clsx("size-4", busy === "check" && "animate-spin")} aria-hidden />
                      {busy === "check" ? "Checking…" : "Check now"}
                    </button>
                    <button type="button" className={ui.quiet} disabled={busy !== null} onClick={() => void save(false)}>
                      Switch off
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" className={ui.primary} disabled={busy !== null || !box} onClick={() => void save(true)}>
                      {busy === "save" ? "Saving…" : "Switch on"}
                    </button>
                    {changed && (
                      <button type="button" className={ui.quiet} disabled={busy !== null} onClick={() => void save(false)}>
                        Save, leave it off
                      </button>
                    )}
                  </>
                )}
              </div>
              <p className="mt-3 text-xs text-muted">
                It starts from when it&rsquo;s switched on (never more than {LOOKBACK_DAYS} days back). Each email takes one Sol credit to
                read; ones passed over by rule take none.
                {view.lastRunAt &&
                  ` Last checked ${when(view.lastRunAt)}${view.lastRun ? `: ${runWords(view.lastRun).replace(/\.$/, "")}` : ""}.`}
              </p>
            </>
          )}
        </div>
      )}

      {said && <p className="mt-4 rounded-xl bg-surface-2 px-4 py-3 text-sm text-ink">{said}</p>}
      {problem && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-ink" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {problem}
        </p>
      )}

      {view && <Recent entries={view.recent} />}
    </div>
  );
}

function Recent({ entries }: { entries: LeadInboxEntry[] }) {
  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <p className="text-[15px] font-medium text-ink">The latest emails</p>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Nothing read yet. Emails show here once it has checked.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate text-ink">{e.subject}</p>
                <p className="truncate text-xs text-muted">
                  {e.from} · {when(e.at)}
                </p>
                <p className={clsx("mt-0.5 text-xs", e.outcome === "taken" ? "text-positive" : "text-ink-2")}>
                  {e.outcome === "taken"
                    ? `New lead${e.customer ? `: ${e.customer}` : ""} · ${e.reason}`
                    : e.jobId
                      ? `${e.customer ? `${e.customer} · ` : ""}${e.reason}`
                      : `Passed over · ${e.reason}`}
                </p>
              </div>
              {e.jobId && (
                <Link href={`/design/deals/${e.jobId}`} className={clsx(ui.link, "shrink-0 text-xs")}>
                  Open deal
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
