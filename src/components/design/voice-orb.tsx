"use client";

import clsx from "clsx";

/**
 * The voice agent's large mark for the Voice AI slide (30 Nov 2026, Martin: "a larger voice icon on the page rather
 * than the current small one, bringing more emphasis and characterization"). The same sound wave on graphite as every
 * voice agent, made large: a lit graphite sphere, nine bars of its voice, and rings breathing out from it in the signal
 * orange. `calling` quickens the rings while the agent rings the visitor. Still with reduced motion.
 */
const BARS = [0.28, 0.46, 0.7, 0.9, 1, 0.84, 0.62, 0.42, 0.26];

export function VoiceOrb({ live, calling = false, name }: { live: boolean; calling?: boolean; name?: string }) {
  return (
    <div className={clsx("voice-orb relative mx-auto grid place-items-center", calling && "voice-orb-calling")} aria-hidden>
      <style>{`
        .voice-orb { width: clamp(168px, 22vw, 248px); aspect-ratio: 1; }
        .voice-orb-ring { position: absolute; inset: 0; border-radius: 9999px; border: 1.5px solid rgba(255,90,31,0.55); opacity: 0; }
        .voice-orb { --ring: 3.6s; }
        .voice-orb-calling { --ring: 1.6s; }
        .voice-orb-live .voice-orb-ring { animation: voice-orb-ring var(--ring) cubic-bezier(.2,.6,.3,1) infinite; animation-delay: calc(var(--ring) * var(--k) / 3); }
        @keyframes voice-orb-ring { 0% { transform: scale(0.62); opacity: 0.85; } 100% { transform: scale(1.32); opacity: 0; } }
        .voice-orb-bar { transform-origin: center; }
        .voice-orb-live .voice-orb-bar { animation: voice-orb-bar 1.1s ease-in-out infinite; }
        .voice-orb-calling.voice-orb-live .voice-orb-bar { animation-duration: 0.6s; }
        @keyframes voice-orb-bar { 0%,100% { transform: scaleY(0.4); } 50% { transform: scaleY(1.06); } }
        .voice-orb-glow { animation: none; }
        .voice-orb-live .voice-orb-glow { animation: voice-orb-glow 3.6s ease-in-out infinite; }
        @keyframes voice-orb-glow { 0%,100% { opacity: 0.55; } 50% { opacity: 0.9; } }
        @media (prefers-reduced-motion: reduce) {
          .voice-orb-live .voice-orb-ring, .voice-orb-live .voice-orb-bar, .voice-orb-live .voice-orb-glow { animation: none; }
        }
      `}</style>
      <div className={clsx("absolute inset-0", live && "voice-orb-live")}>
        <span
          className="voice-orb-glow absolute -inset-[30%] rounded-full"
          style={{ background: "radial-gradient(closest-side, rgba(255,90,31,0.32), rgba(255,90,31,0))" }}
        />
        {[0, 1, 2].map((k) => (
          <span key={k} className="voice-orb-ring" style={{ ["--k" as string]: k }} />
        ))}
        <span
          className="absolute inset-[16%] grid place-items-center rounded-full"
          style={{
            background: "radial-gradient(circle at 34% 28%, #43464e 0%, #24262c 48%, #121316 100%)",
            boxShadow:
              "0 0 0 1px rgba(255,90,31,0.45), 0 30px 60px -20px rgba(255,90,31,0.55), inset 0 2px 0 rgba(255,255,255,0.10), inset 0 -18px 40px rgba(0,0,0,0.45)",
          }}
        >
          <span className="flex h-[38%] items-center gap-[5%]" style={{ width: "56%" }}>
            {BARS.map((v, k) => (
              <span
                key={k}
                className="voice-orb-bar flex-1 rounded-full"
                style={{
                  height: `${v * 100}%`,
                  background: "linear-gradient(180deg, #ffb08a, #FF5A1F)",
                  animationDelay: `${k * 95}ms`,
                }}
              />
            ))}
          </span>
        </span>
      </div>
      {name && (
        <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/[0.08] px-3 py-1 text-[12px] font-medium text-white/80 ring-1 ring-white/15 backdrop-blur">
          {name} · AI voice agent
        </span>
      )}
    </div>
  );
}
