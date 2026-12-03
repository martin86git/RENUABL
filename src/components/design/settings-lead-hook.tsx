"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Check, CircleAlert, Copy, RefreshCw, Webhook } from "lucide-react";
import { DEFAULT_HOOK_SOURCE, ZAPIER_STEPS, type HookEntry } from "@/lib/domain/design/lead-hook";
import { loadLeadHook, renewLeadHook, saveLeadHook, testLeadHook, type LeadHookView } from "@/lib/services/lead-hook";
import { ui } from "./design-shell";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Australia/Melbourne",
  });

const OUTCOME_WORDS: Record<HookEntry["outcome"], string> = {
  taken: "New lead",
  noted: "Noted on their deal",
  already: "Came in before",
  refused: "Not taken",
};

/**
 * Settings → CRM → Zapier (3 Dec 2026, Martin: "build the lead webhook for Zapier"): the business's private
 * address to give Zapier, a website form or a lead provider; switched on, each lead posted to it is a deal at Lead at
 * once, with no mailbox read and no Sol credit.
 */
export function LeadHookSettings() {
  const [view, setView] = useState<LeadHookView | null>(null);
  const [people, setPeople] = useState<{ email: string; name: string }[]>([]);
  const [source, setSource] = useState("");
  const [giveTo, setGiveTo] = useState("");
  const [busy, setBusy] = useState<"save" | "test" | "renew" | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [renewAsk, setRenewAsk] = useState(false);

  useEffect(() => {
    void loadLeadHook().then((res) => {
      if (!res.ok) return setProblem(res.message);
      setView(res);
      setPeople(res.people);
      setSource(res.settings.source);
      setGiveTo(res.settings.giveTo ?? "");
    });
  }, []);

  const act = async (kind: "save" | "test" | "renew", run: () => ReturnType<typeof saveLeadHook>, done: (v: LeadHookView) => string) => {
    setBusy(kind);
    setProblem(null);
    setSaid(null);
    const res = await run();
    setBusy(null);
    if (!res.ok) return setProblem(res.message);
    setView(res);
    setSaid(done(res));
  };
  const save = (on: boolean) =>
    act(
      "save",
      () => saveLeadHook({ on, source: source.trim(), giveTo: giveTo || null }),
      (v) =>
        v.settings.on && !view?.settings.on
          ? "Switched on. Leads posted to the address become deals at Lead."
          : v.settings.on
            ? "Saved."
            : "Switched off. The address takes no leads until it's on.",
    );
  const copy = async () => {
    if (!view) return;
    await navigator.clipboard.writeText(view.url).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const s = view?.settings;
  const changed = s && (source.trim() !== s.source || (giveTo || null) !== s.giveTo);

  return (
    <div className={clsx(ui.page, "max-w-3xl")}>
      <p className={ui.eyebrow}>Settings · CRM</p>
      <h1 className="mt-2 text-[28px] leading-tight tracking-tight text-ink">Zapier</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
        A private address for your leads. Point a Zap at it (or your website form, or a lead provider), and each lead posted there becomes a
        customer and a deal at Lead straight away. Nothing to read and no Sol credit used. Someone who already has a deal gets the lead as a
        note on it.
      </p>

      {!view && !problem && <p className="mt-6 text-sm text-muted">Loading…</p>}

      {view && s && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-start justify-between gap-4">
            <p className="flex items-center gap-2 text-[15px] font-medium text-ink">
              <Webhook className="size-4 text-muted" aria-hidden /> Your address
            </p>
            <span
              className={clsx(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                s.on ? "bg-positive-soft text-positive" : "bg-surface-2 text-muted",
              )}
            >
              {s.on ? "On" : "Off"}
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            <input
              readOnly
              value={view.url}
              className={clsx(ui.input, "min-w-0 flex-1 font-mono text-xs")}
              onFocus={(e) => e.target.select()}
              data-hook-url
            />
            <button type="button" className={clsx(ui.quiet, "shrink-0")} onClick={() => void copy()}>
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Keep it private: anyone with it can add leads.{" "}
            {renewAsk ? (
              <>
                The old address stops at once.{" "}
                <button
                  type="button"
                  className={ui.link}
                  disabled={busy !== null}
                  onClick={() => {
                    setRenewAsk(false);
                    void act("renew", renewLeadHook, () => "A new address is ready. Put it in Zapier: the old one takes no more leads.");
                  }}
                >
                  Yes, make a new one
                </button>{" "}
                ·{" "}
                <button type="button" className={ui.link} onClick={() => setRenewAsk(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button type="button" className={ui.link} onClick={() => setRenewAsk(true)}>
                Make a new address
              </button>
            )}
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={ui.label} htmlFor="hook-source">
                Lead source
              </label>
              <input
                id="hook-source"
                className={clsx(ui.input, "mt-1.5")}
                value={source}
                maxLength={40}
                placeholder={`e.g. Website (else ${DEFAULT_HOOK_SOURCE})`}
                onChange={(e) => setSource(e.target.value)}
              />
              <p className="mt-1.5 text-xs text-muted">A lead that sends its own source field keeps that one.</p>
            </div>
            <div>
              <label className={ui.label} htmlFor="hook-give">
                Who the deal is given to
              </label>
              <select id="hook-give" className={clsx(ui.input, "mt-1.5")} value={giveTo} onChange={(e) => setGiveTo(e.target.value)}>
                <option value="">No one yet</option>
                {people.map((m) => (
                  <option key={m.email} value={m.email}>
                    {m.name}
                  </option>
                ))}
                {giveTo && !people.some((m) => m.email === giveTo) && <option value={giveTo}>{giveTo} (no longer here)</option>}
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {s.on ? (
              <>
                {changed && (
                  <button type="button" className={ui.primary} disabled={busy !== null} onClick={() => void save(true)}>
                    Save changes
                  </button>
                )}
                <button
                  type="button"
                  className={ui.quiet}
                  disabled={busy !== null}
                  onClick={() =>
                    void act("test", testLeadHook, () => "A test lead came in: it's in the list below and on your deals as Test Lead.")
                  }
                >
                  <RefreshCw className={clsx("size-4", busy === "test" && "animate-spin")} aria-hidden />
                  {busy === "test" ? "Sending…" : "Send a test lead"}
                </button>
                <button type="button" className={ui.quiet} disabled={busy !== null} onClick={() => void save(false)}>
                  Switch off
                </button>
              </>
            ) : (
              <button type="button" className={ui.primary} disabled={busy !== null} onClick={() => void save(true)}>
                {busy === "save" ? "Saving…" : "Switch on"}
              </button>
            )}
          </div>
          {view.lastAt && <p className="mt-3 text-xs text-muted">Last lead posted {when(view.lastAt)}.</p>}

          <div className="mt-5 border-t border-line pt-4">
            <p className="text-[15px] font-medium text-ink">Connect it in Zapier</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-2">
              {ZAPIER_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-2 text-xs text-muted">
              A website form or a lead provider can post to the address the same way. Fields with other names are read where we can, and
              anything else sent is kept in the deal&rsquo;s note. A lead needs an email or a phone number. Send a{" "}
              <span className="font-mono">lead_id</span> and a lead sent twice makes one deal.
            </p>
          </div>
        </div>
      )}

      {said && <p className="mt-4 rounded-xl bg-surface-2 px-4 py-3 text-sm text-ink">{said}</p>}
      {problem && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-warning-soft px-4 py-3 text-sm text-ink" role="alert">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden /> {problem}
        </p>
      )}

      {view && (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5" data-hook-recent>
          <p className="text-[15px] font-medium text-ink">The latest leads</p>
          {view.recent.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Nothing posted yet. Leads show here as they come in.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {view.recent.map((e, i) => (
                <li key={`${e.at}-${i}`} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-ink">{e.words}</p>
                    <p
                      className={clsx(
                        "text-xs",
                        e.outcome === "taken" ? "text-positive" : e.outcome === "refused" ? "text-warning" : "text-muted",
                      )}
                    >
                      {OUTCOME_WORDS[e.outcome]} · {when(e.at)}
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
      )}
    </div>
  );
}
