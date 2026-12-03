"use client";

import clsx from "clsx";
import { ChevronDown, ChevronUp, PhoneCall, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  SITE_CALL_STATE_WORDS,
  callLengthWords,
  callNumberWords,
  endedWords,
  isLive,
  siteCallState,
  type HqSiteCall,
} from "@/lib/domain/design/hq";
import { clockWords } from "@/lib/domain/live-call";
import { loadSiteCalls } from "@/lib/services/hq";

/** How often staff's page asks for test calls, and how long an ended call's box stays before it goes by itself. */
const EVERY_MS = 4_000;
const KEEP_ENDED_MS = 2 * 60_000;
const CLOSED_KEY = "renuabl.design.site-calls-closed";

const closedIds = (): string[] => {
  try {
    return JSON.parse(sessionStorage.getItem(CLOSED_KEY) ?? "[]");
  } catch {
    return [];
  }
};

/**
 * A homepage test call as it comes in, for RENUABL's staff on every page (3 Dec 2026, Martin: "i also should see the
 * call notification come in, in its own box in the bottom right, the way the default experience is for users"): the
 * number, Ringing or On the call with its clock, the words as they are said (the agent left, the caller right, a line
 * still being said faded), then how it ended and the summary, with Open in admin. The cross closes one for the visit.
 */
export function SiteCallAlert() {
  const [calls, setCalls] = useState<HqSiteCall[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [folded, setFolded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const words = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClosed(closedIds());
    let gone = false;
    const read = () => {
      if (document.visibilityState !== "visible") return;
      void loadSiteCalls().then((res) => !gone && res.ok && setCalls(res.calls));
    };
    read();
    const every = window.setInterval(read, EVERY_MS);
    const tick = window.setInterval(() => setNow(Date.now()), 1_000);
    document.addEventListener("visibilitychange", read);
    return () => {
      gone = true;
      window.clearInterval(every);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", read);
    };
  }, []);

  const at = new Date(now);
  // The newest call that is on, else one that ended in the last two minutes; never one closed this visit.
  const call = calls.find((c) => {
    if (closed.includes(c.id)) return false;
    const s = siteCallState(c, at);
    if (isLive(s)) return true;
    const end = c.endedAt ? new Date(c.endedAt).getTime() : 0;
    return end > 0 && now - end < KEEP_ENDED_MS;
  });
  const lineCount = call ? call.lines.length + (call.partial ? 1 : 0) : 0;
  useEffect(() => {
    const el = words.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lineCount, call?.partial?.text]);

  if (!call) return null;
  const state = siteCallState(call, at);
  const live = isLive(state);
  const clock =
    state === "calling" && call.startedAt
      ? clockWords(now - new Date(call.startedAt).getTime())
      : !live
        ? callLengthWords(call.seconds)
        : "";
  const close = () => {
    const next = [...closed, call.id].slice(-50);
    setClosed(next);
    sessionStorage.setItem(CLOSED_KEY, JSON.stringify(next));
  };
  const ended = endedWords(call.endedReason);

  return (
    <div
      role="status"
      aria-live="polite"
      className={clsx(
        "fixed bottom-4 right-4 z-[60] w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-surface shadow-[0_18px_48px_-12px_rgba(11,11,12,0.45)] ring-1",
        live ? "ring-2 ring-positive" : "ring-line",
      )}
    >
      <div className={clsx("flex items-center gap-3 px-4 py-3", live ? "bg-positive/10" : "bg-surface-2")}>
        <span
          className={clsx(
            "relative grid size-9 shrink-0 place-items-center rounded-full",
            live ? "bg-positive text-white" : "bg-primary text-white",
          )}
        >
          <PhoneCall className="size-4" aria-hidden />
          {live && <span className="absolute inset-0 animate-ping rounded-full bg-positive/40" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Test call · homepage</p>
          <p className="truncate font-semibold tabular-nums text-ink">{callNumberWords(call)}</p>
          <p className="text-xs text-ink-2">
            <span className={clsx("font-medium", live && "text-positive")}>{SITE_CALL_STATE_WORDS[state]}</span>
            {clock && <span className="tabular-nums"> · {clock}</span>}
            {call.agent && <span> · {call.agent}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFolded((f) => !f)}
          className="grid size-7 place-items-center rounded-full text-ink-2 hover:bg-canvas hover:text-ink"
          aria-label={folded ? "Show the call" : "Fold the call"}
        >
          {folded ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
        </button>
        <button
          type="button"
          onClick={close}
          className="grid size-7 place-items-center rounded-full text-ink-2 hover:bg-canvas hover:text-ink"
          aria-label="Close"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {!folded && (
        <div className="px-4 pb-3">
          {call.lines.length || call.partial ? (
            <div ref={words} className="mt-3 max-h-60 space-y-1.5 overflow-y-auto pr-1">
              {[...call.lines, ...(call.partial ? [call.partial] : [])].map((l, i, all) => (
                <p
                  key={i}
                  className={clsx(
                    "max-w-[85%] rounded-2xl px-3 py-1.5 text-[13px] leading-snug",
                    l.role === "assistant" ? "bg-canvas text-ink" : "ml-auto bg-primary text-white",
                    call.partial && i === all.length - 1 && "opacity-60",
                  )}
                >
                  {l.text}
                </p>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-ink-2">{live ? "Waiting for them to answer…" : "Nothing was said on the call."}</p>
          )}
          {!live && (ended || call.summary) && (
            <div className="mt-3 border-t border-line pt-2 text-[13px] text-ink-2">
              {ended && <p className="font-medium text-ink">{ended}</p>}
              {call.summary && <p className="mt-1">{call.summary}</p>}
            </div>
          )}
          <Link
            href="/design/hq?tab=calls"
            className="mt-3 inline-block text-xs font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
          >
            Open in admin
          </Link>
        </div>
      )}
    </div>
  );
}
