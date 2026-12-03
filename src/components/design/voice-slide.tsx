"use client";

import { useCallback, useRef, useState } from "react";
import { VOICE_INTRO, voiceIntroPrice } from "@/lib/domain/design/sales-page";
import { DemoRequestButton } from "./demo-request";
import { useInView, useMotionOk } from "./living-hero";
import { RayStyles } from "./rays";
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
        {/* 3 Dec 2026, Martin: in the brain slide's place, the words taken out and the mobile box the hero, with Try a
            test call. Centred at every width: the agent, the headline, then the box. */}
        <VoiceOrb live={live} calling={calling} name={agent} />
        <p className="mt-8 text-[13px] font-medium uppercase tracking-[0.18em] text-white/55">{VOICE_INTRO.pill}</p>
        <h2 id="voice-head" className="mt-4 text-[clamp(40px,5.6vw,92px)] font-semibold leading-[0.95] tracking-[-0.05em]">
          <span className="block">{VOICE_INTRO.headline[0]}</span>
          <span className="block text-sun-line">{VOICE_INTRO.headline[1]}</span>
        </h2>
        <SiteCallBox onCalling={setCalling} onAgent={named} />
        {!signedIn && (
          <div className="mt-8 flex justify-center">
            <DemoRequestButton look="pill" label={VOICE_INTRO.demo} />
          </div>
        )}
        <p className="mt-5 text-[13px] text-white/45">{voiceIntroPrice()}</p>
      </div>
    </section>
  );
}
