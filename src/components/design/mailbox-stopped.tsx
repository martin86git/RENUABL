"use client";

/**
 * The notice that Sol has stopped reading the business's mailbox for today (lead-inbox.ts READ_GUARD; 5 Dec 2026,
 * Martin: "a notification however should appear within the admin user login, on the screen to notify the user that
 * email has stopped for today and offer a button to force it to continue"). Shown on every page to whoever may change
 * settings, until Keep reading today is pressed, the cross puts it away for the day, or tomorrow starts afresh.
 * Keep reading today lifts the day's limit and checks the mailbox there and then.
 */
import { MailWarning, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { checkLeadInbox, keepReadingToday, loadMailboxStopped } from "@/lib/services/lead-inbox";

/** How often the page asks, and the device's note of a notice put away (the day and its words). */
const EVERY_MS = 5 * 60_000;
const CLOSED_KEY = "renuabl.design.mailbox-stopped-closed";

export function MailboxStopped() {
  const [note, setNote] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);

  const look = useCallback(async () => {
    const res = await loadMailboxStopped();
    if (!res.ok) return;
    const words = res.stopped?.note ?? null;
    let closed: string | null = null;
    try {
      closed = window.localStorage.getItem(CLOSED_KEY);
    } catch {}
    setAddress(res.address);
    setNote(words && closed !== words ? words : null);
  }, []);

  useEffect(() => {
    const first = window.setTimeout(() => void look(), 0);
    const timer = window.setInterval(() => void look(), EVERY_MS);
    const onShow = () => document.visibilityState === "visible" && void look();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [look]);

  if (!note && !said) return null;

  const keepReading = async () => {
    setBusy(true);
    const res = await keepReadingToday();
    if (!res.ok) {
      setBusy(false);
      return setSaid(res.message);
    }
    setNote(null);
    setSaid("Sol is reading again. He reads on until midnight.");
    await checkLeadInbox().catch(() => null);
    setBusy(false);
    window.setTimeout(() => setSaid(null), 6_000);
  };

  const close = () => {
    try {
      if (note) window.localStorage.setItem(CLOSED_KEY, note);
    } catch {}
    setNote(null);
    setSaid(null);
  };

  return (
    <div
      role="status"
      data-mailbox-stopped
      className="fixed bottom-24 left-1/2 z-[44] lg:bottom-6 w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-sun-line/50 bg-surface p-4 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.25)] print:hidden"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-sun text-sun-ink">
          <MailWarning className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          {note ? (
            <>
              <p className="text-[15px] font-medium text-ink">Sol has stopped reading {address ?? "your mailbox"} for today</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">{note}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void keepReading()}
                  className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white disabled:bg-line disabled:text-muted"
                >
                  {busy ? "Starting…" : "Keep reading today"}
                </button>
                <Link
                  href="/design/settings/lead-inbox"
                  className="rounded-full px-3 py-2 text-sm text-ink-2 hover:bg-canvas hover:text-ink"
                >
                  See why
                </Link>
              </div>
            </>
          ) : (
            <p className="text-sm text-ink">{said}</p>
          )}
        </div>
        <button
          type="button"
          aria-label="Put this away for today"
          onClick={close}
          className="tap-area -m-1 rounded-full p-1 text-muted hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
