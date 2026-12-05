"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, CircleAlert, Inbox, Plus, RefreshCw } from "lucide-react";
import {
  checkWords,
  CHECK_EVERY_MINUTES,
  DEFAULT_MAIL_WAIT,
  MAIL_WAITS,
  KNOWN_CHOICES,
  KNOWN_WORDS,
  LOOKBACK_DAYS,
  runWords,
  type KnownChoice,
  type LeadInboxEntry,
} from "@/lib/domain/design/lead-inbox";
import { connectGmailHere } from "@/lib/services/inbox";
import { mailStateWords, movesFor, solSignOff, type MailItem, type MailMove } from "@/lib/domain/design/sol-mailbox";
import {
  checkLeadInbox,
  keepReadingToday,
  loadLeadInbox,
  moveSolMail,
  passOverSender,
  saveLeadInbox,
  type LeadInboxView,
} from "@/lib/services/lead-inbox";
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
  const [answers, setAnswers] = useState(false);
  const [wait, setWait] = useState<number>(DEFAULT_MAIL_WAIT);
  const [sends, setSends] = useState(false);
  const [sources, setSources] = useState<LeadSources>(NO_SOURCES);
  const [busy, setBusy] = useState<"save" | "check" | "connect" | "guard" | null>(null);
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
      setAnswers(res.settings.answers ?? false);
      setWait(res.settings.answerWait ?? DEFAULT_MAIL_WAIT);
      setSends(res.settings.answerSends ?? false);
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
      answers,
      answerWait: wait,
      answerSends: sends,
    });
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setView((v) => (v ? { ...v, settings: res.settings, lastRunAt: res.lastRunAt, lastRun: res.lastRun } : v));
    void refresh();
    setSaid(on && !was ? `Switched on. It checks ${checkWords(hoursWords)}, or press Check now.` : !on && was ? "Switched off." : "Saved.");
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

  /** Reads the page's figures again (the next check, this month's credits) without touching what is being typed. */
  const refresh = async () => {
    const res = await loadLeadInbox();
    if (res.ok)
      setView((v) =>
        v ? { ...v, nextCheckAt: res.nextCheckAt, hoursWords: res.hoursWords, credits: res.credits, lastRunAt: res.lastRunAt } : v,
      );
  };
  const hoursWords = view?.hoursWords ?? "weekdays, 9 am to 5 pm";

  const check = async () => {
    setBusy("check");
    setProblem(null);
    setSaid(null);
    const res = await checkLeadInbox();
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setView((v) => (v ? { ...v, recent: res.recent, mail: res.mail, lastRun: res.run, lastRunAt: new Date().toISOString() } : v));
    void refresh();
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
      answers !== (s.answers ?? false) ||
      wait !== (s.answerWait ?? DEFAULT_MAIL_WAIT) ||
      sends !== (s.answerSends ?? false) ||
      !sameSources(sources, {
        leadSenders: s.leadSenders ?? [],
        ignoreSenders: s.ignoreSenders ?? [],
        leadSubjects: s.leadSubjects ?? [],
        onlyListed: s.onlyListed ?? false,
      }));

  return (
    <div className={clsx(ui.page, "max-w-3xl")}>
      <p className={ui.eyebrow}>Settings · CRM</p>
      <h1 className="mt-2 text-[28px] leading-tight tracking-tight text-ink">Sol&rsquo;s mailbox</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
        Choose the mailbox your enquiries arrive in, or give Sol one of his own, such as sol@yourbusiness.com.au (create it in Google
        Workspace and connect it here). Sol checks it {checkWords(hoursWords)}. He reads what&rsquo;s new there and turns each lead into a
        customer and a deal at Lead, with the email on the deal. If you switch it on, he answers the rest too. He passes over automated
        emails, your own and spam. An existing customer is never changed.
      </p>

      {view?.stopped && (
        <div className="mt-5 rounded-xl border border-sun-line/50 bg-sun/40 p-4" data-lead-inbox-stopped>
          <p className="text-sm leading-relaxed text-ink">{view.stopped.note}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={ui.primary}
              disabled={busy !== null}
              onClick={async () => {
                setBusy("guard");
                const res = await keepReadingToday();
                setBusy(null);
                if (!res.ok) return setProblem(res.message);
                setView((v) => (v ? { ...v, stopped: res.stopped, settings: res.settings } : v));
                setSaid("Sol reads on until midnight. Press Check now to start straight away.");
              }}
            >
              Keep reading today
            </button>
            {view.stopped.sender && (
              <button
                type="button"
                className={ui.quiet}
                disabled={busy !== null}
                onClick={async () => {
                  const sender = view.stopped?.sender;
                  if (!sender) return;
                  setBusy("guard");
                  const res = await passOverSender(sender);
                  setBusy(null);
                  if (!res.ok) return setProblem(res.message);
                  setView((v) => (v ? { ...v, settings: res.settings } : v));
                  setSaid(`${sender} is on your never-a-lead list: Sol passes over its emails without reading them.`);
                }}
              >
                Pass over {view.stopped.sender}
              </button>
            )}
          </div>
        </div>
      )}
      {!view && !problem && <p className="mt-6 text-sm text-muted">Loading…</p>}

      {view && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-start justify-between gap-4">
            <p className="flex items-center gap-2 text-[15px] font-medium text-ink">
              <Inbox className="size-4 text-muted" aria-hidden /> Sol&rsquo;s email address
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
          <SolAddressSteps
            chosen={box.split("|")[1] || null}
            ownMailbox={Boolean(box) && box.split("|")[0] === box.split("|")[1]}
            busy={busy === "connect"}
            disabled={busy !== null}
            onConnect={() => void connect()}
          />
          {view.mailboxes.length === 0 ? null : (
            <>
              <label className={clsx(ui.label, "mt-3")} htmlFor="lead-box">
                The mailbox Sol reads and writes from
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
                    ? "The only mailbox connected in your business."
                    : "Every mailbox connected in your business. Choose Sol's own."}
                </p>
                <button
                  type="button"
                  className={clsx(ui.link, "inline-flex items-center gap-1 text-xs")}
                  disabled={busy !== null}
                  onClick={() => void connect()}
                  data-lead-connect
                >
                  <Plus className="size-3.5" aria-hidden /> {busy === "connect" ? "Connecting…" : "Connect another mailbox"}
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
              <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
                <label className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 accent-[var(--sun-line)]"
                    checked={answers}
                    onChange={(e) => setAnswers(e.target.checked)}
                  />
                  <span>
                    <span className="block text-[15px] font-medium text-ink">Sol answers the rest</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-ink-2">
                      Emails that aren&rsquo;t new leads (a customer writing back, a question, a supplier) are read by Sol, and he writes a
                      reply from {box.split("|")[1] || "this mailbox"}, in the same thread, signed as Sol. Anything about a price, a
                      booking, a fault, a complaint or anything to agree is left for your team. Whoever connected the mailbox is emailed
                      each time. A customer&rsquo;s email still goes on their deal.
                    </span>
                  </span>
                </label>
                {answers && (
                  <fieldset className="mt-3 space-y-2 pl-7" data-mail-mode>
                    <legend className="sr-only">What Sol does with a reply</legend>
                    <label className="flex items-start gap-2.5 text-sm">
                      <input
                        type="radio"
                        name="mail-mode"
                        className="mt-1 accent-[var(--sun-line)]"
                        checked={!sends}
                        onChange={() => setSends(false)}
                      />
                      <span>
                        <span className="font-medium text-ink">Draft each reply for me</span>
                        <span className="block text-ink-2">
                          It waits below, ready to read, change and send. Nothing goes until you press Send.
                        </span>
                      </span>
                    </label>
                    <label className="flex items-start gap-2.5 text-sm">
                      <input
                        type="radio"
                        name="mail-mode"
                        className="mt-1 accent-[var(--sun-line)]"
                        checked={sends}
                        onChange={() => setSends(true)}
                      />
                      <span>
                        <span className="font-medium text-ink">Let Sol send them himself</span>
                        <span className="block text-ink-2">
                          Once you trust his replies. Each waits a while first, in your sending hours, so you can hold, change or stop it.
                        </span>
                      </span>
                    </label>
                    <p className="text-xs text-muted">Each reply takes 3 Sol credits.</p>
                  </fieldset>
                )}
                {answers && sends && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 pl-7 text-sm text-ink-2">
                    <label htmlFor="mail-wait">A reply waits</label>
                    <select
                      id="mail-wait"
                      className={clsx(ui.input, "w-auto py-1.5")}
                      value={wait}
                      onChange={(e) => setWait(Number(e.target.value))}
                    >
                      {MAIL_WAITS.map((m) => (
                        <option key={m} value={m}>
                          {m} minutes
                        </option>
                      ))}
                    </select>
                    <span>before Sol sends it.</span>
                  </div>
                )}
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
              {s?.on && (
                <p className="mt-1.5 text-xs text-ink-2" data-lead-inbox-expect>
                  {view.nextCheckAt ? (
                    <>
                      Next check <span className="font-medium text-ink">{when(view.nextCheckAt)}</span>.{" "}
                    </>
                  ) : null}
                  New leads become deals within about {CHECK_EVERY_MINUTES} minutes in your business hours.
                  {view.credits && (
                    <>
                      {" "}
                      This month Sol&rsquo;s email work has taken{" "}
                      <span className="font-medium text-ink">
                        {view.credits.credits} Sol credit{view.credits.credits === 1 ? "" : "s"}
                      </span>
                      .
                    </>
                  )}
                </p>
              )}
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

      {view && (view.mail ?? []).length > 0 && (
        <SolReplies
          items={view.mail}
          sends={s?.answerSends ?? false}
          onChange={(mail) => setView((v) => (v ? { ...v, mail } : v))}
          onProblem={setProblem}
        />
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
                <p className={clsx("mt-0.5 text-xs", e.outcome === "skipped" ? "text-ink-2" : "text-positive")}>
                  {e.outcome === "answered"
                    ? e.reason
                    : e.outcome === "taken"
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

const MOVE_WORDS: Record<MailMove, string> = {
  send: "Send now",
  hold: "Hold",
  release: "Let Sol send it",
  edit: "Change",
  dismiss: "Don't send",
  done: "Done",
};

/** Sol's replies with their countdowns, and the emails he left for the team. */
function SolReplies({
  items,
  sends,
  onChange,
  onProblem,
}: {
  items: MailItem[];
  sends: boolean;
  onChange: (mail: MailItem[]) => void;
  onProblem: (p: string | null) => void;
}) {
  const [, tick] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const move = async (item: MailItem, m: MailMove) => {
    if (m === "edit") return setEditing({ id: item.id, text: item.reply });
    setBusy(item.id);
    onProblem(null);
    const res = await moveSolMail(item.id, m);
    setBusy(null);
    if ("mail" in res && res.mail) onChange(res.mail);
    if (!res.ok) onProblem(res.message);
  };
  const saveEdit = async () => {
    if (!editing) return;
    setBusy(editing.id);
    const res = await moveSolMail(editing.id, "edit", editing.text);
    setBusy(null);
    if ("mail" in res && res.mail) onChange(res.mail);
    if (!res.ok) return onProblem(res.message);
    setEditing(null);
  };

  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <p className="text-[15px] font-medium text-ink">Sol&rsquo;s replies</p>
      <p className="mt-1 text-xs text-muted">Waiting, held and for your team first, then what went.</p>
      <ul className="mt-3 divide-y divide-line">
        {items.map((m) => {
          const words = mailStateWords(m);
          const live = m.state === "counting" || m.state === "held" || m.state === "team" || m.state === "failed";
          return (
            <li key={m.id} className="py-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <button type="button" className="min-w-0 text-left" onClick={() => setOpen(open === m.id ? null : m.id)}>
                  <p className="truncate text-ink">{m.subject}</p>
                  <p className="truncate text-xs text-muted">
                    {m.toName ? `${m.toName} · ` : ""}
                    {m.to}
                    {m.customer ? ` · customer: ${m.customer}` : ""}
                  </p>
                  {m.about && <p className="mt-0.5 text-xs text-ink-2">{m.about}</p>}
                </button>
                <span
                  className={clsx(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                    m.state === "counting" && "bg-sun text-sun-ink",
                    m.state === "team" && "bg-warning-soft text-ink",
                    m.state === "failed" && "bg-warning-soft text-ink",
                    m.state === "sent" && "bg-positive-soft text-positive",
                    (m.state === "held" || m.state === "dismissed") && "bg-surface-2 text-muted",
                  )}
                >
                  {words}
                </span>
              </div>
              {m.problem && live && <p className="mt-1 text-xs text-warning">{m.problem}</p>}
              {(open === m.id || (live && m.state !== "team")) && m.reply && editing?.id !== m.id && (
                <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-canvas p-3 font-sans text-[13px] leading-relaxed text-ink-2">
                  {m.reply}
                  {"\n\n"}
                  <span className="text-muted">{solSignOff("your business")}</span>
                </pre>
              )}
              {editing?.id === m.id && (
                <div className="mt-2">
                  <textarea
                    className={clsx(ui.input, "min-h-40")}
                    value={editing.text}
                    onChange={(e) => setEditing({ id: m.id, text: e.target.value })}
                  />
                  <div className="mt-2 flex gap-2">
                    <button type="button" className={ui.primary} disabled={busy === m.id} onClick={() => void saveEdit()}>
                      Save and hold
                    </button>
                    <button type="button" className={ui.quiet} onClick={() => setEditing(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {movesFor(m.state, sends).length > 0 && editing?.id !== m.id && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {movesFor(m.state, sends).map((mv) => (
                    <button
                      key={mv}
                      type="button"
                      className={clsx(mv === "send" ? ui.primary : ui.quiet, "px-3 py-1.5 text-xs")}
                      disabled={busy === m.id}
                      onClick={() => void move(m, mv)}
                    >
                      {MOVE_WORDS[mv]}
                    </button>
                  ))}
                  {m.jobId && (
                    <Link href={`/design/deals/${m.jobId}`} className={clsx(ui.link, "text-xs")}>
                      Open deal
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * How to give Sol an email address of his own (5 Dec 2026, Martin: "i still cant see how i allocate Sol an email…
 * so that sol can actually be emailing from his own email inbox"): create a user for him in Google Workspace, then
 * sign in to Google as that address here. It becomes a mailbox the business has connected, chosen below.
 */
function SolAddressSteps({
  chosen,
  ownMailbox,
  busy,
  disabled,
  onConnect,
}: {
  chosen: string | null;
  ownMailbox: boolean;
  busy: boolean;
  disabled: boolean;
  onConnect: () => void;
}) {
  const [open, setOpen] = useState(!chosen || ownMailbox);
  return (
    <div className="mt-3" data-sol-address>
      {chosen && (
        <p className="text-sm text-ink-2">
          Sol reads and writes from <span className="font-medium text-ink">{chosen}</span>.
          {ownMailbox && <> That is a person&rsquo;s own mailbox, so his replies come from them. Give Sol an address of his own instead.</>}{" "}
          {!open && (
            <button type="button" className={ui.link} onClick={() => setOpen(true)}>
              Give Sol his own address
            </button>
          )}
        </p>
      )}
      {open && (
        <div className="mt-3 rounded-xl border border-line bg-canvas p-4">
          <p className="text-[15px] font-medium text-ink">Give Sol an email address of his own</p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
            <li>
              <span className="text-ink">Create it.</span> In your Google Workspace admin (admin.google.com, then Users, then Add new user),
              add a user for Sol, such as sol@yourbusiness.com.au. It needs a mailbox of its own (one Workspace licence), not just an alias.
            </li>
            <li>
              <span className="text-ink">Connect it.</span> Press the button below and sign in to Google as that address, not as yourself.
            </li>
            <li>
              <span className="text-ink">Choose it</span> as the mailbox below, then switch on. His replies then come from that address.
            </li>
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className={ui.primary} disabled={disabled} onClick={onConnect} data-connect-sol>
              {busy ? "Connecting…" : "Connect Sol's mailbox"}
            </button>
            {chosen && !ownMailbox && (
              <button type="button" className={ui.link} onClick={() => setOpen(false)}>
                Hide this
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
