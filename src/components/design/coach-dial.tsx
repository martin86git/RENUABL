"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Delete, Loader2, Phone, X } from "lucide-react";
import { ERRAND_LIMITS, ERRAND_WORDS, errandNumber } from "@/lib/domain/design/errand-call";
import type { CallerKey } from "@/lib/domain/install-call";
import { callForMe, type CallerState } from "@/lib/services/caller";

const KEYS: readonly [string, string][] = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
  ["*", ""],
  ["0", "+"],
  ["#", ""],
];

/** The digits as they're typed, spaced as a phone does: 0412 345 678, 03 9123 4567, 1300 123 456. */
function spaced(d: string): string {
  if (/^04/.test(d) || /^1[38]00/.test(d)) return [d.slice(0, 4), d.slice(4, 7), d.slice(7)].filter(Boolean).join(" ");
  if (/^0[2378]/.test(d)) return [d.slice(0, 2), d.slice(2, 6), d.slice(6)].filter(Boolean).join(" ");
  if (/^13/.test(d)) return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join(" ");
  return d;
}

/**
 * The agent's dial pad (5 Dec 2026, Martin: "a iphone style phone pad… enter a phone number in that i want to call. it
 * will then have a chat box so that i can provide context for the call"). The number large, the twelve keys, then what
 * the agent should do on the call, and Call: the agent rings it for the member (domain/design/errand-call.ts) and the
 * live call window opens on it. Typing on the keyboard works too.
 */
export function CoachDial(props: { caller: CallerState; onClose: () => void }) {
  const name = props.caller.name;
  const [digits, setDigits] = useState("");
  const [context, setContext] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => field.current?.focus(), []);

  const press = (k: string) => {
    setMessage(null);
    setDigits((d) => `${d}${k}`.slice(0, 16));
    field.current?.focus();
  };
  const valid = Boolean(errandNumber(digits));
  const ready = valid && context.trim().length >= ERRAND_LIMITS.contextMin && !busy;

  const call = async () => {
    if (!valid) return setMessage({ ok: false, text: ERRAND_WORDS.badNumber });
    if (context.trim().length < ERRAND_LIMITS.contextMin) return setMessage({ ok: false, text: ERRAND_WORDS.noContext(name) });
    setBusy(true);
    setMessage(null);
    const res = await callForMe((props.caller.role ?? "sales") as CallerKey, digits, context);
    setBusy(false);
    setMessage({ ok: res.ok, text: res.message });
    if (res.ok) {
      setDigits("");
      setContext("");
    }
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3" data-coach-dial>
      <div className="mx-auto flex w-full max-w-sm flex-col">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-medium text-ink">{ERRAND_WORDS.title(name)}</p>
          <button
            type="button"
            onClick={props.onClose}
            aria-label={`Back to ${name}'s chat`}
            className="grid size-7 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <label className="mt-2 flex items-center gap-2">
          <span className="sr-only">{ERRAND_WORDS.number}</span>
          <input
            ref={field}
            value={spaced(digits)}
            inputMode="tel"
            autoComplete="off"
            onChange={(e) => {
              setMessage(null);
              setDigits(e.target.value.replace(/[^\d+*#]/g, "").slice(0, 16));
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                props.onClose();
              }
            }}
            placeholder="Enter a number"
            className="h-12 min-w-0 flex-1 bg-transparent text-center text-[28px] font-light tracking-wide tabular-nums text-ink outline-none placeholder:text-[18px] placeholder:text-muted"
          />
          {digits && (
            <button
              type="button"
              onClick={() => setDigits((d) => d.slice(0, -1))}
              aria-label="Delete the last digit"
              className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:text-ink"
            >
              <Delete className="size-5" aria-hidden />
            </button>
          )}
        </label>

        <div className="mx-auto mt-2 grid grid-cols-3 gap-x-5 gap-y-2.5" role="group" aria-label="Dial pad">
          {KEYS.map(([k, letters]) => (
            <button
              key={k}
              type="button"
              onClick={() => press(k)}
              aria-label={k}
              className="flex size-[60px] flex-col items-center justify-center rounded-full bg-surface-2 text-ink transition-colors hover:bg-line active:bg-primary active:text-white"
            >
              <span className="text-[24px] font-light leading-none">{k}</span>
              <span className={clsx("mt-0.5 h-2.5 text-[8px] font-semibold tracking-[0.18em] text-muted", !letters && "opacity-0")}>
                {letters || "·"}
              </span>
            </button>
          ))}
        </div>

        <label className="mt-4 block">
          <span className="text-[12px] font-medium text-ink-2">{ERRAND_WORDS.context(name)}</span>
          <textarea
            value={context}
            onChange={(e) => {
              setMessage(null);
              setContext(e.target.value.slice(0, ERRAND_LIMITS.context));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void call();
            }}
            rows={3}
            placeholder={ERRAND_WORDS.placeholder}
            className="mt-1 w-full resize-none rounded-2xl bg-surface-2 px-3 py-2 text-[13px] leading-snug text-ink outline-none ring-1 ring-line placeholder:text-muted focus:ring-sun-line"
          />
        </label>

        <button
          type="button"
          onClick={() => void call()}
          disabled={!ready}
          className={clsx(
            "mx-auto mt-3 inline-flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white transition-colors",
            ready ? "bg-positive hover:brightness-110" : "bg-muted/60",
          )}
        >
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Phone className="size-4" aria-hidden />}
          {ERRAND_WORDS.call(name)}
        </button>
        {message && (
          <p role="status" className={clsx("mt-2 text-center text-[12px]", message.ok ? "text-positive" : "text-ink")}>
            {message.text}
          </p>
        )}
        <p className="mt-3 text-center text-[11px] leading-snug text-muted">{ERRAND_WORDS.note(name)}</p>
      </div>
    </div>
  );
}
