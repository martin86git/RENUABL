"use client";

import { useState } from "react";
import type { DesignAccount } from "@/lib/services/design-account";

type SignedIn = Extract<DesignAccount, { signedIn: true }>;

/**
 * An account made at Get started whose email isn't confirmed yet (signup.ts): a thin bar over every page saying so,
 * with Resend. Nothing is sent to a customer until the emailed link is pressed (the server refuses it).
 */
export function ConfirmEmailBar({ account }: { account: SignedIn }) {
  const [said, setSaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!account.unconfirmed) return null;
  const resend = async () => {
    setBusy(true);
    type Answer = { ok: boolean; message?: string; already?: boolean };
    const r: Answer = await fetch("/api/design/signup", { method: "PUT" })
      .then((x) => x.json() as Promise<Answer>)
      .catch(() => ({ ok: false, message: "That didn't go through. Try again." }));
    setBusy(false);
    if (r.already) window.location.reload();
    else setSaid(r.message ?? (r.ok ? "Sent." : "That didn't go through."));
  };
  return (
    <div className="sticky top-0 z-[44] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ink px-4 py-2 text-center text-[13px] text-white print:hidden">
      <span>
        Confirm your email to send to customers. We sent a link to <strong className="font-semibold">{account.email}</strong>.
      </span>
      {said ? (
        <span className="text-white/70">{said}</span>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void resend()}
          className="rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-ink disabled:opacity-70"
        >
          {busy ? "Sending…" : "Resend"}
        </button>
      )}
    </div>
  );
}
