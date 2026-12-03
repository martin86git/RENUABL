"use client";

import { useEffect, useState } from "react";
import { AerialScene, PanelDefs, SolarPanel } from "./aerial-home";
import { DEMO_PANELS, DEMO_WATTS } from "./designer-showcase";

/**
 * The front page hero's picture (3 Dec 2026, Martin: something more relatable to a solar retailer than Sol's sun): a made-up
 * home from above with its panels laid one by one, and a quote card counting up as they go. Drawn, so no real home is
 * shown; the figures are an example, labelled so.
 */
const STEP_MS = 220;
const HOLD_MS = 3200;
/** An example price a watt after STCs, so the card counts with the panels. Labelled an example on the card. */
const EXAMPLE_PER_WATT = 1.04;

export function HeroRoof({ live }: { live: boolean }) {
  const total = DEMO_PANELS.length;
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!live) return;
    let n = 0;
    let timer = 0;
    const tick = () => {
      n += 1;
      if (n > total) {
        timer = window.setTimeout(() => {
          n = 0;
          setStep(0);
          timer = window.setTimeout(tick, 500);
        }, HOLD_MS);
        return;
      }
      setStep(n);
      timer = window.setTimeout(tick, STEP_MS);
    };
    timer = window.setTimeout(() => {
      setStep(0);
      tick();
    }, 600);
    return () => window.clearTimeout(timer);
  }, [live, total]);
  /** Still (no motion, or off screen): every panel down. */
  const shown = live ? step : total;

  const kw = (shown * DEMO_WATTS) / 1000;
  const price = Math.round((shown * DEMO_WATTS * EXAMPLE_PER_WATT) / 10) * 10;
  return (
    <div className="relative mx-auto mt-8 w-full max-w-[34rem] sm:mt-10">
      <div className="overflow-hidden rounded-2xl shadow-lift ring-1 ring-ink/10">
        <svg
          viewBox="104 40 516 250"
          className="block w-full"
          role="img"
          aria-label="A roof from above, with solar panels being laid on it"
        >
          <AerialScene />
          <PanelDefs />
          {DEMO_PANELS.slice(0, shown).map((p, i) => (
            <g key={i} className={live ? "hero-panel" : undefined}>
              <SolarPanel x={p.x} y={p.y} w={p.w} h={p.h} picked={i === shown - 1 && shown < DEMO_PANELS.length} />
            </g>
          ))}
        </svg>
      </div>
      <div className="relative mx-auto -mt-6 w-fit rounded-lg sm:absolute sm:right-3 sm:top-3 sm:mt-0 bg-surface px-2.5 py-1.5 sm:min-w-[10.5rem] sm:rounded-xl sm:px-3.5 sm:py-2.5 text-left shadow-lift ring-1 ring-ink/10">
        <p className="text-[8.5px] font-medium uppercase tracking-[0.12em] sm:text-[10px] text-muted">Priced as you draw · Example</p>
        <p className="mt-0.5 text-[12px] font-semibold tabular-nums text-ink sm:text-[15px]">
          {kw.toFixed(2)} kW · {shown} panels
        </p>
        <p className="text-[16px] font-semibold leading-tight sm:text-[20px] tabular-nums text-sun-line">
          ${price.toLocaleString("en-AU")}
        </p>
        <p className="text-[10.5px] text-muted">after STCs</p>
      </div>
      <style>{`
        .hero-panel { animation: hero-panel-in 260ms cubic-bezier(.2,.9,.3,1.2) both; transform-box: fill-box; transform-origin: center; }
        @keyframes hero-panel-in { from { opacity: 0; transform: scale(1.35); } to { opacity: 1; transform: scale(1); } }
      `}</style>
    </div>
  );
}
