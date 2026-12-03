"use client";

import clsx from "clsx";
import { useState } from "react";
import {
  SITE_CALL_STATE_WORDS,
  callLengthWords,
  callNumberWords,
  endedWords,
  siteCallState,
  type HqSiteCall,
} from "@/lib/domain/design/hq";
import { LAUNCH_MARKET } from "@/lib/domain/market";
import { ui } from "./design-shell";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", {
    timeZone: LAUNCH_MARKET.timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * RENUABL admin's Test calls (3 Dec 2026, Martin: "test calls from the renuabl.com.au homepage should appear immediately
 * in the admin login"): every call asked for on the homepage, newest first, a call on now at the top in green, then what
 * each came to (how it ended, how long, the summary, and the transcript behind a press).
 */
export function SiteCalls({ calls }: { calls: HqSiteCall[] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!calls.length)
    return (
      <p className={clsx(ui.card, "px-5 py-4 text-sm text-ink-2")}>
        No test calls yet. When someone asks for one on the homepage it shows here straight away.
      </p>
    );
  const now = new Date();
  return (
    <ul className="space-y-2">
      {calls.map((c) => {
        const state = siteCallState(c, now);
        const ended = endedWords(c.endedReason);
        const length = callLengthWords(c.seconds);
        return (
          <li key={c.id} className={clsx(ui.card, "px-5 py-4", state === "calling" && "ring-2 ring-positive")}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-semibold tabular-nums text-ink">{callNumberWords(c)}</p>
              <p className="text-xs text-muted">{when(c.at)}</p>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
              <span
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
                  state === "calling"
                    ? "bg-positive/15 text-positive"
                    : state === "booked"
                      ? "bg-sun text-sun-ink"
                      : "bg-surface-2 text-ink-2",
                )}
              >
                {state === "calling" && <span className="size-1.5 animate-pulse rounded-full bg-positive" aria-hidden />}
                {SITE_CALL_STATE_WORDS[state]}
              </span>
              {c.agent && <span>with {c.agent}</span>}
              {ended && <span>· {ended}</span>}
              {length && <span>· {length}</span>}
            </p>
            {c.summary && <p className="mt-2 text-sm text-ink">{c.summary}</p>}
            {c.transcript && (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setOpen(open === c.id ? null : c.id)}
                  className="text-xs font-medium text-ink-2 underline underline-offset-4 hover:text-ink"
                  aria-expanded={open === c.id}
                >
                  {open === c.id ? "Hide what was said" : "What was said"}
                </button>
                {open === c.id && (
                  <pre className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-[13px] leading-relaxed text-ink-2">
                    {c.transcript}
                  </pre>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
