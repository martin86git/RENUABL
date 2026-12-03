"use client";

import clsx from "clsx";
import { Bell, BellOff, CalendarCheck, ChevronDown, ChevronUp, Loader2, PhoneCall, Send, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  CALL_BOX,
  SITE_CALL_STATE_WORDS,
  callBoxSize,
  teamLineWords,
  type SiteCallLine,
  callLengthWords,
  callNumberWords,
  endedWords,
  isLive,
  KEEP_BOOKING_MINUTES,
  siteCallState,
  type HqBooking,
  type HqSiteCall,
} from "@/lib/domain/design/hq";
import { clockWords } from "@/lib/domain/live-call";
import { loadSiteCalls, steerSiteCall } from "@/lib/services/hq";

/** How often staff's page asks for test calls, and how long an ended call's box stays before it goes by itself. */
const EVERY_MS = 4_000;
const KEEP_ENDED_MS = 2 * 60_000;
const CLOSED_KEY = "renuabl.design.site-calls-closed";
/** Whether the chime is muted, on this device. */
const QUIET_KEY = "renuabl.design.site-calls-quiet";
/** The live call box's size once dragged, on this device (hq.ts `callBoxSize`). */
const SIZE_KEY = "renuabl.design.site-call-size";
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
  const [bookings, setBookings] = useState<HqBooking[]>([]);
  const [closed, setClosed] = useState<string[]>([]);
  const [folded, setFolded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [quiet, setQuiet] = useState(false);
  const rung = useRef<Set<string>>(new Set());
  const words = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: CALL_BOX.width, height: CALL_BOX.height });

  useEffect(() => {
    const fit = () => {
      let kept: unknown = null;
      try {
        kept = JSON.parse(localStorage.getItem(SIZE_KEY) ?? "null");
      } catch {}
      setSize(callBoxSize(kept, { width: window.innerWidth, height: window.innerHeight }));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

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
      void loadSiteCalls().then((res) => {
        if (gone || !res.ok) return;
        setCalls(res.calls);
        setBookings(res.bookings ?? []);
      });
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
    // And once for each demo booked while the page is open.
    for (const b of bookings) {
      if (rung.current.has(b.id)) continue;
      rung.current.add(b.id);
      if (at.getTime() - new Date(b.at).getTime() < RING_WITHIN_MS) ring = true;
    }
    if (ring && !quiet) chime();
  }, [calls, bookings, quiet]);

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

  const closeId = (id: string) => {
    const next = [...closed, id].slice(-50);
    setClosed(next);
    sessionStorage.setItem(CLOSED_KEY, JSON.stringify(next));
  };
  // Demos booked in the last ten minutes, not closed, as boxes above the call's.
  const booked = bookings
    .filter((b) => !closed.includes(b.id) && now - new Date(b.at).getTime() < KEEP_BOOKING_MINUTES * 60_000)
    .slice(0, 3)
    .map((b) => <BookingBox key={b.id} booking={b} onClose={() => closeId(b.id)} />);
  if (!call) return booked.length ? <div className={clsx(STACK, "w-[min(22rem,calc(100vw-2rem))]")}>{booked}</div> : null;
  const state = siteCallState(call, at);
  const live = isLive(state);
  const clock =
    state === "calling" && call.startedAt
      ? clockWords(now - new Date(call.startedAt).getTime())
      : !live
        ? callLengthWords(call.seconds)
        : "";
  const close = () => closeId(call.id);
  const ended = endedWords(call.endedReason);

  // Dragging the box's top, left or top-left corner (it is pinned bottom right): kept on the device on letting go.
  const drag = (edge: "top" | "left" | "corner") => (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY, ...size };
    let last = size;
    const move = (m: PointerEvent) => {
      last = callBoxSize(
        {
          width: edge === "top" ? start.width : start.width + (start.x - m.clientX),
          height: edge === "left" ? start.height : start.height + (start.y - m.clientY),
        },
        { width: window.innerWidth, height: window.innerHeight },
      );
      setSize(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      localStorage.setItem(SIZE_KEY, JSON.stringify(last));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const resetSize = () => {
    localStorage.removeItem(SIZE_KEY);
    setSize(callBoxSize(null, { width: window.innerWidth, height: window.innerHeight }));
  };

  return (
    <div className={STACK} style={{ width: folded ? "min(22rem, calc(100vw - 2rem))" : size.width }}>
      {booked}
      <div
        role="status"
        aria-live="polite"
        className={clsx(
          "relative w-full overflow-hidden rounded-2xl bg-surface shadow-[0_18px_48px_-12px_rgba(11,11,12,0.45)] ring-1",
          live ? "ring-2 ring-positive" : "ring-line",
        )}
      >
        {!folded && (
          <>
            <div
              onPointerDown={drag("top")}
              onDoubleClick={resetSize}
              title="Drag to resize · double-click to reset"
              className="absolute inset-x-6 top-0 z-10 h-1.5 cursor-ns-resize"
              aria-hidden
            />
            <div
              onPointerDown={drag("left")}
              onDoubleClick={resetSize}
              title="Drag to resize · double-click to reset"
              className="absolute inset-y-6 left-0 z-10 w-1.5 cursor-ew-resize"
              aria-hidden
            />
            <div
              onPointerDown={drag("corner")}
              onDoubleClick={resetSize}
              title="Drag to resize · double-click to reset"
              className="absolute left-0 top-0 z-10 size-4 cursor-nwse-resize"
              aria-hidden
            />
          </>
        )}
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
          <div className="flex min-h-0" style={{ height: size.height }}>
            <TellAgent call={call} live={live} />
            <div className="flex min-w-0 flex-1 flex-col px-4 pb-3">
              {call.lines.length || call.partial ? (
                <div ref={words} className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                  {[...call.lines, ...(call.partial ? [call.partial] : [])].map((l, i, all) => (
                    <Line key={i} line={l} agent={call.agent} faded={Boolean(call.partial) && i === all.length - 1} />
                  ))}
                </div>
              ) : (
                <p className="mt-3 flex-1 text-[13px] text-ink-2">
                  {live ? "Waiting for them to answer…" : "Nothing was said on the call."}
                </p>
              )}
              {!live && (ended || call.summary) && (
                <div className="mt-3 max-h-28 overflow-y-auto border-t border-line pt-2 text-[13px] text-ink-2">
                  {ended && <p className="font-medium text-ink">{ended}</p>}
                  {call.summary && <p className="mt-1">{call.summary}</p>}
                </div>
              )}
              <Link
                href="/design/hq?tab=calls"
                className="mt-3 inline-block self-start text-xs font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
              >
                Open in admin
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Where the boxes stand: bottom right, the newest booking on top and the call's box at the foot. */
const STACK = "fixed bottom-4 right-4 z-[60] flex max-w-[calc(100vw-2rem)] flex-col gap-2";

const atWords = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-AU", { timeZone: "Australia/Melbourne", hour: "numeric", minute: "2-digit" });

/**
 * A demo booked, in a box like a test call's (3 Dec 2026, Martin: "show the call box for demo bookings too"): who and
 * their business, how to reach them, what they asked for, with Open in admin. It goes by itself after ten minutes.
 */
function BookingBox({ booking: b, onClose }: { booking: HqBooking; onClose: () => void }) {
  const who = [b.name, b.business].filter(Boolean).join(" · ") || b.email || "Someone";
  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-2xl bg-surface shadow-[0_18px_48px_-12px_rgba(11,11,12,0.45)] ring-2 ring-sun-line"
    >
      <div className="flex items-center gap-3 bg-sun-line/10 px-4 py-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sun-line text-white">
          <CalendarCheck className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Demo booked · {atWords(b.at)}</p>
          <p className="truncate font-semibold text-ink">{who}</p>
          <p className="truncate text-xs text-ink-2">
            {b.mobile && (
              <a href={`tel:${b.mobile.replace(/\s/g, "")}`} className="hover:text-ink">
                {b.mobile}
              </a>
            )}
            {b.mobile && b.email && " · "}
            {b.email && (
              <a href={`mailto:${b.email}`} className="hover:text-ink">
                {b.email}
              </a>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-7 place-items-center rounded-full text-ink-2 hover:bg-canvas hover:text-ink"
          aria-label="Close"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="px-4 pb-3">
        {b.note && <p className="mt-3 line-clamp-4 whitespace-pre-line text-[13px] text-ink-2">{b.note}</p>}
        <Link
          href="/design/hq?tab=enquiries"
          className="mt-3 inline-block text-xs font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
        >
          Open in admin
        </Link>
      </div>
    </div>
  );
}

/** One line of the call: the agent left, the caller right, what staff told the agent as a quiet note between. */
function Line({ line: l, agent, faded }: { line: SiteCallLine; agent: string | null; faded: boolean }) {
  if (l.role === "team" || l.role === "team-say")
    return (
      <p className="mx-auto max-w-[90%] rounded-xl bg-sun px-3 py-1 text-center text-[12px] italic text-sun-ink">
        {teamLineWords(l, agent)}
      </p>
    );
  return (
    <p
      className={clsx(
        "max-w-[85%] rounded-2xl px-3 py-1.5 text-[13px] leading-snug",
        l.role === "assistant" ? "bg-canvas text-ink" : "ml-auto bg-primary text-white",
        faded && "opacity-60",
      )}
    >
      {l.text}
    </p>
  );
}

/**
 * The box on the left for telling the agent something to mention on the call (3 Dec 2026, Martin: "a chat box to the
 * left hand side, so that i can provide instructions to the voice ai to mention on the call"). A note it works in in its
 * own words under every rule it keeps, or ticked, words it says as written. Only while the call is on.
 */
function TellAgent({ call, live }: { call: HqSiteCall; live: boolean }) {
  const [text, setText] = useState("");
  const [say, setSay] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const agent = call.agent || "the agent";
  const send = async () => {
    const t = text.trim();
    if (!t || busy || !call.canSteer) return;
    setBusy(true);
    setSaid(null);
    const res = await steerSiteCall(call.id, t, say);
    setBusy(false);
    if (res.ok) {
      setText("");
      setSaid({ ok: true, text: say ? `${agent} will say it.` : `${agent} will work it in.` });
    } else setSaid({ ok: false, text: res.message });
  };
  const why = call.canSteer ? null : live ? "You can tell it something once they answer." : "The call has ended.";
  return (
    <form
      className="flex w-56 shrink-0 flex-col gap-2 border-r border-line bg-surface-2/60 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <p className="text-[12px] font-semibold text-ink">Tell {agent}</p>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaid(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void send();
          }
        }}
        disabled={!call.canSteer || busy}
        maxLength={400}
        placeholder={`Something for ${agent} to mention…`}
        className="min-h-0 flex-1 resize-none rounded-lg bg-surface px-2.5 py-2 text-[13px] leading-snug text-ink ring-1 ring-line placeholder:text-muted focus:outline-none focus:ring-sun-line disabled:bg-canvas"
      />
      <label className="flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-2">
        <input
          type="checkbox"
          checked={say}
          onChange={(e) => setSay(e.target.checked)}
          disabled={!call.canSteer || busy}
          className="mt-0.5"
        />
        Have {agent} say it word for word
      </label>
      <button
        type="submit"
        disabled={!call.canSteer || busy || !text.trim()}
        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-primary text-xs font-semibold text-white disabled:bg-surface-2 disabled:text-muted"
      >
        {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Send className="size-3.5" aria-hidden />}
        Send
      </button>
      <p className={clsx("min-h-[2.4em] text-[11px] leading-snug", said && !said.ok ? "text-danger" : "text-muted")}>
        {said?.text ??
          why ??
          (say ? "The caller hears these words as written." : "The caller doesn't hear this. It keeps every rule whatever you write.")}
      </p>
    </form>
  );
}
