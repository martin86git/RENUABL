"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Phone } from "lucide-react";
import { SITE_CALL_WORDS } from "@/lib/domain/design/site-call";

/**
 * "Let Charlie call you" on the Voice AI slide (30 Nov 2026, Martin): a visitor types their mobile, ticks that they'd
 * like one automated call, and RENUABL's voice agent rings them (/api/voice/site-call). Shown only while the site's
 * calls are on. `onCalling` tells the slide, so the orb quickens while it rings.
 */
export function SiteCallBox({ onCalling, onAgent }: { onCalling: (on: boolean) => void; onAgent: (name: string) => void }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [agent, setAgent] = useState("Charlie");
  const [mobile, setMobile] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let gone = false;
    fetch("/api/voice/site-call")
      .then((r) => r.json())
      .then((j: { on?: boolean; agent?: string }) => {
        if (gone) return;
        setOn(Boolean(j.on));
        if (j.agent) {
          setAgent(j.agent);
          onAgent(j.agent);
        }
      })
      .catch(() => !gone && setOn(false));
    return () => {
      gone = true;
    };
  }, [onAgent]);

  if (!on) return null;

  async function call(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!agree) {
      setSaid({ ok: false, text: "Tick the box to say you'd like the call." });
      return;
    }
    setBusy(true);
    setSaid(null);
    try {
      const r = await fetch("/api/voice/site-call", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mobile, agree }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      setSaid({ ok: Boolean(j.ok), text: j.message ?? SITE_CALL_WORDS.failed });
      if (j.ok) {
        onCalling(true);
        setTimeout(() => onCalling(false), 60_000);
      }
    } catch {
      setSaid({ ok: false, text: SITE_CALL_WORDS.failed });
    } finally {
      setBusy(false);
    }
  }

  if (said?.ok)
    return (
      <div
        className="mx-auto mt-9 max-w-md rounded-2xl bg-white/[0.06] px-5 py-4 text-[15px] text-white ring-1 ring-sun-line/50"
        role="status"
      >
        <Phone className="mr-2 inline size-4 text-sun-line" aria-hidden />
        {said.text}
      </div>
    );

  return (
    <form onSubmit={call} className="mx-auto mt-10 w-full max-w-xl text-left" aria-label={SITE_CALL_WORDS.title(agent)}>
      {/* The hero of the slide (3 Dec 2026, Martin): no title or line over it, just the mobile and Try a test call. */}
      <div className="flex gap-2 rounded-full bg-white/[0.08] p-2 shadow-[0_0_60px_rgba(255,90,31,0.18)] ring-1 ring-white/20 focus-within:ring-2 focus-within:ring-sun-line/80">
        <label htmlFor="site-call-mobile" className="sr-only">
          Your mobile
        </label>
        <input
          id="site-call-mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder={SITE_CALL_WORDS.placeholder}
          className="min-w-0 flex-1 bg-transparent px-4 text-[18px] text-white outline-none placeholder:text-white/40 sm:px-5 sm:text-[20px]"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-sun-line px-5 py-3.5 text-[16px] font-semibold text-white disabled:bg-[#7a4a36] sm:px-7 sm:py-4 sm:text-[17px]"
        >
          <Phone className="size-[18px]" aria-hidden />
          {busy ? "Calling…" : SITE_CALL_WORDS.button}
        </button>
      </div>
      <label className="mt-4 flex items-start gap-2.5 px-2 text-[12px] leading-snug text-white/50">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-[#FF5A1F]"
        />
        <span>
          {SITE_CALL_WORDS.consent} See our{" "}
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </span>
      </label>
      {said && (
        <p className="mt-3 text-center text-[13px] text-[#ffb08a]" role="alert">
          {said.text}
        </p>
      )}
    </form>
  );
}
