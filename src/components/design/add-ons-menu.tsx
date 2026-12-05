"use client";

/**
 * Add-ons in the settings menu (2 Dec 2026, Martin: "a subhead that says add-ons… underneath that it'll say Sol AI,
 * voice AI and marketing and then there'll be a toggle button. They will all be toggled off; toggling one on will avail
 * a pop-up window… [that] will illustrate the plans that the user can subscribe to"). Each row is a switch showing
 * whether the add-on is on; pressing it opens its plans over the page. Voice AI and Marketing are the add-ons on the
 * plan (Calls & Texts, Growth: AddOnOffer adds and cancels them); Sol's monthly plans are placeholders, so choosing one
 * is asked for and nothing is charged (domain/design/sol-plans.ts).
 */
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import clsx from "clsx";
import { Check, Megaphone, Phone, X, type LucideIcon } from "lucide-react";
import { SolBadge } from "./sol-sun";
import { SOL_PLANS, SOL_PLAN_NOTES, SOL_PLAN_PENDING, solPlanOf, type SolPlanKey } from "@/lib/domain/design/sol-plans";
import { askSolPlan, useAddOns, withdrawSolPlan, type AddOnsView } from "@/lib/services/addons";
import { AddOnOffer } from "./add-on-offer";
import { ui } from "./design-shell";

export type AddOnRow = "sol" | "voice" | "marketing";

const ROWS: { key: AddOnRow; name: string; what: string }[] = [
  { key: "sol", name: "Sol AI", what: "Your AI assistant: answers, writing and research" },
  { key: "voice", name: "Voice AI", what: "Voice agents that ring your leads, and texts" },
  { key: "marketing", name: "Marketing", what: "Email campaigns and custom proposals" },
];

const OPEN_EVENT = "renuabl:addon-pop";

/** Opens an add-on's plans over the page (the menu itself closes as the press lands outside it). */
export const openAddOnPop = (key: AddOnRow) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: key }));

/** Where an add-on stands: on, asked for, or off. */
function standing(view: AddOnsView | null, key: AddOnRow): "on" | "asked" | "off" {
  if (!view) return "off";
  if (key === "sol") return view.solIncluded ? "on" : view.solPlan ? "asked" : "off";
  const s = view.addOns.find((a) => a.key === key)?.standing;
  if (s === "on" || s === "included" || s === "ending") return "on";
  return s === "requested" ? "asked" : "off";
}

/** The Add-ons section: a subhead, then each add-on with its switch. */
export function AddOnsSection({ onPick }: { onPick: () => void }) {
  const [view] = useAddOns();
  return (
    <div className="mx-1 my-1" role="group" aria-label="Add-ons">
      <p className="px-2 pb-1 pt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Add-ons</p>
      {ROWS.map((r) => {
        const s = standing(view, r.key);
        return (
          <button
            key={r.key}
            type="button"
            role="switch"
            aria-checked={s !== "off"}
            title={r.what}
            onClick={() => {
              onPick();
              openAddOnPop(r.key);
            }}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm font-medium text-ink hover:bg-canvas"
          >
            <span className="flex-1">
              {r.name}
              {s === "asked" && <span className="ml-2 text-[11px] font-normal text-muted">Asked for</span>}
            </span>
            <span
              aria-hidden
              className={clsx(
                "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                s === "on" ? "bg-sun-line" : s === "asked" ? "bg-sun-line/45" : "bg-line",
              )}
            >
              <span
                className={clsx(
                  "absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left]",
                  s === "off" ? "left-0.5" : "left-[1.125rem]",
                )}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Mounted once beside the menu: the pop-up of whichever add-on was pressed. */
export function AddOnPopHost() {
  const [key, setKey] = useState<AddOnRow | null>(null);
  useEffect(() => {
    const open = (e: Event) => setKey((e as CustomEvent<AddOnRow>).detail);
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);
  useEffect(() => {
    if (!key) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setKey(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [key]);
  if (!key) return null;
  const row = ROWS.find((r) => r.key === key)!;
  const Icon: LucideIcon | null = key === "voice" ? Phone : key === "marketing" ? Megaphone : null;
  return createPortal(
    <div className="theme-studio contents">
      <div
        className="fixed inset-0 z-[200] flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4"
        onClick={(e) => e.target === e.currentTarget && setKey(null)}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${row.name} plans`}
          className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-canvas p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sun-line">
              {Icon ? <Icon className="size-5" aria-hidden /> : <SolBadge className="size-7" />}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-ink">{row.name}</h2>
              <p className="text-sm text-ink-2">{row.what}</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setKey(null)}
              className="flex size-9 items-center justify-center rounded-full text-ink-2 hover:bg-line/60 hover:text-ink"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {key === "sol" ? <SolPlans /> : <AddOnOffer addOn={key} manage />}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Sol's three monthly plans side by side; choosing one is asked for while the prices are placeholders. */
function SolPlans() {
  const [view] = useAddOns();
  if (view?.solIncluded)
    return (
      <p className="flex items-center gap-2 rounded-xl bg-surface p-4 text-sm font-medium text-ink ring-1 ring-line">
        <Check className="size-4 text-positive" aria-hidden /> Sol is included for your business. There&apos;s no plan to choose.
      </p>
    );
  return <SolPlanChoices view={view} />;
}

function SolPlanChoices({ view }: { view: AddOnsView | null }) {
  const [busy, setBusy] = useState<SolPlanKey | "off" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const asked = view?.solPlan ?? null;
  const choose = async (plan: SolPlanKey) => {
    setBusy(plan);
    setNote(null);
    const a = await askSolPlan(plan);
    setBusy(null);
    setNote(
      a.ok
        ? `${solPlanOf(plan).name} asked for. Our team will be in touch before anything is charged.`
        : (a.message ?? "That didn't go through."),
    );
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {SOL_PLANS.map((p, i) => {
          const picked = asked === p.key;
          return (
            <div
              key={p.key}
              className={clsx(
                "flex flex-col rounded-xl bg-surface p-4 ring-1",
                picked ? "ring-2 ring-sun-line" : i === 1 ? "ring-ink/30" : "ring-line",
              )}
            >
              <p className="flex items-center justify-between text-sm font-semibold text-ink">
                {p.name}
                {i === 1 && !picked && (
                  <span className="rounded-full bg-sun/70 px-2 py-0.5 text-[10px] font-medium text-sun-ink">Popular</span>
                )}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-ink">
                ${p.cents / 100}
                <span className="text-sm font-normal text-muted"> /month</span>
              </p>
              <p className="mt-1 text-sm font-medium tabular-nums text-ink-2">{p.credits.toLocaleString("en-AU")} credits a month</p>
              <p className="mt-2 flex-1 text-[13px] leading-snug text-ink-2">{p.line}</p>
              {view?.mayAdd ? (
                picked ? (
                  <p className="mt-3 flex h-10 items-center justify-center gap-1.5 text-sm font-medium text-ink">
                    <Check className="size-4" aria-hidden /> Asked for
                  </p>
                ) : (
                  <button type="button" className={clsx(ui.primary, "mt-3")} disabled={busy !== null} onClick={() => void choose(p.key)}>
                    {busy === p.key ? "Asking…" : `Choose ${p.name}`}
                  </button>
                )
              ) : null}
            </div>
          );
        })}
      </div>
      {view && !view.mayAdd && <p className="text-[13px] text-muted">Only your business&apos;s owner can choose a plan.</p>}
      <ul className="space-y-1 text-[13px] text-ink-2">
        {SOL_PLAN_NOTES.map((l) => (
          <li key={l} className="flex gap-2">
            <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-ink-2" />
            {l}
          </li>
        ))}
      </ul>
      <p className="rounded-md bg-sun/40 px-3 py-2 text-[13px] text-sun-ink">{SOL_PLAN_PENDING}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/design/settings/billing" className={clsx(ui.link, "text-[13px]")}>
          Or buy a credit pack
        </Link>
        {asked && view?.mayAdd && (
          <button
            type="button"
            className={clsx(ui.link, "text-[13px]")}
            disabled={busy !== null}
            onClick={async () => {
              setBusy("off");
              const a = await withdrawSolPlan();
              setBusy(null);
              setNote(a.ok ? "Your request is withdrawn." : (a.message ?? "That didn't go through."));
            }}
          >
            Withdraw my request
          </button>
        )}
      </div>
      {note && <p className="text-sm font-medium text-ink">{note}</p>}
    </div>
  );
}
