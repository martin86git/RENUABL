"use client";

import { useRef } from "react";
import clsx from "clsx";
import { BRAIN, HERO_LIVE, RAYS, VOICE_AGENTS } from "@/lib/domain/design/sales-page";
import { Sunrise } from "./business-brand";
import { Ray, RayStyles } from "./rays";
import { BigSol, Bubble, LiveStyles, useInView, useLean, useMotionOk, useSaying } from "./living-hero";

/**
 * The brain and the voice, as a supporting fold (2 Dec 2026, Martin: "keep the current theme of the current homepage but
 * tweak it as a supporting third fold: Imagine giving your business a brain and a voice"). The hero as it was until the
 * same day: Sol rising over the horizon saying what he's doing, his voice assistants under him, the words on the left.
 */
export function BrainSlide() {
  const motion = useMotionOk();
  const root = useRef<HTMLElement | null>(null);
  const seen = useInView(root);
  const live = motion && seen;
  const lean = useLean(root, live, 18);
  const sol = useSaying(HERO_LIVE.says.sol, live, 900, 3600);
  return (
    <section
      ref={root}
      id="brain"
      className="relative isolate overflow-hidden px-5 py-16 snap-start lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:justify-center"
      aria-labelledby="brain-head"
    >
      <LiveStyles />
      <RayStyles />
      <Sunrise light />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-t from-transparent to-canvas" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-32 bg-gradient-to-b from-transparent to-canvas" />
      <Horizon className="top-[51%] hidden w-[700vw] lg:block" />
      <div className="mx-auto grid w-full max-w-[76rem] items-center gap-x-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="relative z-[2] text-center lg:text-left">
          <h2 id="brain-head" className="font-semibold">
            <span className="block text-balance text-[clamp(26px,3vw,50px)] leading-[1.05] tracking-[-0.035em]">{BRAIN.headline[0]}</span>
            <span className="block text-[clamp(44px,5.6vw,96px)] leading-[0.98] tracking-[-0.045em] text-sun-line">
              {BRAIN.headline[1]}
            </span>
            <span className="mt-3 inline-flex items-center gap-3 text-[clamp(24px,2.8vw,44px)] leading-none tracking-[-0.04em] text-ink-2">
              {BRAIN.headline[2]}
              <Ray i={0} size={40} live={live} />
            </span>
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-balance text-[clamp(17px,1.5vw,22px)] leading-snug text-ink-2 lg:mx-0">{BRAIN.sub}</p>
        </div>

        <div className="relative z-[2] mt-12 flex flex-col items-center lg:mt-0">
          <div className="relative">
            <div
              aria-live="polite"
              className="relative z-[2] mb-6 xl:absolute xl:bottom-[90%] xl:left-[58%] xl:mb-0 xl:[&>div]:w-[17.5rem]"
            >
              <Bubble who="sol" text={sol.shown} busy={sol.busy} tail="shoulder" />
            </div>
            <BigSol busy={sol.busy} lean={lean} className="mx-auto size-40 sm:size-48 lg:size-[15.5rem]" />
            <Horizon solid className="top-[78%] w-[420vw] lg:hidden" />
          </div>
          <p className="relative z-[2] mt-6 text-[14px] text-muted">
            <span className="font-medium text-ink">Sol</span> · {HERO_LIVE.jobs.sol}
          </p>
          <div className="relative z-[2] mt-8 flex items-start justify-center gap-6">
            {VOICE_AGENTS.map((v, i) => (
              <div key={v.key} className="flex w-24 flex-col items-center text-center">
                <Ray i={i} size={52} live={live} />
                <p className="mt-2 text-[13px] font-medium text-ink">{v.role}</p>
                {"soon" in v && v.soon && <p className="text-[11px] text-muted">{RAYS.soon}</p>}
              </div>
            ))}
          </div>
          <p className="relative z-[2] mt-3 text-[14px] text-muted">{HERO_LIVE.jobs.rays}</p>
        </div>
      </div>
    </section>
  );
}

/**
 * The launch's horizon, in light grey (18 Nov 2026, Martin): the edge of a planet curving under Sol, as if he is rising
 * over it. On a wide screen it shows only under Sol, fading out before the words; solid on a phone, where it hides his
 * lower half.
 */
function Horizon({ className, solid = false }: { className: string; solid?: boolean }) {
  return (
    <span
      aria-hidden
      className={clsx("pointer-events-none absolute left-1/2 z-[1] aspect-square -translate-x-1/2 rounded-full", className)}
      style={{
        background: solid
          ? "linear-gradient(180deg, #ececef 0%, #f4f4f5 3%)"
          : "linear-gradient(180deg, rgba(236,236,239,0.95) 0%, rgba(244,244,245,0.9) 3%, rgba(244,244,245,0.55) 22%)",
        boxShadow: "0 -1px 0 rgba(11,11,12,0.04), 0 -6px 18px rgba(255,120,50,0.04), 0 -40px 110px rgba(80,140,255,0.03)",
        ...(solid
          ? {}
          : {
              maskImage: "linear-gradient(90deg, transparent 49.5%, black 52%)",
              WebkitMaskImage: "linear-gradient(90deg, transparent 49.5%, black 52%)",
            }),
      }}
    />
  );
}
