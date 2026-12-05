"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Delete, Hash, Loader2, Phone, Sparkles, X } from "lucide-react";
import { ERRAND_LIMITS, ERRAND_WORDS, errandNumber } from "@/lib/domain/design/errand-call";
import { matches } from "@/lib/domain/design/find";
import { STAGE_LABELS } from "@/lib/domain/design/crm";
import { TEAM_ASK_MAX } from "@/lib/domain/voice-agent";
import type { CallerKey } from "@/lib/domain/install-call";
import { askAssistantToCall, callForMe, suggestDealCall, type CallerState } from "@/lib/services/caller";
import { watchAssistantCall } from "@/lib/services/assistant-call";
import { listJobs, type JobLine } from "@/lib/services/crm";

/** A deal picked in the box: the agent rings its customer on the number on their record, and it goes on the deal. */
interface PickedDeal {
  jobId: string;
  customer: string;
  phone: string;
  title: string;
  why: string;
  by: "sol" | "rule" | null;
}

/**
 * The words after a # or / being typed at the end of the box, or null. / finds as the Today box does (box-commands.ts),
 * so "/deal" and "/customer" work too (5 Dec 2026, Martin: "add /").
 */
const hashAt = (text: string): string | null => {
  const m = /(?:^|\s)[#/]([^#/\n]*)$/.exec(text);
  return m ? m[1].replace(/^(deal|customer)\b\s*/i, "") : null;
};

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
  const box = useRef<HTMLTextAreaElement>(null);
  const role = (props.caller.role ?? "sales") as CallerKey;
  // A deal searched with # in the box (5 Dec 2026, Martin): its customer is rung on the deal, with what the deal says.
  const [deal, setDeal] = useState<PickedDeal | null>(null);
  const [jobs, setJobs] = useState<JobLine[] | null>(null);
  const [reading, setReading] = useState(false);
  const typed = deal ? null : hashAt(context);
  const finding = typed !== null;
  const found =
    finding && jobs
      ? jobs
          .filter((j) => j.stage !== "lost" && (!typed.trim() || matches({ words: [j.customerName, j.title, j.address, j.id] }, typed)))
          .slice(0, 6)
      : [];

  useEffect(() => field.current?.focus(), []);
  // The deals are asked for as the pad opens, so # finds them at once; each page shows as it comes.
  useEffect(() => {
    let live = true;
    void listJobs((page) => live && setJobs(page)).then((r) => live && setJobs(r.ok ? r.jobs : []));
    return () => {
      live = false;
    };
  }, []);

  const pick = async (j: JobLine) => {
    setMessage(null);
    setDeal({ jobId: j.id, customer: j.customerName, phone: "", title: j.title, why: "", by: null });
    setContext("");
    setReading(true);
    const res = await suggestDealCall(j.id, role);
    setReading(false);
    if (!res.ok) {
      setDeal((d) => (d && d.jobId === j.id ? { ...d, why: res.message } : d));
      return;
    }
    setDeal((d) => (d && d.jobId === j.id ? { ...d, phone: res.customer.phone, why: res.why, by: res.by } : d));
    setContext((c) => (c.trim() ? c : res.about));
    box.current?.focus();
  };
  const startFinding = () => {
    setContext((c) => (hashAt(c) !== null ? c : `${c}${c && !/\s$/.test(c) ? " " : ""}#`));
    box.current?.focus();
  };

  const press = (k: string) => {
    setMessage(null);
    setDigits((d) => `${d}${k}`.slice(0, 16));
    field.current?.focus();
  };
  const valid = Boolean(errandNumber(digits));
  const ready = (deal ? !reading : valid) && context.trim().length >= ERRAND_LIMITS.contextMin && !busy && !finding;

  const call = async () => {
    if (deal) {
      if (context.trim().length < ERRAND_LIMITS.contextMin) return setMessage({ ok: false, text: ERRAND_WORDS.noContext(name) });
      setBusy(true);
      setMessage(null);
      const res = await askAssistantToCall(deal.jobId, role, context.slice(0, TEAM_ASK_MAX));
      setBusy(false);
      setMessage({ ok: res.ok, text: res.message });
      if (res.ok) {
        watchAssistantCall({ jobId: deal.jobId, name: deal.customer, message: res.message, role });
        setDeal(null);
        setContext("");
      }
      return;
    }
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

        {deal ? (
          <div className="mt-2 flex items-start gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 ring-1 ring-line" data-dial-deal>
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary text-white">
              <Hash className="size-3.5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold text-ink">{deal.customer}</span>
              <span className="block truncate text-[12px] text-muted">
                {deal.title}
                {deal.phone ? ` · ${deal.phone}, on their record` : ""}
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                setDeal(null);
                setContext("");
              }}
              aria-label="Clear the deal and dial a number"
              className="grid size-7 shrink-0 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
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
        )}

        {!deal && (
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
        )}

        <label className="relative mt-4 block">
          <span className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-ink-2">{ERRAND_WORDS.context(name)}</span>
            {!deal && (
              <button
                type="button"
                onClick={startFinding}
                className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-ink-2 ring-1 ring-line hover:text-ink"
              >
                <Hash className="size-3" aria-hidden /> Find a deal
              </button>
            )}
          </span>
          <textarea
            ref={box}
            value={reading ? "" : context}
            disabled={reading}
            onChange={(e) => {
              setMessage(null);
              setContext(e.target.value.slice(0, ERRAND_LIMITS.context));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void call();
            }}
            rows={deal ? 5 : 3}
            placeholder={
              reading
                ? `Reading ${deal?.customer ?? "the deal"}'s deal…`
                : deal
                  ? `What should ${name} do on the call?`
                  : `${ERRAND_WORDS.placeholder} Type # or / to find a deal.`
            }
            className="mt-1 w-full resize-none rounded-2xl bg-surface-2 px-3 py-2 text-[13px] leading-snug text-ink outline-none ring-1 ring-line placeholder:text-muted focus:ring-sun-line"
          />
          {reading && <Loader2 className="absolute bottom-3 right-3 size-4 animate-spin text-muted" aria-hidden />}
          {finding && (
            <div
              role="listbox"
              aria-label="Deals"
              className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-2xl bg-surface shadow-lg ring-1 ring-line"
            >
              {!jobs ? (
                <p className="px-3 py-2 text-[12px] text-muted">Finding your deals…</p>
              ) : found.length === 0 ? (
                <p className="px-3 py-2 text-[12px] text-muted">
                  {typed?.trim() ? "No deal matches that." : "Type a customer, deal or address."}
                </p>
              ) : (
                found.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => void pick(j)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-surface-2"
                  >
                    <Hash className="size-3.5 shrink-0 text-muted" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{j.customerName}</span>
                      <span className="block truncate text-[11px] text-muted">
                        {j.title} · {STAGE_LABELS[j.stage]}
                        {j.address ? ` · ${j.address.split(",")[0]}` : ""}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </label>
        {deal && !reading && deal.why && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-snug text-muted">
            {deal.by === "sol" && <Sparkles className="mt-0.5 size-3 shrink-0 text-sun-line" aria-hidden />}
            <span>
              {deal.by === "sol" ? "Sol read the deal: " : deal.by === "rule" ? "From the deal: " : ""}
              {deal.why} Change what {name} will do as you like.
            </span>
          </p>
        )}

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
          {deal ? `Call ${deal.customer.split(" ")[0]} with ${name}` : ERRAND_WORDS.call(name)}
        </button>
        {message && (
          <p role="status" className={clsx("mt-2 text-center text-[12px]", message.ok ? "text-positive" : "text-ink")}>
            {message.text}
          </p>
        )}
        <p className="mt-3 text-center text-[11px] leading-snug text-muted">
          {deal
            ? `${name} rings them on the number on their record, in calling hours, and the call goes on the deal.`
            : ERRAND_WORDS.note(name)}
        </p>
      </div>
    </div>
  );
}
