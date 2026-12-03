"use client";

import clsx from "clsx";
import { Bell, BellOff, ChevronDown, ChevronUp, PhoneCall, X } from "lucide-react";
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
/** Whether the chime is muted, on this device. */
const QUIET_KEY = "renuabl.design.site-calls-quiet";
/** A call placed longer ago than this when first seen is shown, but not rung for (it was already under way). */
const RING_WITHIN_MS = 90_000;

/** One audio context for the page, made on first use (browsers allow it to sound once the page has been used). */
let audio: AudioContext | null = null;
function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  audio ??= new Ctx();
  return audio;
}

/**
 * The chime for a test call coming in (3 Dec 2026, Martin: "add a sound when a test call comes in"): two soft rising
 * notes, twice, made in the browser (no sound file). Silent where the browser hasn't allowed sound yet.
 */
function chime() {
  const ctx = audioContext();
  if (!ctx) return;
  void ctx.resume().catch(() => {});
  const start = ctx.currentTime + 0.02;
  [0, 0.7].forEach((at) =>
    [659.25, 880].forEach((hz, i) => {
      const t0 = start + at + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(0.18, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.55);
    }),
  );
}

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
 * still being said faded), then how it ended and the summary, with Open in admin. The cross closes one for the visit. A
 * chime sounds as each new call starts ringing; the bell mutes it on this device.
 */
export function SiteCallAlert() {
  const [calls, setCalls] = useState<HqSiteCall[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [folded, setFolded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [quiet, setQuiet] = useState(false);
  const rung = useRef<Set<string>>(new Set());
  const words = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClosed(closedIds());
    setQuiet(localStorage.getItem(QUIET_KEY) === "1");
    // Browsers let a page make sound only after it has been used: the first press or key wakes the audio up.
    const wake = () =>
      void audioContext()
        ?.resume()
        .catch(() => {});
    window.addEventListener("pointerdown", wake, { once: true });
    window.addEventListener("keydown", wake, { once: true });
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
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  // A chime once for each call that starts ringing while the page is open (not one already well under way).
  useEffect(() => {
    const at = new Date();
    let ring = false;
    for (const c of calls) {
      if (rung.current.has(c.id)) continue;
      if (!isLive(siteCallState(c, at))) continue;
      rung.current.add(c.id);
      if (at.getTime() - new Date(c.at).getTime() < RING_WITHIN_MS) ring = true;
    }
    if (ring && !quiet) chime();
  }, [calls, quiet]);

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
          onClick={() => {
            const next = !quiet;
            setQuiet(next);
            localStorage.setItem(QUIET_KEY, next ? "1" : "0");
          }}
          className="grid size-7 place-items-center rounded-full text-ink-2 hover:bg-canvas hover:text-ink"
          aria-label={quiet ? "Turn the call sound on" : "Mute the call sound"}
          title={quiet ? "Sound off" : "Sound on"}
          aria-pressed={!quiet}
        >
          {quiet ? <BellOff className="size-4" aria-hidden /> : <Bell className="size-4" aria-hidden />}
        </button>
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
