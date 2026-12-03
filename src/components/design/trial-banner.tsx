"use client";

/**
 * The free month's reminder (3 Dec 2026, Martin: "5 days away from the end of the free trial period a reminder banner
 * appears at the top of the page. Engaging with it brings up the sign up by card"). Shown to the owner over every page
 * from `REMIND_DAYS` before the free month ends (free-trial.ts); pressing it opens the plan card over the page. The
 * cross puts it away for the visit.
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { trialBannerWords } from "@/lib/domain/design/free-trial";
import type { DesignAccount } from "@/lib/services/design-account";
import { PlanCard } from "./plan-card";

type SignedIn = Extract<DesignAccount, { signedIn: true }>;
const HIDDEN_KEY = "renuabl.design.trial-banner-hidden";

export function TrialBanner({ account }: { account: SignedIn }) {
  const trial = account.trial;
  const [hidden, setHidden] = useState(() => {
    try {
      return typeof window !== "undefined" && sessionStorage.getItem(HIDDEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  if (!trial?.remind) return null;
  return (
    <>
      {!hidden && (
        <div className="sticky top-0 z-[44] flex items-center justify-center gap-3 bg-ink px-4 py-2 text-center text-[13px] text-white print:hidden">
          <button type="button" onClick={() => setOpen(true)} className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>
              <strong className="font-semibold">{trialBannerWords(trial)}</strong> Choose your plan to keep Sol, Voice AI and Marketing.
            </span>
            <span className="rounded-full bg-sun-line px-3 py-0.5 text-xs font-semibold text-white">Choose my plan</span>
          </button>
          <button
            type="button"
            aria-label="Hide for now"
            onClick={() => {
              setHidden(true);
              try {
                sessionStorage.setItem(HIDDEN_KEY, "1");
              } catch {
                // Hidden for this page only.
              }
            }}
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      {open &&
        createPortal(
          <div className="theme-studio contents">
            <div
              className="fixed inset-0 z-[200] flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
              onClick={(e) => e.target === e.currentTarget && setOpen(false)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Choose your plan"
                className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-canvas p-5 shadow-2xl sm:rounded-2xl sm:p-6"
              >
                <div className="mb-4 flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-semibold text-ink">Keep RENUABL after your free month.</h2>
                    <p className="mt-1 text-sm text-ink-2">{trialBannerWords(trial)} Switch on what you want to keep.</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setOpen(false)}
                    className="flex size-9 items-center justify-center rounded-full text-ink-2 hover:bg-line/60 hover:text-ink"
                  >
                    <X className="size-5" aria-hidden />
                  </button>
                </div>
                <PlanCard email={account.email} trial={trial} startWith={{ voice: true, marketing: true }} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
