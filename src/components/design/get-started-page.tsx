"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { Wordmark } from "@/components/ui/primitives";
import { BUSINESS_KINDS, type BusinessKind } from "@/lib/domain/design/business-kind";
import { PASSWORD_MIN } from "@/lib/domain/design/password";
import { SIGNUP_WORDS } from "@/lib/domain/design/signup";
import { GOOGLE_SIGN_IN } from "@/lib/services/design-account";
import { flushAnalytics, trackEvent } from "@/lib/services/site-analytics";
import { GoogleMark, input } from "./sign-in-form";

/**
 * Get started (30 Nov 2026, Martin: Pylon opens a register page; one page that makes the account first, then the plan).
 * Continue with Google, or name, company, work email and password with the terms; made and signed in at once, a short
 * welcome, then /design, where a retailer's owner chooses the plan (PlanStep) and pays through Stripe.
 */
export function GetStartedPage() {
  const [f, setF] = useState({ firstName: "", lastName: "", company: "", email: "", password: "" });
  const [kind, setKind] = useState<BusinessKind>("retailer");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [taken, setTaken] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem(null);
    setTaken(false);
    trackEvent("signup-start");
    const r = await fetch("/api/design/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...f, kind, terms }),
    })
      .then((x) => x.json() as Promise<{ ok: boolean; message?: string; taken?: boolean; firstName?: string }>)
      .catch(
        () =>
          ({ ok: false, message: "That didn't go through. Try again." }) as {
            ok: boolean;
            message?: string;
            taken?: boolean;
            firstName?: string;
          },
      );
    if (r.ok) {
      setWelcome(r.firstName ?? f.firstName);
      trackEvent("account-made");
      flushAnalytics();
      window.setTimeout(() => window.location.assign("/design"), 1400);
      return;
    }
    setBusy(false);
    setTaken(Boolean(r.taken));
    setProblem(r.message ?? "That didn't go through. Try again.");
  };

  if (welcome)
    return (
      <main className="theme-studio grid min-h-dvh place-items-center bg-canvas px-5 text-center text-ink" role="status">
        <div>
          <h1 className="text-[30px] font-semibold tracking-[-0.03em]">{SIGNUP_WORDS.welcome(welcome)}</h1>
          <p className="mt-2 text-[15px] text-ink-2">{SIGNUP_WORDS.gettingReady}</p>
        </div>
      </main>
    );

  return (
    <main className="theme-studio min-h-dvh bg-canvas px-5 pb-16 pt-6 text-ink">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" aria-label="RENUABL home" className="inline-block">
          <Wordmark />
        </Link>
        <h1 className="mt-10 text-[30px] font-semibold tracking-[-0.03em]">{SIGNUP_WORDS.title}</h1>
        <p className="mt-2 text-[15px] text-ink-2">{SIGNUP_WORDS.intro}</p>

        <a
          href={GOOGLE_SIGN_IN}
          className="mt-7 flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface text-[15px] font-medium text-ink hover:border-ink"
        >
          <GoogleMark /> {SIGNUP_WORDS.google}
        </a>
        <div className="my-5 flex items-center gap-3 text-[12px] text-muted" aria-hidden>
          <span className="h-px flex-1 bg-line" /> {SIGNUP_WORDS.or} <span className="h-px flex-1 bg-line" />
        </div>

        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name">
              <input required className={input} value={f.firstName} onChange={set("firstName")} autoComplete="given-name" />
            </Field>
            <Field label="Last name">
              <input required className={input} value={f.lastName} onChange={set("lastName")} autoComplete="family-name" />
            </Field>
          </div>
          <Field label="Company name">
            <input required className={input} value={f.company} onChange={set("company")} autoComplete="organization" />
          </Field>
          <Field label="Work email">
            <input required type="email" className={input} value={f.email} onChange={set("email")} autoComplete="email" />
          </Field>
          <Field label="Password" note={`At least ${PASSWORD_MIN} characters`}>
            <input
              required
              type="password"
              minLength={PASSWORD_MIN}
              className={input}
              value={f.password}
              onChange={set("password")}
              autoComplete="new-password"
            />
          </Field>
          <fieldset>
            <legend className="text-[13px] font-medium text-ink-2">Your business</legend>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {BUSINESS_KINDS.map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  aria-pressed={kind === k.kind}
                  onClick={() => setKind(k.kind)}
                  className={clsx(
                    "rounded-xl border px-2 py-2 text-[13px] font-medium",
                    kind === k.kind ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink hover:border-ink",
                  )}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[12px] text-muted">{BUSINESS_KINDS.find((k) => k.kind === kind)!.price}</p>
          </fieldset>
          <label className="flex items-start gap-2.5 text-[14px] text-ink-2">
            <input type="checkbox" className="mt-0.5 size-4" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            <span>
              I accept the{" "}
              <Link href="/design/terms" target="_blank" className="font-medium text-ink underline underline-offset-4">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" target="_blank" className="font-medium text-ink underline underline-offset-4">
                privacy policy
              </Link>
              .
            </span>
          </label>
          {problem && (
            <p className="text-[14px] text-danger" role="alert">
              {problem}{" "}
              {taken && (
                <Link href="/design/sign-in" className="font-semibold underline underline-offset-4">
                  {SIGNUP_WORDS.signIn}
                </Link>
              )}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-sun-line text-[15px] font-semibold text-white hover:brightness-105 disabled:opacity-80"
          >
            {busy ? SIGNUP_WORDS.creating : SIGNUP_WORDS.create}
          </button>
        </form>
        <p className="mt-6 text-center text-[14px] text-ink-2">
          {SIGNUP_WORDS.haveAccount}{" "}
          <Link href="/design/sign-in" className="font-semibold text-ink underline underline-offset-4">
            {SIGNUP_WORDS.signIn}
          </Link>
        </p>
      </div>
    </main>
  );
}

function Field({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <label className="block text-[13px] font-medium text-ink-2">
      {label}
      {note && <span className="font-normal text-muted"> · {note}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}
