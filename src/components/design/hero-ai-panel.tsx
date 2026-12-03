"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { BookOpenCheck, Megaphone, PencilRuler } from "lucide-react";
import { HERO_AI } from "@/lib/domain/design/sales-page";
import { SolSunBadge } from "./sol-sun";
import { Ray } from "./rays";

type Key = (typeof HERO_AI.rows)[number]["key"];

/**
 * The AI switches, the home page's third fold (3 Dec 2026, Martin, from Paperclip's "Everything you need to run a team of
 * agents.": a page title over the switches, and each row just its outcome). Each switch works; while nobody has touched
 * it, the ones that start off switch on by themselves a moment apart once it is on screen (not with reduced motion).
 */
export function AiSwitches() {
  const root = useRef<HTMLElement | null>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setLive(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section
      ref={root}
      id="switches"
      aria-labelledby="switches-head"
      className="snap-start px-5 pb-16 pt-6 lg:px-8 lg:pb-24 lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:justify-center"
    >
      <div className="mx-auto max-w-[30rem] lg:max-w-3xl">
        <h2
          id="switches-head"
          className="text-balance text-[clamp(30px,3.6vw,52px)] font-semibold leading-[1.04] tracking-[-0.04em] lg:text-center"
        >
          {HERO_AI.headline}
        </h2>
        <p className="mt-3 text-[clamp(16px,1.3vw,19px)] text-ink-2 lg:text-center">{HERO_AI.sub}</p>
        <div className="mt-8 flex justify-center">
          <HeroAiPanel live={live} />
        </div>
      </div>
    </section>
  );
}

function HeroAiPanel({ live }: { live: boolean }) {
  const [on, setOn] = useState<Record<Key, boolean>>(
    () => Object.fromEntries(HERO_AI.rows.map((r) => [r.key, r.on])) as Record<Key, boolean>,
  );
  const touched = useRef(false);

  useEffect(() => {
    if (!live || touched.current) return;
    const later = HERO_AI.rows.filter((r) => !r.on);
    const timers = later.map((r, i) =>
      window.setTimeout(
        () => {
          if (!touched.current) setOn((o) => ({ ...o, [r.key]: true }));
        },
        900 + i * 1100,
      ),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [live]);

  const flip = (key: Key) => {
    touched.current = true;
    setOn((o) => ({ ...o, [key]: !o[key] }));
  };

  return (
    <ul className="grid w-full max-w-[30rem] gap-1.5 rounded-[28px] bg-surface/90 p-2 shadow-[0_24px_60px_-24px_rgba(20,20,30,0.35)] ring-1 ring-line backdrop-blur max-sm:rounded-[22px] max-sm:p-1.5">
      {HERO_AI.rows.map((r) => {
        const lit = on[r.key];
        return (
          <li
            key={r.key}
            className={clsx(
              "flex items-center gap-3 rounded-[20px] px-3.5 py-3 text-left ring-1 transition-colors duration-300 max-sm:gap-2.5 max-sm:rounded-[16px] max-sm:px-3 max-sm:py-2.5",
              lit ? "bg-surface ring-line" : "bg-canvas/70 ring-transparent",
            )}
          >
            <Mark k={r.key} lit={lit} live={live} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-1.5 text-[16px] font-semibold leading-tight tracking-[-0.01em] max-sm:text-[15px]">
                {r.line}
                {"addOn" in r && r.addOn && (
                  <span className="rounded-full bg-ink/[0.06] px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-muted">
                    {HERO_AI.addOn}
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-[12.5px] text-muted">{r.name}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={lit}
              aria-label={r.name}
              onClick={() => flip(r.key)}
              className={clsx(
                "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 max-sm:h-6 max-sm:w-10",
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
          </li>
        );
      })}
    </ul>
  );
}

function Mark({ k, lit, live }: { k: Key; lit: boolean; live: boolean }) {
  const dim = clsx("transition-opacity duration-300", !lit && "opacity-45");
  if (k === "admin") return <SolSunBadge className={clsx("size-10 shrink-0 max-sm:size-8", dim)} />;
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
