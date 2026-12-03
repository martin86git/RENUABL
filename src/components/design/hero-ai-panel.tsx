"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { BookOpenCheck, Megaphone, PencilRuler } from "lucide-react";
import { HERO_AI } from "@/lib/domain/design/sales-page";
import { SolBadge } from "./sol-sun";
import { Ray } from "./rays";

type Key = (typeof HERO_AI.rows)[number]["key"];

/**
 * The hero's panel of AI switches (2 Dec 2026, Martin: "a 'snapshot' from the website which would be a menu with
 * toggles to the right of each one… more direct in communicating its value"). Drawn in the product's own look: each
 * switch works, and the one last switched on shows an example of what it does under it (one at a time, so five rows
 * stay short). While nobody has touched it, the ones that start off switch on by themselves a moment apart, so the panel
 * shows it is alive (not with reduced motion).
 */
export function HeroAiPanel({ live }: { live: boolean }) {
  const [on, setOn] = useState<Record<Key, boolean>>(
    () => Object.fromEntries(HERO_AI.rows.map((r) => [r.key, r.on])) as Record<Key, boolean>,
  );
  const [shown, setShown] = useState<Key | null>(HERO_AI.rows[0].key);
  const touched = useRef(false);

  useEffect(() => {
    if (!live || touched.current) return;
    const later = HERO_AI.rows.filter((r) => !r.on);
    const timers = later.map((r, i) =>
      window.setTimeout(
        () => {
          if (touched.current) return;
          setOn((o) => ({ ...o, [r.key]: true }));
          setShown(r.key);
        },
        1600 + i * 2200,
      ),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [live]);

  const flip = (key: Key) => {
    touched.current = true;
    const next = !on[key];
    setOn((o) => ({ ...o, [key]: next }));
    setShown(next ? key : shown === key ? null : shown);
  };

  return (
    <div className="w-full max-w-[30rem] rounded-[28px] bg-surface/90 p-2 max-sm:max-w-[21rem] max-sm:rounded-[22px] max-sm:p-1.5 shadow-[0_24px_60px_-24px_rgba(20,20,30,0.35)] ring-1 ring-line backdrop-blur">
      <div className="flex items-baseline justify-between px-4 pb-2 pt-3 max-sm:px-3 max-sm:pb-1.5 max-sm:pt-2">
        <p className="text-[15px] font-semibold tracking-[-0.01em] max-sm:text-[13px]">{HERO_AI.title}</p>
        <p className="text-[12px] text-muted max-sm:text-[10.5px]">{HERO_AI.note}</p>
      </div>
      <ul className="grid gap-1.5 max-sm:gap-1">
        {HERO_AI.rows.map((r) => {
          const lit = on[r.key];
          const open = lit && shown === r.key;
          return (
            <li
              key={r.key}
              className={clsx(
                "rounded-[20px] px-3.5 py-3 text-left max-sm:rounded-[16px] max-sm:px-2.5 max-sm:py-2 ring-1 transition-colors duration-300",
                lit ? "bg-surface ring-line" : "bg-canvas/70 ring-transparent",
              )}
            >
              <div className="flex items-center gap-3 max-sm:gap-2">
                <Mark k={r.key} lit={lit} live={live} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-1.5 text-[15px] font-semibold leading-tight tracking-[-0.01em] max-sm:text-[13px]">
                    {r.name}
                    {"who" in r && <span className="text-[12px] font-normal text-muted max-sm:text-[10.5px]">{r.who}</span>}
                    {"addOn" in r && r.addOn && (
                      <span className="rounded-full bg-ink/[0.06] px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-muted">
                        {HERO_AI.addOn}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-snug text-muted max-sm:text-[11.5px]">{r.line}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lit}
                  aria-label={r.name}
                  onClick={() => flip(r.key)}
                  className={clsx(
                    "relative h-7 w-12 shrink-0 rounded-full max-sm:h-6 max-sm:w-10 transition-colors duration-300",
                    lit ? "bg-sun-line" : "bg-ink/15",
                  )}
                >
                  <span
                    className={clsx(
                      "absolute top-0.5 size-6 rounded-full bg-white shadow transition-[left] duration-300 max-sm:size-5",
                      lit ? "left-[1.375rem] max-sm:left-[1.125rem]" : "left-0.5",
                    )}
                  />
                </button>
              </div>
              {/* What it does, under the one last switched on. */}
              <div
                className={clsx(
                  "grid transition-[grid-template-rows,opacity] duration-500",
                  open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
              >
                <div className="overflow-hidden">
                  <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-canvas px-3 py-2 text-[12.5px] max-sm:mt-1.5 max-sm:px-2 max-sm:py-1.5 max-sm:text-[11px] leading-snug text-ink-2">
                    <span className="mt-px shrink-0 rounded-full bg-ink/[0.07] px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-muted">
                      {HERO_AI.example}
                    </span>
                    <span>{r.shows}</span>
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Mark({ k, lit, live }: { k: Key; lit: boolean; live: boolean }) {
  const dim = clsx("transition-opacity duration-300", !lit && "opacity-45");
  if (k === "admin") return <SolBadge className={clsx("size-10 shrink-0 max-sm:size-8", dim)} />;
  if (k === "voice")
    return (
      <span className={clsx("shrink-0", dim)}>
        <span className="max-sm:hidden">
          <Ray i={1} size={40} live={live && lit} />
        </span>
        <span className="sm:hidden">
          <Ray i={1} size={32} live={live && lit} />
        </span>
      </span>
    );
  const Icon = k === "design" ? PencilRuler : k === "marketing" ? Megaphone : BookOpenCheck;
  return (
    <span aria-hidden className={clsx("grid size-10 shrink-0 place-items-center rounded-full bg-primary text-sun-line max-sm:size-8", dim)}>
      <Icon className="size-5 max-sm:size-4" />
    </span>
  );
}
