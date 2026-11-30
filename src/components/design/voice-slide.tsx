"use client";

import { useCallback, useRef, useState } from "react";
import { VOICE_AGENTS, VOICE_INTRO, voiceIntroPrice } from "@/lib/domain/design/sales-page";
import { DemoRequestButton } from "./demo-request";
import { useInView, useMotionOk } from "./living-hero";
import { Ray, RayStyles } from "./rays";
import { SiteCallBox } from "./site-call-box";
import { VoiceOrb } from "./voice-orb";

/**
 * The voice agents' opening slide (26 Nov 2026, Martin: a slide like a voice-agent builder's landing page, to talk about
 * our Voice AI). On black and centred: a pill with the agents' own sound wave, one large headline, one line, Book a demo
 * (Hear a call was removed 27 Nov 2026, Martin), then a quiet row of what an agent does where such a page would show
 * its customers' logos. Copy in `VOICE_INTRO`.
 */
export function VoiceSlide({ signedIn }: { signedIn: boolean }) {
  const root = useRef<HTMLElement | null>(null);
  const seen = useInView(root);
  const live = useMotionOk() && seen;
  const [calling, setCalling] = useState(false);
  const [agent, setAgent] = useState("Charlie");
  const named = useCallback((n: string) => setAgent(n), []);
  return (
    <section
      ref={root}
      id="voice"
      className="relative isolate snap-start overflow-hidden bg-[#050506] px-5 pb-28 pt-24 text-center text-white lg:flex lg:min-h-[calc(100dvh-4rem)] lg:flex-col lg:justify-center lg:px-8 lg:pb-24 lg:pt-14"
      aria-labelledby="voice-head"
    >
      <RayStyles />
      <div
        aria-hidden
        className="absolute left-1/2 top-[-35%] -z-10 h-[44rem] w-[80rem] -translate-x-1/2 rounded-full"
        style={{ background: "radial-gradient(closest-side, rgba(255,90,31,0.14), rgba(255,90,31,0))" }}
      />
      <div className="mx-auto w-full max-w-[72rem]">
        {/* The agent itself, large (30 Nov 2026, Martin): more emphasis and character than the small wave in a pill. On a
            computer the words sit left and the agent right with its call box, so it all fits one screen; on a phone the
            agent comes first, then the words, then the call box. */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-x-14 lg:text-left">
          <div className="order-1 lg:col-start-2 lg:row-start-1 lg:pt-4">
            <VoiceOrb live={live} calling={calling} name={agent} />
          </div>
          <div className="order-2 mt-10 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0">
            <p className="text-[13px] font-medium uppercase tracking-[0.18em] text-white/55">{VOICE_INTRO.pill}</p>
            <h2 id="voice-head" className="mt-4 text-[clamp(40px,5.6vw,92px)] font-semibold leading-[0.95] tracking-[-0.05em]">
              <span className="block">{VOICE_INTRO.headline[0]}</span>
              <span className="block text-sun-line">{VOICE_INTRO.headline[1]}</span>
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-balance text-[clamp(16px,1.35vw,20px)] leading-relaxed text-white/70 lg:mx-0">
              {VOICE_INTRO.sub}
            </p>
            <p className="mt-5 hidden text-[13px] text-white/45 lg:block">{voiceIntroPrice()}</p>
          </div>
          <div className="order-3 lg:col-start-2 lg:row-start-2 lg:text-center">
            <SiteCallBox onCalling={setCalling} onAgent={named} />
            {!signedIn && (
              <div className="mt-7 flex justify-center">
                <DemoRequestButton look="pill" label={VOICE_INTRO.demo} />
              </div>
            )}
            <p className="mt-5 text-[13px] text-white/45 lg:hidden">{voiceIntroPrice()}</p>
          </div>
        </div>

        {/* Where a page like this shows logos: what an agent does, each with a role's own wave. */}
        <ul className="mx-auto mt-16 flex max-w-5xl flex-wrap items-center justify-center gap-x-7 gap-y-3 border-t border-white/10 pt-8 lg:mt-16">
          {VOICE_INTRO.does.map((d, i) => (
            <li key={d} className="inline-flex items-center gap-2 text-[13px] font-medium text-white/55">
              <Ray i={i % (VOICE_AGENTS.length - 1)} size={22} />
              {d}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
