"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import Link from "next/link";
import { ArrowUp, ArrowUpRight, ChevronDown, ChevronUp, MessageSquare, Phone, PhoneOff, PhoneOutgoing, X } from "lucide-react";
import { TEXT_MAX } from "@/lib/domain/design/contact-reach";
import {
  callerDetail,
  callerLabel,
  callNowWords,
  chatOpensBeside,
  chatTurnsToCall,
  clockWords,
  joinRuns,
  phaseWords,
  TEAM_NOTE_MAX,
  teamLineWords,
  type LiveCaller,
  type LiveLine,
  type LivePhase,
} from "@/lib/domain/live-call";
import { callInitials } from "@/lib/domain/design/rail-calls";
import { LAUNCH_MARKET } from "@/lib/domain/market";
import { CALL_HEADLINES, TEAM_ASK_MAX } from "@/lib/domain/voice-agent";
import {
  callNowInstead,
  endAssistantCall,
  stopWatching,
  tellAssistant,
  useCallDocked,
  useLiveCall,
  useWatchedCall,
} from "@/lib/services/assistant-call";
import { askAssistantToCallBack, loadDealTexts, textCustomer, useCallerInfo, type CallerState, callerFor } from "@/lib/services/caller";
import { coachOpenNow, openCoach, openCoachBeside } from "@/lib/services/coaching";
import { OtherCallsStrip } from "./live-calls";
import { PRACTICE_ID } from "@/lib/domain/design/practice-call";
import { CallerAvatar } from "./settings-caller";
import { DictateButton, withSpoken } from "./dictate";

/**
 * The window that opens when a call is handed to the phone assistant (12 Nov 2026, Martin): its face and name, where
 * the call stands, how long it has run, and what is being said as it is said. Bottom right of every page while a call
 * is watched (mounted once in the shell); closing it leaves the call going. While the call is on, the window pulses in the
 * signal colour with the clock lit, and the team can type to the assistant: an answer to give, or something to mention
 * (or, ticked, words to say as typed).
 */
/** The calls whose chat has been opened beside them, and the ended calls the chat has been turned to: once each. */
const besideDone = new WeakSet<object>();
const turnedTo = new Set<string>();

export function AssistantCallWindow() {
  const watched = useWatchedCall();
  const docked = useCallDocked();
  if (!watched || docked || typeof document === "undefined") return null;
  return createPortal(
    // Drawn on the page body, outside the shell: the wrapper brings the business theme's colours and draws nothing.
    <div className="theme-studio contents">
      <div className="fixed bottom-20 right-4 z-[85] w-[min(23rem,calc(100vw-2rem))] lg:bottom-6 lg:right-6 print:hidden">
        <CallPanel />
      </div>
    </div>,
    document.body,
  );
}

/**
 * The watched call itself (17 Nov 2026, Martin: a call should say it's in progress, pulse while it is, and be a colour
 * of its own so it's known at a glance; and open joined to the agent's chat). Its header is the call green while it
 * rings or is on, with "Call in progress" and the clock; graphite once over. `docked`, it fills the side of the
 * agent's chat window it emerged from (CoachWindow); else it is a window of its own, bottom right.
 */
export function CallPanel({ docked = false }: { docked?: boolean }) {
  const watched = useWatchedCall();
  const assistants = useCallerInfo();
  const { call, loaded } = useLiveCall(watched?.jobId ?? null);
  // A booking call is the admin assistant's: its face and name, once the call (or the hand-over) says so.
  const caller = callerFor(assistants, call?.role ?? watched?.role);
  const [folded, setFolded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const startedAt = call && call.phase === "on-call" && call.startedAgo !== null ? call.receivedAt - call.startedAgo : null;
  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setElapsed(Date.now() - startedAt);
    const t = window.setInterval(tick, 1000);
    const first = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(first);
    };
  }, [startedAt]);

  const lines: LiveLine[] = call ? joinRuns(call.lines) : [];
  const said = lines.length + (call?.partial ? 1 : 0);
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [said, call?.partial?.text, folded]);

  // The agent's chat opens beside its call by itself, and turns to the call once it ends (1 Dec 2026, Martin: "Talk
  // it over" was hard to find; "when a live call occurs i would prefer that there were a chat box to its left by
  // default"). Once a call watched, so a chat closed by hand stays closed.
  const role = call?.role ?? watched?.role ?? "sales";
  const callPhase = call?.phase ?? null;
  const transcriptId = call?.transcriptId ?? null;
  const talkOver = (call?.role ?? "sales") === "sales" && assistants.caller.named;
  const who = call?.customer || watched?.name || "the customer";
  useEffect(() => {
    if (!watched || !loaded) return;
    const practice = watched.jobId === PRACTICE_ID;
    if (chatOpensBeside({ practice, width: window.innerWidth, done: besideDone.has(watched), phase: callPhase })) {
      besideDone.add(watched);
      openCoachBeside(role);
      return;
    }
    besideDone.add(watched);
    const chat = coachOpenNow();
    const turns = chatTurnsToCall({
      ended: callPhase === "ended",
      transcriptId,
      done: transcriptId ? turnedTo.has(transcriptId) : true,
      chat: chat ? { role: chat.role ?? "sales", aboutCall: Boolean(chat.call) } : null,
      role,
    });
    if (!practice && talkOver && turns && transcriptId) {
      turnedTo.add(transcriptId);
      openCoach(
        {
          jobId: watched.jobId,
          transcriptId,
          about: `The call with ${who}, ${new Date().toLocaleDateString("en-AU", { day: "numeric", month: "short" })}`,
        },
        role,
      );
    }
  }, [watched, loaded, role, callPhase, transcriptId, talkOver, who]);

  if (!watched) return null;

  // A practice call with the member themself (domain/design/practice-call.ts): no deal, so nothing to do after it.
  const practice = watched.jobId === PRACTICE_ID;
  const customer = call?.customer || watched.name || "the customer";
  // A call the agent makes for the member to another number from its dial pad (errand-call.ts) is shown as a practice
  // call is, with the number in place of "you".
  const self = practice && customer === "you";
  const other = self ? "You" : customer;
  const phase = call?.phase ?? "lined-up";
  const live = phase === "ringing" || phase === "on-call";
  const onCall = phase === "on-call";
  const time = phase === "on-call" ? clockWords(elapsed) : phase === "ended" && call?.ranFor ? clockWords(call.ranFor) : null;
  const outcome = phase === "ended" && call?.outcome ? `${CALL_HEADLINES[call.outcome]}${call.booked ? ` · ${call.booked}` : ""}` : null;
  const status = onCall
    ? "Call in progress"
    : phase === "ringing"
      ? "Ringing"
      : phase === "ended"
        ? "Call ended"
        : phase === "trying-again"
          ? "Will try again"
          : "Call lined up";
  const open = docked || !folded;

  return (
    <section
      aria-label={`${caller.name}'s call`}
      className={clsx(
        "flex flex-col overflow-hidden bg-surface",
        docked ? "call-emerge h-full w-[22rem] shrink-0 border-r border-line" : "rounded-2xl shadow-lift",
        !docked && (live ? "ring-2 ring-call" : "ring-1 ring-line"),
      )}
    >
      <header className={clsx("relative shrink-0 px-4 py-3 text-white", live ? "bg-call" : "bg-primary")}>
        {/* While it rings or is on, a slow pulse across the header: plain that a call is under way. */}
        {live && <span className="pointer-events-none absolute inset-0 animate-pulse bg-white/15 motion-reduce:animate-none" aria-hidden />}
        <div className="relative flex items-center gap-2">
          <span className="flex min-w-0 flex-1 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
            <span className="relative flex size-2.5 shrink-0" aria-hidden>
              {live && <span className="absolute inset-0 animate-ping rounded-full bg-white motion-reduce:animate-none" />}
              <span className={clsx("relative size-2.5 rounded-full", live ? "bg-white" : "bg-white/40")} />
            </span>
            <span className="truncate">{status}</span>
          </span>
          {time && <span className="shrink-0 text-base font-semibold tabular-nums">{time}</span>}
          {!docked && (
            <button
              type="button"
              onClick={() => setFolded((f) => !f)}
              aria-label={folded ? "Show the conversation" : "Fold away"}
              className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-white/15"
            >
              {folded ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
            </button>
          )}
          <button
            type="button"
            onClick={stopWatching}
            aria-label={live ? "Close (the call carries on)" : "Close"}
            title={live ? "Close (the call carries on)" : "Close"}
            className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-white/15"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="relative mt-2.5 flex items-center gap-3">
          <span className="relative shrink-0">
            {live && <span className="absolute -inset-1 animate-ping rounded-full bg-white/30 motion-reduce:animate-none" aria-hidden />}
            <CallerAvatar caller={caller} size={40} className="relative ring-2 ring-white/30" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {caller.name} <span className="font-normal text-white/75">with</span> {self ? "you" : customer}
            </p>
            <p className="truncate text-xs text-white/75">{self ? "Your practice call" : phaseWords(phase, customer, call?.inbound)}</p>
          </div>
        </div>
      </header>

      {open && (
        <>
          {!practice && <TalkingTo who={call?.who} name={customer} phase={phase} jobId={watched.jobId} />}
          {!practice && <OtherCallsStrip jobId={watched.jobId} />}
          {outcome && <p className="border-b border-line bg-surface-2 px-4 py-2 text-sm font-semibold text-ink">{outcome}</p>}
          <div
            ref={list}
            aria-live="polite"
            className={clsx("min-h-24 space-y-2 overflow-y-auto px-4 py-3", docked ? "flex-1" : "max-h-[min(20rem,45dvh)]")}
          >
            {said === 0 ? (
              <p className="py-4 text-center text-sm text-muted">
                {!loaded
                  ? "Lining up the call…"
                  : phase === "lined-up"
                    ? watched.message
                    : phase === "ringing"
                      ? `Waiting for ${self ? "you" : customer} to answer…`
                      : phase === "trying-again"
                        ? `${caller.name} will try ${customer} again later.`
                        : phase === "ended"
                          ? "Nothing was said on this call."
                          : "Listening…"}
              </p>
            ) : (
              <>
                {lines.map((l, i) => (
                  <Bubble key={i} line={l} assistant={caller.name} customer={other} />
                ))}
                {call?.partial && <Bubble line={call.partial} assistant={caller.name} customer={other} saying />}
              </>
            )}
          </div>
          {call?.canSteer && <TellBox jobId={watched.jobId} assistant={caller.name} />}
          {call?.canCallNow && !practice && <CallNow jobId={watched.jobId} customer={customer} outOfHours={Boolean(call.outOfHours)} />}
          {call?.canEnd && <HangUp jobId={watched.jobId} assistant={caller.name} customer={self ? "you" : customer} />}
          {!call?.canSteer && phase !== "ended" && (
            <p className="border-t border-line px-4 py-2 text-[11px] text-muted">
              Words appear as they&apos;re said, transcribed by machine. Closing this leaves the call going.
            </p>
          )}
          {!practice && (
            <AfterCall
              key={watched.jobId}
              jobId={watched.jobId}
              customer={customer}
              caller={caller}
              ended={phase === "ended"}
              // Calling back and talking the call over are the sales assistant's, once it is set up.
              sales={(call?.role ?? "sales") === "sales" && assistants.caller.named}
              callsOn={assistants.callsOn}
              textsOn={assistants.textsOn}
              transcriptId={call?.transcriptId ?? null}
            />
          )}
        </>
      )}
    </section>
  );
}

/**
 * A deal's call inside the assistant's own window (14 Nov 2026, Martin: the call's window "should be a part and not
 * separate to the overall chat"): where the call stands, its clock, what is said as it is said, the box to tell the
 * assistant something and Hang up, as one card in the deal's pane. Nothing is shown once the call is over: it is in
 * the deal's list of calls from then on (`onEnded` says when to read that list again).
 */
export function CallInPane({
  jobId,
  customer: given,
  waiting,
  onEnded,
}: {
  jobId: string;
  customer: string;
  waiting: string;
  onEnded?: () => void;
}) {
  const assistants = useCallerInfo();
  const { call, loaded } = useLiveCall(jobId);
  const caller = callerFor(assistants, call?.role);
  const [elapsed, setElapsed] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const startedAt = call && call.phase === "on-call" && call.startedAgo !== null ? call.receivedAt - call.startedAgo : null;
  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setElapsed(Date.now() - startedAt);
    const t = window.setInterval(tick, 1000);
    const first = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(first);
    };
  }, [startedAt]);

  const lines: LiveLine[] = call ? joinRuns(call.lines) : [];
  const said = lines.length + (call?.partial ? 1 : 0);
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [said, call?.partial?.text]);

  const over = call?.phase === "ended";
  useEffect(() => {
    if (over) onEnded?.();
    // Told once, as the call ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  if (over || (loaded && !call)) return null;
  const customer = call?.customer || given || "the customer";
  const phase = call?.phase ?? "lined-up";
  const live = phase === "ringing" || phase === "on-call";
  const onCall = phase === "on-call";
  return (
    <section
      aria-label={`${caller.name}'s call with ${customer}`}
      className={clsx("mb-3 overflow-hidden rounded-xl bg-surface", live ? "ring-2 ring-call" : "ring-1 ring-line")}
    >
      <header className={clsx("flex items-center gap-2.5 px-3 py-2 text-white", live ? "bg-call" : "bg-primary")}>
        <span className="relative shrink-0">
          {live && <span className="absolute -inset-0.5 animate-ping rounded-full bg-white/40 motion-reduce:animate-none" aria-hidden />}
          <CallerAvatar caller={caller} size={26} className="relative ring-2 ring-white/20" />
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-semibold">
          {caller.name} {phaseWords(phase, customer, call?.inbound)}
        </p>
        {onCall && <span className="shrink-0 text-sm font-semibold tabular-nums">{clockWords(elapsed)}</span>}
      </header>
      <TalkingTo who={call?.who} name={customer} phase={phase} jobId={jobId} />
      <div ref={list} aria-live="polite" className="max-h-64 min-h-16 space-y-2 overflow-y-auto px-3 py-2.5">
        {said === 0 ? (
          <p className="py-3 text-center text-sm text-muted">
            {!loaded
              ? "Looking for the call…"
              : phase === "lined-up"
                ? waiting
                : phase === "ringing"
                  ? `Waiting for ${customer} to answer…`
                  : phase === "trying-again"
                    ? `${caller.name} will try ${customer} again later.`
                    : "Listening…"}
          </p>
        ) : (
          <>
            {lines.map((l, i) => (
              <Bubble key={i} line={l} assistant={caller.name} customer={customer} />
            ))}
            {call?.partial && <Bubble line={call.partial} assistant={caller.name} customer={customer} saying />}
          </>
        )}
      </div>
      {call?.canSteer && <TellBox jobId={jobId} assistant={caller.name} />}
      {call?.canCallNow && <CallNow jobId={jobId} customer={customer} outOfHours={Boolean(call.outOfHours)} />}
      {call?.canEnd && <HangUp jobId={jobId} assistant={caller.name} customer={customer} />}
    </section>
  );
}

/**
 * Who the assistant is talking to (1 Dec 2026, Martin: "show who the caller is, so i can see who its talking to"): the
 * person's initials, whole name, the number the call is on, and their deal and suburb, under the call's header. The
 * name opens their deal. Until the server has said who, the name the call was handed over with stands in.
 */
function TalkingTo({ who, name, phase, jobId }: { who?: LiveCaller; name: string; phase: LivePhase; jobId: string }) {
  // Someone not in the contacts has no name: the number they are on is the headline, and isn't said twice under it.
  const unknown = who ? !who.known : false;
  const full = unknown ? who?.number || "Unknown number" : who?.name || name;
  const number = unknown ? "" : (who?.number ?? "");
  const detail = who ? callerDetail(who) : "";
  const live = phase === "ringing" || phase === "on-call";
  return (
    <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-2.5" data-talking-to>
      <span
        className={clsx(
          "grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold",
          live ? "bg-call text-white" : "bg-surface-2 text-ink ring-1 ring-line",
        )}
        aria-hidden
      >
        {unknown ? <Phone className="size-4" /> : callInitials(full)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          {callerLabel(phase, Boolean(who?.inbound), !unknown)}
        </p>
        <Link
          href={`/design/deals/${jobId}`}
          className={clsx("block truncate text-[15px] font-semibold leading-tight text-ink hover:underline", unknown && "tabular-nums")}
        >
          {full}
        </Link>
        {(number || detail) && (
          <p className="truncate text-xs text-muted">
            {number && <span className="tabular-nums text-ink">{number}</span>}
            {number && detail ? " · " : ""}
            {detail}
          </p>
        )}
      </div>
    </div>
  );
}

const PILL =
  "tap-area inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-line hover:ring-sun-line";

/**
 * What to do from a call (13 Nov 2026, Martin: a finished call was only a log, "pointless"): open its deal at any
 * time, and once it is over, have the assistant ring back to ask or confirm the one thing it missed, text the
 * customer, or talk the call over with the assistant. A call back is lined up as any call is (calling hours, the
 * number on the record), with what to ask written on the deal; this window then follows that call.
 */
export function AfterCall(p: {
  jobId: string;
  customer: string;
  caller: CallerState;
  ended: boolean;
  sales: boolean;
  callsOn: boolean;
  textsOn: boolean;
  transcriptId: string | null;
  /** Told once a call back is lined up or a text has gone. */
  onDone?: () => void;
}) {
  const [doing, setDoing] = useState<"back" | "text" | null>(null);
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const name = p.caller.name;
  // A text is signed by the member or by the agent (26 Nov 2026, Martin); each sign-off read from the server.
  const agentKey = p.caller.role ?? "sales";
  const [signAs, setSignAs] = useState<"me" | "agent">("me");
  const [signOffs, setSignOffs] = useState<{ me: string; agent: string } | null>(null);
  useEffect(() => {
    if (doing !== "text" || signOffs) return;
    let live = true;
    void Promise.all([loadDealTexts(p.jobId), p.caller.named ? loadDealTexts(p.jobId, agentKey) : null]).then(([me, agent]) => {
      if (!live || !me.ok) return;
      setSignOffs({ me: me.signOff, agent: agent && agent.ok ? agent.signOff : "" });
    });
    return () => {
      live = false;
    };
  }, [doing, signOffs, p.jobId, p.caller.named, agentKey]);
  const signOff = signOffs ? (signAs === "agent" && signOffs.agent ? signOffs.agent : signOffs.me) : "";
  const pick = (d: "back" | "text") => {
    setDoing((now) => (now === d ? null : d));
    setWords("");
    setNote(null);
  };
  const send = async () => {
    const t = words.trim();
    if (!t || busy || !doing) return;
    setBusy(true);
    setNote(null);
    const res =
      doing === "back"
        ? await askAssistantToCallBack(p.jobId, t)
        : await textCustomer(p.jobId, t, signAs === "agent" && p.caller.named ? agentKey : undefined);
    setBusy(false);
    setNote({ ok: res.ok, text: res.message });
    if (!res.ok) return;
    setWords("");
    setDoing(null);
    p.onDone?.();
  };
  const off = doing === "back" ? !p.callsOn : doing === "text" ? !p.textsOn : false;
  return (
    <div className="border-t border-line px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {p.ended && p.sales && (
          <button
            type="button"
            onClick={() => pick("back")}
            aria-expanded={doing === "back"}
            className={clsx(PILL, doing === "back" ? "bg-sun" : "bg-surface")}
          >
            <PhoneOutgoing className="size-3.5" aria-hidden />
            Call back to ask
          </button>
        )}
        {p.ended && (
          <button
            type="button"
            onClick={() => pick("text")}
            aria-expanded={doing === "text"}
            className={clsx(PILL, doing === "text" ? "bg-sun" : "bg-surface")}
          >
            <MessageSquare className="size-3.5" aria-hidden />
            Text {p.customer}
          </button>
        )}
        {p.ended && p.sales && p.transcriptId && (
          <button
            type="button"
            onClick={() =>
              openCoach({
                jobId: p.jobId,
                transcriptId: p.transcriptId!,
                about: `The call with ${p.customer}, ${new Date().toLocaleDateString("en-AU", { day: "numeric", month: "short" })}`,
              })
            }
            className={clsx(PILL, "bg-surface")}
          >
            <CallerAvatar caller={p.caller} size={16} />
            Talk it over with {name}
          </button>
        )}
        <Link href={`/design/deals/${encodeURIComponent(p.jobId)}`} className={clsx(PILL, "bg-surface-2")}>
          Open deal
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
      {doing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
          className="mt-2"
        >
          <textarea
            value={words}
            onChange={(e) => setWords(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={2}
            autoFocus
            disabled={off}
            maxLength={doing === "back" ? TEAM_ASK_MAX : TEXT_MAX}
            placeholder={doing === "back" ? `What should ${name} ask or confirm?` : `Your text to ${p.customer}…`}
            aria-label={doing === "back" ? `What ${name} should ask on the call back` : `A text to ${p.customer}`}
            className="w-full resize-none rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink outline-none ring-1 ring-line placeholder:text-muted focus:ring-sun-line disabled:text-muted"
          />
          {doing === "text" && !off && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
              <span>Sign off as</span>
              {(p.caller.named ? (["me", "agent"] as const) : (["me"] as const)).map((who) => (
                <button
                  key={who}
                  type="button"
                  onClick={() => setSignAs(who)}
                  aria-pressed={signAs === who}
                  className={clsx(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ring-1",
                    signAs === who ? "bg-ink text-white ring-ink" : "bg-surface text-ink ring-line hover:ring-sun-line",
                  )}
                >
                  {who === "agent" && <CallerAvatar caller={p.caller} size={14} />}
                  {who === "me" ? "Me" : name}
                </button>
              ))}
              {signOff && <span className="basis-full">Ends: {signOff.replace(/\n/g, " ")}</span>}
            </div>
          )}
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <p className="text-[11px] text-muted">
              {off
                ? doing === "back"
                  ? "Calls from your phone assistant aren't switched on yet."
                  : "Texts aren't switched on yet."
                : doing === "back"
                  ? `${name} rings ${p.customer} back in calling hours, asks this and writes the answer on the deal.`
                  : "It goes as typed, to the mobile on their record. Replies aren't read here yet."}
            </p>
            <button
              type="submit"
              disabled={off || busy || !words.trim()}
              className="shrink-0 rounded-full bg-sun-line px-3.5 py-1.5 text-xs font-semibold text-white disabled:bg-line disabled:text-muted"
            >
              {busy ? "Sending…" : doing === "back" ? `Have ${name} call back` : "Send text"}
            </button>
          </div>
        </form>
      )}
      {note && <p className={clsx("pt-1.5 text-[11px]", note.ok ? "text-positive" : "text-danger")}>{note.text}</p>}
      {p.ended && !doing && !note && <p className="pt-1.5 text-[11px] text-muted">The call and its summary are on the deal.</p>}
    </div>
  );
}

/**
 * Hanging up on the assistant's call (13 Nov 2026, Martin: in case it says something I don't agree with). One press asks
 * "End the call?", a second ends it; nothing more is tried on that run.
 */
function HangUp({ jobId, assistant, customer }: { jobId: string; assistant: string; customer: string }) {
  const [sure, setSure] = useState(false);
  const [ending, setEnding] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!sure) return;
    const t = window.setTimeout(() => setSure(false), 5000);
    return () => window.clearTimeout(t);
  }, [sure]);
  const end = async () => {
    if (!sure) return setSure(true);
    setEnding(true);
    setProblem(null);
    const res = await endAssistantCall(jobId);
    setEnding(false);
    setSure(false);
    if (!res.ok) setProblem(res.message);
  };
  return (
    <div className="border-t border-line px-3 py-2">
      <button
        type="button"
        onClick={() => void end()}
        disabled={ending}
        className={clsx(
          "flex w-full items-center justify-center gap-2 rounded-full py-2 text-sm font-semibold transition-colors",
          sure ? "bg-danger text-white" : "bg-danger/10 text-danger hover:bg-danger/15",
        )}
      >
        <PhoneOff className="size-4" aria-hidden />
        {ending ? "Ending the call…" : sure ? `Yes, end ${assistant}'s call with ${customer}` : "Hang up"}
      </button>
      {problem && <p className="px-1 pt-1 text-[11px] text-danger">{problem}</p>}
    </div>
  );
}

/**
 * Ring a waiting call now (14 Nov 2026, Martin: "I need to be able to force the call"): one press asks, a second rings.
 * Outside calling hours the second press says so, with the time, since ringing then is the team's own decision.
 */
function CallNow({ jobId, customer, outOfHours }: { jobId: string; customer: string; outOfHours: boolean }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (!sure) return;
    const t = window.setTimeout(() => setSure(false), 6000);
    return () => window.clearTimeout(t);
  }, [sure]);
  const ring = async () => {
    if (!sure) return setSure(true);
    setBusy(true);
    setProblem(null);
    const res = await callNowInstead(jobId);
    setBusy(false);
    setSure(false);
    if (!res.ok) setProblem(res.message);
  };
  const timeNow = new Date().toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit", timeZone: LAUNCH_MARKET.timeZone });
  return (
    <div className="border-t border-line px-3 py-2">
      <button
        type="button"
        onClick={() => void ring()}
        disabled={busy}
        className={clsx(
          "flex w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition-colors",
          sure ? "bg-sun-line text-white" : "bg-primary text-white hover:opacity-90",
        )}
      >
        <PhoneOutgoing className="size-4 shrink-0" aria-hidden />
        {busy ? "Ringing…" : sure ? callNowWords({ customer, outOfHours, timeNow }) : "Call now"}
      </button>
      {problem && <p className="px-1 pt-1 text-[11px] text-danger">{problem}</p>}
    </div>
  );
}

/** Typing to the assistant mid-call: something to work in, or (ticked) words to say as typed. */
function TellBox({ jobId, assistant }: { jobId: string; assistant: string }) {
  const [text, setText] = useState("");
  const [say, setSay] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Words still being heard by the microphone, shown in the box until they're settled.
  const [heard, setHeard] = useState("");
  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    setSending(true);
    setProblem(null);
    const res = await tellAssistant(jobId, t, say);
    setSending(false);
    if (!res.ok) return setProblem(res.message);
    setText("");
    setSay(false);
  };
  return (
    <div className="border-t border-line px-3 py-2.5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="flex items-center gap-2 rounded-full bg-surface-2 py-1 pl-3.5 pr-1 ring-1 ring-line focus-within:ring-sun-line"
      >
        <input
          value={heard ? withSpoken(text, heard) : text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void send();
            }
          }}
          maxLength={TEAM_NOTE_MAX}
          placeholder={say ? `What ${assistant} should say…` : `Tell ${assistant} something…`}
          aria-label={`Tell ${assistant} something during the call`}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
        <DictateButton label={`Speak to ${assistant}`} onWords={(w) => setText((t) => withSpoken(t, w))} onHearing={setHeard} />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Send"
          title="Send (Enter)"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-sun-line text-white disabled:bg-line disabled:text-muted"
        >
          <ArrowUp className="size-4" aria-hidden />
        </button>
      </form>
      <label className="mt-1.5 flex items-center gap-2 px-1 text-[11px] text-muted">
        <input type="checkbox" checked={say} onChange={(e) => setSay(e.target.checked)} className="size-3.5 accent-[var(--sun-line)]" />
        Have {assistant} say it word for word
      </label>
      {problem ? (
        <p className="px-1 pt-1 text-[11px] text-danger">{problem}</p>
      ) : (
        <p className="px-1 pt-1 text-[11px] text-muted">
          {say ? `${assistant} says it next, as typed.` : `Only ${assistant} sees this: an answer to give, or something to mention.`}
        </p>
      )}
    </div>
  );
}

export function Bubble({ line, assistant, customer, saying }: { line: LiveLine; assistant: string; customer: string; saying?: boolean }) {
  if (line.role === "team" || line.role === "team-say" || line.role === "team-end")
    return (
      <div className="flex flex-col items-center">
        <p className="max-w-[90%] rounded-xl bg-sun px-3 py-1.5 text-center text-xs leading-snug text-sun-ink">
          <span className="font-semibold">{teamLineWords(line.role, assistant)}:</span> {line.text}
        </p>
      </div>
    );
  const ours = line.role === "assistant";
  return (
    <div className={clsx("flex flex-col", ours ? "items-start" : "items-end")}>
      <span className="px-1 pb-0.5 text-[11px] text-muted">{ours ? assistant : customer}</span>
      <p
        className={clsx(
          "max-w-[85%] rounded-2xl px-3 py-1.5 text-sm leading-snug",
          ours ? "bg-surface-2 text-ink" : "bg-primary text-white",
          saying && "opacity-60",
        )}
      >
        {line.text}
        {saying && "…"}
      </p>
    </div>
  );
}
