"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BatteryCharging,
  Bell,
  CalendarDays,
  Check,
  FileSignature,
  Mail,
  MapPin,
  MessageCircle,
  ReceiptText,
  Send,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";
import clsx from "clsx";
import { AerialScene, PanelDefs, SolarPanel } from "./aerial-home";
import { SolBadge } from "./sol-sun";
import { AFTER_STEPS, COMING_SOON_LABEL, type FeatureStatus } from "@/lib/domain/design/landing";

/**
 * The front page's moving examples: the quote building itself as a drawn roof
 * is designed, a proposal sent and answered from the designer, and what a
 * signature sets going. Illustrations only: a made-up home and customer,
 * example figures, nothing to press. Each runs on its own loop; with reduced
 * motion each is shown finished and still.
 */

/** Milliseconds into a loop of `total`, ticking every `step`; the end, still, with reduced motion. */
function useTimeline(total: number, step = 100) {
  const ref = useRef<HTMLElement | null>(null);
  const [t, setT] = useState(total);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: number | undefined;
    const play = () => {
      // From the beginning each time it comes into view, so it is never met halfway through.
      setT(0);
      window.clearInterval(timer);
      timer = window.setInterval(() => setT((v) => (v + step >= total ? 0 : v + step)), step);
    };
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      play();
      return () => window.clearInterval(timer);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) play();
        else window.clearInterval(timer);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer);
    };
  }, [total, step]);
  return [t, ref] as const;
}

export function SoonTag({ className }: { className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center whitespace-nowrap rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-muted",
        className,
      )}
    >
      {COMING_SOON_LABEL}
    </span>
  );
}

const money = (n: number) => `$${Math.round(n).toLocaleString("en-AU")}`;

// ---------------------------------------------------------------------------
// 1. The quote that builds itself.

/** A panel portrait (as on the hip and the garage) and landscape (as on the north face, to fit more rows under the ridge). */
const WATTS = 475;
const PORTRAIT = { w: 30, h: 46 };
const LANDSCAPE = { w: 44, h: 28 };
const GAP = 2;
type Spot = { x: number; y: number; w: number; h: number };
/** A row of panels of one size, left to right. */
const row = (x: number, y: number, n: number, size: { w: number; h: number }): Spot[] =>
  Array.from({ length: n }, (_, i) => ({ x: x + i * (size.w + GAP), y, ...size }));
/**
 * Three arrays, laid as a designer would on this roof (the house in `aerial-home.tsx`): the north face in landscape rows that
 * shorten towards the ridge, the west hip where it is wide enough, and the flat garage roof.
 */
const ARRAYS = [
  {
    at: 1,
    spots: [...row(164, 66, 5, LANDSCAPE), ...row(188, 96, 4, LANDSCAPE), ...row(234, 126, 2, LANDSCAPE)],
    letter: "A",
    colour: "#86efac",
  },
  {
    at: 2,
    spots: [...row(126, 112, 1, PORTRAIT), ...row(126, 160, 1, PORTRAIT), ...row(158, 136, 1, PORTRAIT)],
    letter: "B",
    colour: "#7dd3fc",
  },
  { at: 3, spots: row(470, 200, 4, PORTRAIT), letter: "C", colour: "#fcd34d" },
] as const;
/** Every panel on the demo home, in the order the arrays are laid (the front page's hero draws them too). */
export const DEMO_PANELS: readonly Spot[] = ARRAYS.flatMap((a) => a.spots);
export const DEMO_WATTS = WATTS;
/** The way a string runs through an array: row by row, turning back at the end of each. */
function snake(spots: readonly Spot[]): { x: number; y: number }[] {
  const rows = new Map<number, Spot[]>();
  for (const p of spots) rows.set(p.y, [...(rows.get(p.y) ?? []), p]);
  return [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .flatMap(([, r], i) => (i % 2 ? [...r].sort((p, q) => q.x - p.x) : [...r].sort((p, q) => p.x - q.x)))
    .map((p) => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 }));
}

/** The steps of the loop, each with the line the picture shows while it happens. */
const STEPS: { at: number; text: string; status: FeatureStatus; icon: typeof Sparkles }[] = [
  { at: 0, text: "Site created from the lead's address", status: "live", icon: MapPin },
  { at: 3300, text: "Array A: rails, splices and roof kits counted", status: "live", icon: Sparkles },
  { at: 6600, text: "Array B: the quote keeps up, panel by panel", status: "live", icon: Sparkles },
  { at: 9900, text: "Array C on the flat garage: split array cost added", status: "live", icon: Sparkles },
  { at: 13200, text: "Tilted 10°: tilt kits and tilt frames added", status: "live", icon: Sparkles },
  { at: 16500, text: "Suggested for 8.55 kW of panels: 8 kW three-phase hybrid (107%)", status: "live", icon: Zap },
  { at: 19800, text: "Three-phase inverter: installation fee and meter added", status: "live", icon: Zap },
  { at: 23100, text: "From output and the bill: 16 kWh battery recommended", status: "live", icon: BatteryCharging },
  { at: 26400, text: "Strings drawn and checked against the inverter", status: "live", icon: Sparkles },
];
const AUTO_TOTAL = 31500;

/** What each step shows, said plainly beneath the demo. Every line is something the designer does today. */
const NARRATION: { title: string; body: string }[] = [
  {
    title: "Open a lead and the roof is already there.",
    body: "The site is created from the lead's address: the roof from above, to scale, ready to design. No typing the address in again.",
  },
  {
    title: "Lay your first panels.",
    body: "The racking is worked out by panel as you go: rails, splices and roof brackets are counted and priced in the quote.",
  },
  {
    title: "Add another array.",
    body: "Every panel you add updates the quote: more rails, more brackets, and the installation cost for the bigger system.",
  },
  {
    title: "A third array, on the flat garage roof.",
    body: "The split array is picked up and its installation cost added at your rate. The flat roof gets its tin kit and Kliplok interfaces.",
  },
  {
    title: "Tilt the panels on the flat roof.",
    body: "Panels on a flat roof tilted more than 5° automatically add tilt kits and the tilt frame installation cost.",
  },
  {
    title: "The inverter is suggested for you.",
    body: "From the kW of panels on the roof, the designer suggests the inverter that suits, with the reason. No working out which one to add.",
  },
  {
    title: "Three-phase is costed on its own.",
    body: "Choose a three-phase inverter and the three-phase installation fee and three-phase smart meter join the quote.",
  },
  {
    title: "The battery is recommended.",
    body: "From what the panels make and the customer's bill, the designer recommends how much storage the home needs.",
  },
  {
    title: "The panels are strung.",
    body: "Strings are drawn automatically and checked against the inverter's voltage and current limits.",
  },
];

/** Where the eye goes at each step: the part of the picture lit (x, y, width, height), the quote lines and the overlays that go with it. */
type Overlay = "lead" | "stats" | "kit" | "supply" | "bill";
const FOCUS: { area: [number, number, number, number] | null; keys: string[]; overlays: Overlay[] }[] = [
  { area: [108, 46, 508, 240], keys: [], overlays: ["lead"] },
  { area: [156, 58, 252, 104], keys: ["panels", "rails", "splices", "tile", "install"], overlays: ["stats"] },
  { area: [118, 104, 76, 112], keys: ["panels", "rails", "splices", "tile", "install"], overlays: ["stats"] },
  { area: [450, 176, 166, 110], keys: ["tin", "kliplok", "split"], overlays: ["stats"] },
  { area: [450, 176, 166, 110], keys: ["tiltKit", "tilt"], overlays: [] },
  { area: [430, 232, 32, 36], keys: ["inverter"], overlays: ["kit"] },
  { area: [430, 232, 32, 36], keys: ["phase", "meter"], overlays: ["supply"] },
  { area: [430, 204, 32, 64], keys: ["battery", "batteryInstall"], overlays: ["kit", "bill"] },
  { area: [114, 56, 500, 230], keys: [], overlays: [] },
];
/** The spotlight's move from one part of the picture to the next. */
const SPOT_MOVE = "x 700ms ease, y 700ms ease, width 700ms ease, height 700ms ease, opacity 500ms ease";
/** An overlay that isn't part of what is being shown steps back. */
const dim = (on: boolean) => (on ? "opacity-100" : "opacity-35");
/** How long after its step begins the inverter (or battery) is chosen from the dropdown and goes on the design. */
const CHOSEN_AFTER = 2200;

const railLengths = (n: number) => Math.ceil((n * (1.134 + 0.1) * 2 * 1.05) / 4.8);

interface QuoteLine {
  key: string;
  group: string;
  label: string;
  amount: number;
  /** The step it first appeared at, and the last step it changed at. */
  from: number;
  changed: number;
}

/** The quote at a step, line by line, with example prices. */
function quoteAt(step: number, chosen: { inverter: boolean; battery: boolean }): QuoteLine[] {
  const panels = step >= 3 ? 18 : step >= 2 ? 14 : step >= 1 ? 11 : 0;
  if (!panels) return [];
  const counted = Math.min(step, 3);
  const kw = (panels * WATTS) / 1000;
  const tiled = Math.min(panels, 14);
  const lines: QuoteLine[] = [
    { key: "panels", group: "Panels", label: `${panels} × ${WATTS} W panels`, amount: panels * 168, from: 1, changed: counted },
    {
      key: "rails",
      group: "Racking",
      label: `Rails (${railLengths(panels)} lengths)`,
      amount: railLengths(panels) * 58,
      from: 1,
      changed: counted,
    },
    {
      key: "splices",
      group: "Racking",
      label: `Rail splices (${railLengths(panels)})`,
      amount: railLengths(panels) * 9,
      from: 1,
      changed: counted,
    },
    {
      key: "tile",
      group: "Racking",
      label: `Roof kits, tile (${Math.ceil((tiled * WATTS) / 2000)})`,
      amount: Math.ceil((tiled * WATTS) / 2000) * 62,
      from: 1,
      changed: Math.min(step, 2),
    },
  ];
  if (step >= 3)
    lines.push(
      { key: "tin", group: "Racking", label: "Roof kit, tin, flat garage (1)", amount: 64, from: 3, changed: 3 },
      { key: "kliplok", group: "Racking", label: "Kliplok interfaces (10)", amount: 10 * 6, from: 3, changed: 3 },
    );
  if (step >= 4) lines.push({ key: "tiltKit", group: "Racking", label: "Tilt kit, 10 to 15° (1)", amount: 95, from: 4, changed: 4 });
  if (chosen.inverter)
    lines.push({ key: "inverter", group: "Inverter", label: "8 kW three-phase hybrid inverter", amount: 2450, from: 5, changed: 5 });
  if (chosen.battery)
    lines.push({ key: "battery", group: "Battery", label: "16 kWh battery (2 modules)", amount: 6400, from: 7, changed: 7 });
  lines.push({
    key: "install",
    group: "Installation",
    label: `Solar installation: ${kw.toFixed(2)} kW`,
    amount: kw * 300,
    from: 1,
    changed: counted,
  });
  if (step >= 3) lines.push({ key: "split", group: "Installation", label: "Split array: a third array", amount: 150, from: 3, changed: 3 });
  if (step >= 4) lines.push({ key: "tilt", group: "Installation", label: "Tilt frames: 4 panels", amount: 60, from: 4, changed: 4 });
  if (step >= 6)
    lines.push(
      { key: "phase", group: "Installation", label: "Three-phase installation", amount: 150, from: 6, changed: 6 },
      { key: "meter", group: "Electrical", label: "Smart meter, three phase", amount: 310, from: 6, changed: 6 },
    );
  if (chosen.battery)
    lines.push({ key: "batteryInstall", group: "Installation", label: "Battery installation", amount: 1800, from: 7, changed: 7 });
  return lines;
}

export function AutomationDemo() {
  const [t, playing] = useTimeline(AUTO_TOTAL);
  const step = STEPS.reduce((s, x, i) => (t >= x.at ? i : s), 0);
  const now = STEPS[step];
  const into = t - now.at;
  // The inverter and the battery are chosen from their dropdowns a moment into their steps, as a person would.
  const chosen = { inverter: step > 5 || (step === 5 && into >= CHOSEN_AFTER), battery: step > 7 || (step === 7 && into >= CHOSEN_AFTER) };
  const menu = step === 5 && into < CHOSEN_AFTER + 600 ? "inverter" : step === 7 && into < CHOSEN_AFTER + 600 ? "battery" : null;
  const pressing = menu !== null && into >= CHOSEN_AFTER - 450;
  const focus = FOCUS[step];
  const lit = (o: Overlay) => focus.overlays.includes(o);
  const [fx, fy, fw, fh] = focus.area ?? [0, 0, 640, 400];
  const lines = quoteAt(step, chosen);
  const price = lines.reduce((s, l) => s + l.amount, 0) * 1.2 * 1.1;
  const panels = ARRAYS.filter((a) => step >= a.at).reduce((s, a) => s + a.spots.length, 0);
  const strung = step >= 8;
  const Icon = now.icon;

  return (
    <figure
      ref={playing}
      className="grid w-full min-w-0 gap-3 lg:grid-cols-[minmax(0,1fr)_19rem]"
      aria-label="The quote building itself: an example"
    >
      <div
        aria-hidden
        className="pointer-events-none relative select-none overflow-hidden rounded-xl border border-line bg-canvas p-2 [container-type:inline-size]"
      >
        <div className="relative overflow-hidden rounded-lg">
          <svg viewBox="0 0 640 400" className="block w-full">
            {/* A made-up home from above, drawn to read like an aerial photograph (`aerial-home.tsx`). */}
            <AerialScene />
            <PanelDefs />

            {ARRAYS.map((a, ai) =>
              a.spots.map((p, i) => {
                const on = step >= a.at;
                const tilted = ai === 2 && step >= 4;
                return (
                  <g
                    key={`${ai}-${i}`}
                    style={{ transitionDelay: on ? `${i * 90}ms` : "0ms" }}
                    className={clsx("transition-opacity duration-300", on ? "opacity-100" : "opacity-0")}
                  >
                    {tilted && <rect x={p.x + 2} y={p.y + p.h - 2} width={p.w - 2} height={9} fill="#000" fillOpacity="0.28" />}
                    <SolarPanel
                      x={p.x}
                      y={tilted ? p.y - 3 : p.y}
                      w={p.w}
                      h={tilted ? p.h - 6 : p.h}
                      tint={strung ? a.colour : undefined}
                      picked={step === a.at || (tilted && step === 4)}
                    />
                  </g>
                );
              }),
            )}
            {/* The strings, once drawn: a line through each array and its letter. */}
            {strung &&
              ARRAYS.map((a) => {
                const order = snake(a.spots);
                return (
                  <g key={a.letter}>
                    <polyline
                      points={order.map((c) => `${c.x},${c.y}`).join(" ")}
                      fill="none"
                      stroke="#fff"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <circle cx={order[0].x} cy={order[0].y} r="7" fill="#0b0c0e" stroke={a.colour} strokeWidth="1.2" />
                    <text x={order[0].x} y={order[0].y + 3.2} fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle">
                      {a.letter}
                    </text>
                  </g>
                );
              })}
            {/* The inverter and battery on the wall once added. */}
            {chosen.inverter && (
              <g transform="translate(446 250)">
                <rect x="-11" y="-14" width="22" height="28" rx="3" fill="#0b0c0e" stroke="var(--sun-line)" strokeWidth="1.2" />
                <path d="M1,-8 L-4,1 H0 L-1.5,8 L4,-1.5 H0 Z" fill="var(--sun-line)" />
              </g>
            )}
            {chosen.battery && (
              <g transform="translate(446 222)">
                <rect x="-10" y="-14" width="20" height="28" rx="3" fill="#0b0c0e" stroke="#86efac" strokeWidth="1.2" />
                <rect x="-5" y="-6" width="10" height="14" rx="1" fill="none" stroke="#86efac" strokeWidth="1" />
              </g>
            )}

            {/* The spotlight: everything but the part being worked on is dimmed, and that part is ringed. It moves smoothly from one step to the next. */}
            <defs>
              <filter id="dm-soft" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
              <mask id="dm-spot" maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="400">
                <rect width="640" height="400" fill="white" />
                <rect
                  rx="12"
                  fill="black"
                  filter="url(#dm-soft)"
                  style={{ x: fx - 6, y: fy - 6, width: fw + 12, height: fh + 12, transition: SPOT_MOVE }}
                />
              </mask>
            </defs>
            <rect
              width="640"
              height="400"
              fill="#05070a"
              mask="url(#dm-spot)"
              style={{ opacity: focus.area ? 0.6 : 0, transition: "opacity 500ms ease" }}
            />
            <rect
              rx="10"
              fill="none"
              stroke="var(--sun-line)"
              strokeWidth="1.6"
              style={{ x: fx - 4, y: fy - 4, width: fw + 8, height: fh + 8, opacity: focus.area ? 0.95 : 0, transition: SPOT_MOVE }}
            />
          </svg>

          {/* The kit, top centre, as in the designer: the inverter, the panels (with how many) and the battery. Each opens its choices beneath it. */}
          <div className={clsx("absolute left-1/2 top-[1.5cqw] z-10 -translate-x-1/2 transition-opacity duration-500", dim(lit("kit")))}>
            <div className="flex items-center">
              <span
                className={clsx(
                  "-mr-[3cqw] flex h-[5cqw] w-[8cqw] items-center justify-start rounded-l-full border pl-[1.4cqw] shadow-lift",
                  menu === "inverter" ? "border-primary bg-primary text-primary-ink" : "border-line bg-surface/95 text-ink",
                )}
              >
                <Zap className="size-[2.3cqw]" />
              </span>
              <span className="relative z-10 flex size-[7.4cqw] flex-col items-center justify-center rounded-full border border-line bg-surface text-ink shadow-lift">
                <svg
                  viewBox="0 0 24 24"
                  className="size-[2.8cqw]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                >
                  <path d="M5.2 4h13.6l2.7 12H2.5z" />
                  <path d="M3.9 10h16.2M9.4 4 8 16M14.6 4 16 16" strokeWidth="1.2" />
                </svg>
                <span className="text-[1.25cqw] font-medium leading-none tabular-nums">{panels}</span>
              </span>
              <span
                className={clsx(
                  "-ml-[3cqw] flex h-[5cqw] w-[8cqw] items-center justify-end rounded-r-full border pr-[1.4cqw] shadow-lift",
                  menu === "battery" ? "border-primary bg-primary text-primary-ink" : "border-line bg-surface/95 text-ink",
                )}
              >
                <BatteryCharging className="size-[2.3cqw]" />
              </span>
            </div>
            {menu === "inverter" && (
              <div className="absolute left-1/2 top-full mt-[1cqw] w-[44cqw] -translate-x-1/2 animate-[fade-up_250ms_ease-out] rounded-lg border border-line bg-surface p-[1.2cqw] shadow-lift">
                <p className="flex items-center justify-center gap-[0.8cqw] rounded-md border border-forest px-[1cqw] py-[0.9cqw] text-[1.45cqw] font-medium text-ink">
                  <Sparkles className="size-[1.8cqw] text-sun-ink" /> Suggest one for these panels
                </p>
                <div className="mt-[0.8cqw] space-y-[0.6cqw] rounded-md border border-sun-line bg-sun p-[0.8cqw]">
                  <div className="rounded-md bg-surface p-[1cqw]">
                    <p className="text-[1.05cqw] font-medium uppercase tracking-[0.16em] text-muted">
                      Three phase hybrid (takes a battery)
                    </p>
                    <p className="mt-[0.3cqw] text-[1.5cqw] font-semibold text-ink">8 kW three-phase hybrid inverter</p>
                    <p className="mt-[0.3cqw] text-[1.25cqw] leading-snug text-ink-2">
                      8.55 kW of panels is 107% of its 8 kW, within the 133% it takes. 2 inputs: strings can be checked.
                    </p>
                    <span
                      className={clsx(
                        "mt-[0.6cqw] inline-block rounded px-[0.8cqw] py-[0.3cqw] text-[1.35cqw] font-semibold underline underline-offset-4 transition-colors",
                        pressing ? "bg-sun-line text-white no-underline" : "text-ink",
                      )}
                    >
                      Use this one
                    </span>
                  </div>
                  <div className="rounded-md bg-surface/70 p-[1cqw] opacity-70">
                    <p className="text-[1.05cqw] font-medium uppercase tracking-[0.16em] text-muted">Single phase hybrid</p>
                    <p className="mt-[0.3cqw] text-[1.4cqw] font-semibold text-ink">10 kW single-phase hybrid inverter</p>
                  </div>
                </div>
              </div>
            )}
            {menu === "battery" && (
              <div className="absolute left-1/2 top-full mt-[1cqw] w-[44cqw] -translate-x-1/2 animate-[fade-up_250ms_ease-out] rounded-lg border border-line bg-surface p-[1.2cqw] shadow-lift">
                <p className="text-[1.05cqw] font-medium uppercase tracking-[0.16em] text-muted">On this design</p>
                <p className="mt-[0.3cqw] text-[1.35cqw] text-muted">None: this design is solar only.</p>
                <div className="mt-[0.8cqw] rounded-md border border-sun-line bg-sun p-[1cqw]">
                  <p className="flex items-center gap-[0.6cqw] text-[1.5cqw] font-semibold text-sun-ink">
                    <Sparkles className="size-[1.8cqw]" /> Recommended for this home: about 16 kWh
                  </p>
                  <p className="mt-[0.3cqw] text-[1.25cqw] leading-snug text-ink-2">
                    Sized from what the panels spare on a middling day and the evenings on the customer&apos;s bill.
                  </p>
                  <div className="mt-[0.6cqw] rounded-md bg-surface p-[1cqw]">
                    <p className="text-[1.45cqw] font-semibold text-ink">2 × 8 kWh battery module</p>
                    <p className="text-[1.2cqw] text-ink-2">Same maker as the inverter on the design.</p>
                    <span
                      className={clsx(
                        "mt-[0.5cqw] inline-block rounded px-[0.8cqw] py-[0.3cqw] text-[1.35cqw] font-semibold underline underline-offset-4 transition-colors",
                        pressing ? "bg-sun-line text-white no-underline" : "text-ink",
                      )}
                    >
                      Use this
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* What the design adds up to, top left. */}
          <div
            className={clsx(
              "absolute left-[1.5cqw] top-[1.5cqw] flex items-stretch overflow-hidden rounded-lg bg-ink text-white shadow-lift transition-opacity duration-500",
              dim(lit("stats")),
            )}
          >
            <div className="px-[1.8cqw] py-[1cqw]">
              <p className="text-[1.15cqw] font-medium uppercase tracking-[0.2em] text-white/50">Solar</p>
              <p className="text-[2.6cqw] font-medium tabular-nums leading-tight text-sun-line">
                {((panels * WATTS) / 1000).toFixed(2)} kW
              </p>
            </div>
            <div className="border-l border-white/15 px-[1.8cqw] py-[1cqw]">
              <p className="text-[1.15cqw] font-medium uppercase tracking-[0.2em] text-white/50">Arrays</p>
              <p className="text-[2.6cqw] font-medium tabular-nums leading-tight">{ARRAYS.filter((a) => step >= a.at).length}</p>
            </div>
            <div className="border-l border-white/15 px-[1.8cqw] py-[1cqw]">
              <p className="text-[1.15cqw] font-medium uppercase tracking-[0.2em] text-white/50">Stores</p>
              <p className="text-[2.6cqw] font-medium tabular-nums leading-tight">{step >= 7 ? "16 kWh" : "–"}</p>
            </div>
          </div>
          {/* The lead it came from, top right; the supply and bill once known. */}
          <div className="absolute right-[1.5cqw] top-[1.5cqw] flex flex-col items-end gap-[0.8cqw]">
            <span
              className={clsx(
                "flex items-center gap-[0.8cqw] rounded-full border bg-surface/95 px-[1.6cqw] py-[0.8cqw] text-[1.5cqw] text-ink shadow-lift transition-opacity duration-500",
                lit("lead") ? "border-sun-line ring-2 ring-sun-line" : "border-line",
                dim(lit("lead")),
              )}
            >
              <MapPin className="size-[1.8cqw] text-sun-line" /> Sarah N. · 14 Sample Street
            </span>
            {step >= 6 && (
              <span
                className={clsx(
                  "rounded-full bg-ink px-[1.6cqw] py-[0.6cqw] text-[1.4cqw] font-medium text-white shadow-lift transition-opacity duration-500",
                  lit("supply") ? "ring-2 ring-sun-line" : "",
                  dim(lit("supply")),
                )}
              >
                Supply: three phase
              </span>
            )}
            {step >= 7 && (
              <span
                className={clsx(
                  "rounded-full bg-ink px-[1.6cqw] py-[0.6cqw] text-[1.4cqw] font-medium text-white shadow-lift transition-opacity duration-500",
                  lit("bill") ? "ring-2 ring-sun-line" : "",
                  dim(lit("bill")),
                )}
              >
                Bill: $620 a quarter
              </span>
            )}
          </div>
          {/* What just happened, bottom centre. */}
          <div
            key={step}
            className="absolute bottom-[2.5cqw] left-1/2 flex max-w-[92%] -translate-x-1/2 animate-[fade-up_300ms_ease-out] items-center gap-[1cqw] rounded-full border border-line bg-surface/95 py-[0.9cqw] pl-[1.2cqw] pr-[1.8cqw] text-[1.75cqw] text-ink shadow-lift backdrop-blur-md"
          >
            <span className="flex size-[3.4cqw] shrink-0 items-center justify-center rounded-full bg-sun-line text-white">
              <Icon className="size-[1.9cqw]" />
            </span>
            <span className="truncate">{now.text}</span>
            {now.status === "soon" && <SoonTag className="shrink-0 !text-[1.2cqw]" />}
          </div>
        </div>
      </div>

      {/* The quote, beside the picture, line by line as the design grows. */}
      <div aria-hidden className="pointer-events-none flex min-h-[22rem] select-none flex-col rounded-xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Quote</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-sun px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-sun-ink">
            <Sparkles className="size-3" /> Builds itself
          </span>
        </div>
        <ul className="mt-3 flex-1 space-y-1">
          {lines.length === 0 && <li className="py-6 text-center text-[13px] text-muted">Waiting for the first panel…</li>}
          {lines.map((l) => {
            const fresh = focus.keys.length ? focus.keys.includes(l.key) : l.changed === step;
            const back = focus.keys.length > 0 && !fresh;
            return (
              <li
                key={l.key}
                className={clsx(
                  "flex items-baseline justify-between gap-3 rounded px-2 py-1 text-[12.5px] transition-all duration-500",
                  fresh ? "bg-sun text-ink ring-1 ring-sun-line" : "text-ink-2",
                  back && "opacity-35",
                )}
              >
                <span className="min-w-0 truncate">
                  {fresh && <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-sun-ink">Auto</span>}
                  {l.label}
                </span>
                <span className="shrink-0 tabular-nums">{money(l.amount)}</span>
              </li>
            );
          })}
        </ul>
        <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
          <span className="text-[12px] text-muted">With your margin and GST</span>
          <span className="text-[20px] font-medium tabular-nums text-ink">{lines.length ? money(price) : "–"}</span>
        </div>
      </div>
      {/* The narration: what just happened, in plain words, with where the demo is up to. */}
      <div className="rounded-xl border border-line bg-surface px-5 py-4 lg:col-span-2">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted tabular-nums">
            {step + 1} of {STEPS.length}
          </span>
          <span className="flex flex-1 gap-1" aria-hidden>
            {STEPS.map((_, i) => (
              <span key={i} className={clsx("h-1 flex-1 rounded-full transition-colors", i <= step ? "bg-sun-line" : "bg-surface-2")} />
            ))}
          </span>
        </div>
        <p key={`t${step}`} className="mt-3 animate-[fade-up_300ms_ease-out] text-[17px] font-medium tracking-tight text-ink">
          {NARRATION[step].title}
        </p>
        <p key={`b${step}`} className="mt-1 animate-[fade-up_300ms_ease-out] text-[15px] leading-relaxed text-ink-2">
          {NARRATION[step].body}
        </p>
      </div>
      <figcaption className="text-xs text-muted lg:col-span-2">
        An example on a drawn roof, with example prices. In the tool, the prices are your own and the roof is the real one from above.
      </figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// 2. A note and the proposal sent from the designer, answered like a text.

const NOTE = "Hi Sarah, here's your design with the battery we spoke about. Any questions, just reply here.";
const ASK = "Thanks! Could we add an EV charger too?";
const ANSWER = "Yes, added and your proposal's updated.";
/** The conversation's beats: the note typed and sent, the email arriving, the proposal opened, a question and its answer, the signature. */
const TALK = {
  typed: 3200,
  sent: 4000,
  emailed: 4800,
  opening: 6600,
  delivered: 7200,
  opened: 7800,
  asking: 9200,
  asked: 10600,
  answered: 12600,
  signed: 14800,
  total: 19000,
};

function Bubble({ mine, children, show = true }: { mine?: boolean; children: React.ReactNode; show?: boolean }) {
  if (!show) return null;
  return (
    <div className={clsx("flex animate-[fade-up_300ms_ease-out]", mine ? "justify-end" : "justify-start")}>
      <p
        className={clsx(
          "max-w-[85%] rounded-2xl px-3 py-1.5 text-[12.5px] leading-snug",
          mine ? "rounded-br-md bg-[#0a84ff] text-white" : "rounded-bl-md bg-surface-2 text-ink",
        )}
      >
        {children}
      </p>
    </div>
  );
}

/** The roof on the proposal: the demo home with its panels, cropped to the house and garage. */
function ProposalRoof() {
  return (
    <svg viewBox="104 40 516 250" className="mt-1.5 block w-full overflow-hidden rounded-md">
      <AerialScene />
      <PanelDefs />
      {ARRAYS.flatMap((a) => a.spots).map((p, i) => (
        <SolarPanel key={i} x={p.x} y={p.y} w={p.w} h={p.h} />
      ))}
    </svg>
  );
}

export function ConversationDemo() {
  const [t, playing] = useTimeline(TALK.total);
  const typed = NOTE.slice(0, Math.round(Math.min(1, t / TALK.typed) * NOTE.length));
  const sent = t >= TALK.sent;
  const record = [
    { at: TALK.sent, icon: Send, text: "Proposal sent with a note" },
    { at: TALK.emailed, icon: Mail, text: "Note emailed to Sarah, with her link" },
    { at: TALK.opened, icon: Check, text: "Opened by Sarah" },
    { at: TALK.asked, icon: MessageCircle, text: `Sarah: "${ASK}"` },
    { at: TALK.answered, icon: MessageCircle, text: "You replied (emailed to Sarah too)" },
    { at: TALK.signed, icon: FileSignature, text: "Signed. Moved to Won" },
  ].filter((r) => t >= r.at);

  return (
    <figure
      ref={playing}
      className="grid w-full gap-3 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)_minmax(0,0.85fr)]"
      aria-label="A proposal sent and answered from the designer: an example"
    >
      {/* In the designer: the chat beside the roof, and Send proposal. */}
      <div aria-hidden className="pointer-events-none flex min-h-[21rem] select-none flex-col rounded-xl border border-line bg-surface p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">In the designer</p>
        <div className="mt-3 flex flex-1 flex-col justify-end gap-2">
          <Bubble mine show={sent}>
            {NOTE}
          </Bubble>
          <Bubble show={t >= TALK.asked}>{ASK}</Bubble>
          <Bubble mine show={t >= TALK.answered}>
            {ANSWER}
          </Bubble>
        </div>
        <div className="mt-3 rounded-lg border border-line bg-canvas p-2.5">
          <p className="min-h-[3.4em] text-[12.5px] leading-snug text-ink">
            {sent ? <span className="text-muted">Message Sarah…</span> : typed}
            {!sent && <span className="ml-0.5 inline-block h-3.5 w-px animate-pulse bg-ink align-middle" />}
          </p>
          <div className="mt-2 flex justify-end">
            <span
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
                t >= TALK.typed && !sent ? "scale-95 bg-sun-line text-white" : "bg-primary text-primary-ink",
              )}
            >
              <Send className="size-3.5" /> Send proposal
            </span>
          </div>
        </div>
      </div>

      {/* What the customer sees: the email with the note and their link, then the proposal in the business's own colours with the chat beside it. */}
      <div aria-hidden className="pointer-events-none min-w-0 select-none">
        <div className="flex h-full min-h-[24rem] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lift">
          <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-2">
            <span className="flex gap-1">
              <span className="size-2 rounded-full bg-line-strong" />
              <span className="size-2 rounded-full bg-line-strong" />
              <span className="size-2 rounded-full bg-line-strong" />
            </span>
            <span className="min-w-0 flex-1 truncate rounded bg-surface px-2 py-0.5 text-[11px] text-muted">
              {t >= TALK.delivered ? "Your solar proposal" : "Sarah's inbox"}
            </span>
          </div>
          {t < TALK.emailed && <div className="flex flex-1 items-center justify-center text-[12.5px] text-muted">Sarah&apos;s inbox</div>}
          {t >= TALK.emailed && t < TALK.delivered && (
            <div className="flex-1 animate-[fade-up_300ms_ease-out] p-4">
              <p className="flex items-center gap-2 text-[11px] text-muted">
                <Mail className="size-3.5" /> New email · just now
              </p>
              <p className="mt-2 text-[14px] font-medium text-ink">Your Business Solar sent you a message</p>
              <p className="mt-2 rounded-md bg-surface-2 px-3 py-2 text-[12.5px] leading-snug text-ink-2">{NOTE}</p>
              <span
                className={clsx(
                  "mt-3 inline-flex rounded-md px-3 py-1.5 text-[12px] font-medium text-white transition-transform",
                  t >= TALK.opening ? "scale-95 bg-sun-line" : "bg-[#0f4c5c]",
                )}
              >
                Open your proposal
              </span>
              <p className="mt-2 text-[10.5px] text-muted">Sent by email. Sarah answers on her proposal.</p>
            </div>
          )}
          {t >= TALK.delivered && (
            <div className="grid flex-1 animate-[fade-up_300ms_ease-out] sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              {/* Some of the proposal: the business's brand, the roof with its panels, the system and the price. */}
              <div className="min-w-0 border-line sm:border-r">
                <div className="bg-[#0f4c5c] px-3 py-2.5 text-white">
                  <p className="text-[9.5px] uppercase tracking-[0.16em] text-white/70">Your logo · your colours</p>
                  <p className="text-[13.5px] font-medium">Your Business Solar</p>
                </div>
                <div className="px-3 py-2.5">
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">Proposal for Sarah</p>
                  <ProposalRoof />
                  <ul className="mt-2 space-y-0.5 text-[11.5px] text-ink-2">
                    <li className="flex justify-between gap-2">
                      <span>Solar</span>
                      <span className="tabular-nums text-ink">8.55 kW · 18 panels</span>
                    </li>
                    <li className="flex justify-between gap-2">
                      <span>Battery</span>
                      <span className="tabular-nums text-ink">16 kWh</span>
                    </li>
                    <li className="flex justify-between gap-2">
                      <span>Saving a year (estimate)</span>
                      <span className="tabular-nums text-ink">about $2,350</span>
                    </li>
                  </ul>
                  <div className="mt-2 flex items-baseline justify-between border-t border-line pt-2">
                    <span className="text-[11px] text-muted">You pay, after STCs</span>
                    <span className="text-[16px] font-medium tabular-nums text-ink">$21,480</span>
                  </div>
                  <span
                    className={clsx(
                      "mt-2 flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-[12px] font-medium",
                      t >= TALK.signed ? "bg-positive-soft text-positive" : "bg-[#0f4c5c] text-white",
                    )}
                  >
                    {t >= TALK.signed ? (
                      <>
                        <Check className="size-3.5" /> Signed by Sarah
                      </>
                    ) : (
                      "I'd like to go ahead"
                    )}
                  </span>
                </div>
              </div>
              {/* The chat, beside the proposal. */}
              <div className="flex min-w-0 flex-col">
                <p className="border-b border-line px-3 py-2 text-[11px] font-medium text-ink">Questions? Message Your Business Solar</p>
                <div className="flex flex-1 flex-col justify-end gap-2 px-2.5 py-2.5">
                  <Bubble>{NOTE}</Bubble>
                  {t >= TALK.asking && t < TALK.asked && (
                    <div className="flex justify-end">
                      <span className="rounded-2xl rounded-br-md bg-surface-2 px-3 py-2 text-[14px] leading-none text-muted">•••</span>
                    </div>
                  )}
                  <Bubble mine show={t >= TALK.asked}>
                    {ASK}
                  </Bubble>
                  <Bubble show={t >= TALK.answered}>{ANSWER}</Bubble>
                </div>
                <p className="mx-2.5 mb-2.5 rounded-full border border-line px-3 py-1.5 text-[11px] text-muted">Write a message</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* In the CRM: every step on the deal's record. */}
      <div aria-hidden className="pointer-events-none flex min-h-[21rem] select-none flex-col rounded-xl border border-line bg-surface p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">In your CRM · Sarah Nguyen</p>
        <ol className="mt-3 space-y-2.5">
          {record.length === 0 && <li className="text-[12.5px] text-muted">Nothing yet.</li>}
          {record.map((r, i) => {
            const Ico = r.icon;
            return (
              <li key={r.text} className="flex animate-[fade-up_300ms_ease-out] items-start gap-2.5">
                <span
                  className={clsx(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                    i === record.length - 1 ? "bg-sun-line text-white" : "bg-surface-2 text-ink-2",
                  )}
                >
                  <Ico className="size-3.5" />
                </span>
                <span className="text-[12.5px] leading-snug text-ink">{r.text}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <figcaption className="text-xs text-muted lg:col-span-3">An example, with a made-up business and customer.</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// 3. What a signature sets going.

const BOM = [
  ["475 W panels", 18],
  ["Rails, 4.8 m", 10],
  ["Rail splices", 10],
  ["Roof kits, tile", 4],
  ["Roof kit, tin", 1],
  ["Kliplok interfaces", 10],
  ["Tilt kit, 10 to 15°", 1],
  ["8 kW three-phase hybrid", 1],
  ["Battery module, 8 kWh", 2],
] as const;
const COSTED = [
  ["Solar installation", 2565],
  ["Split array", 150],
  ["Tilt frames", 60],
  ["Three-phase", 150],
  ["Battery", 1800],
] as const;
/** The order things happen in: signed, ordered, booked (with reminders), installed, and only then the installer's invoice. */
const AFTER = { signed: 0, order: 3000, schedule: 7000, installed: 11400, invoice: 12600, billed: 14200, total: 19500 };

function Stage({
  on,
  icon: Icon,
  title,
  status,
  children,
}: {
  on: boolean;
  icon: typeof Truck;
  title: string;
  status: FeatureStatus;
  children: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        "flex min-h-[19rem] flex-col rounded-xl border bg-surface p-4 transition-all duration-500",
        on ? "border-sun-line shadow-lift" : "border-line opacity-60",
      )}
    >
      <p className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-ink">
        <Icon className={clsx("size-4", on ? "text-sun-line" : "text-muted")} /> {title}
        {status === "soon" && <SoonTag />}
      </p>
      <div className="mt-3 flex-1">{children}</div>
    </div>
  );
}

export function AfterSigningDemo() {
  const [t, playing] = useTimeline(AFTER.total);
  const status = (key: string) => AFTER_STEPS.find((s) => s.key === key)?.status ?? "live";
  const expected = COSTED.reduce((s, [, n]) => s + n, 0);
  return (
    <figure ref={playing} className="w-full" aria-label="What a signed proposal sets going: an example">
      <div aria-hidden className="pointer-events-none grid select-none gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stage on={t >= AFTER.signed} icon={FileSignature} title="Signed proposals" status={status("signed")}>
          <ul className="space-y-1.5 text-[12.5px]">
            <li className="flex items-center justify-between rounded bg-sun px-2 py-1.5 text-ink">
              <span>Sarah N. · 8.55 kW + 16 kWh</span>
              <Check className="size-3.5 text-positive" />
            </li>
            <li className="flex justify-between px-2 py-1 text-ink-2">
              <span>Tom R. · 6.65 kW</span>
              <span className="text-muted">Mon</span>
            </li>
            <li className="flex justify-between px-2 py-1 text-ink-2">
              <span>Priya K. · 10 kWh</span>
              <span className="text-muted">Fri</span>
            </li>
          </ul>
        </Stage>
        <Stage on={t >= AFTER.order} icon={Truck} title="Ordering Station" status={status("order")}>
          <ul className="space-y-0.5 text-[12px]">
            {BOM.map(([name, qty], i) => (
              <li
                key={name}
                style={{ transitionDelay: `${i * 120}ms` }}
                className={clsx("flex justify-between transition-opacity duration-300", t >= AFTER.order ? "opacity-100" : "opacity-0")}
              >
                <span className="text-ink-2">{name}</span>
                <span className="tabular-nums text-ink">{qty}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-[11.5px] font-medium text-primary-ink">
              <Send className="size-3" /> Send to supplier
            </span>
            {status("send-order") === "soon" && <SoonTag />}
          </p>
        </Stage>
        <Stage on={t >= AFTER.schedule} icon={CalendarDays} title="Install Scheduler" status={status("scheduler")}>
          <div className="grid grid-cols-5 gap-1 text-center text-[10.5px] text-muted">
            {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
              <div key={d}>
                <p>{d}</p>
                <div
                  className={clsx(
                    "mt-1 h-12 rounded",
                    d === "Thu" && t >= AFTER.installed
                      ? "bg-positive text-[10px] leading-tight text-white"
                      : d === "Thu" && t >= AFTER.schedule
                        ? "bg-sun-line text-[10px] leading-tight text-white"
                        : "bg-surface-2",
                  )}
                >
                  {d === "Thu" && t >= AFTER.schedule && (
                    <span className="block px-0.5 pt-1.5">
                      Sarah N.{t >= AFTER.installed && <Check className="mx-auto mt-0.5 size-3" />}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-1.5 text-[11.5px]">
            {[
              { at: AFTER.schedule + 1500, text: "Reminder sent: install on Thursday" },
              { at: AFTER.schedule + 3000, text: "Reminder sent: clear the way to the switchboard" },
              { at: AFTER.installed, text: "Installed. Waiting for the installer's invoice" },
            ]
              .filter((r) => t >= r.at)
              .map((r) => (
                <li key={r.text} className="flex animate-[fade-up_300ms_ease-out] items-start gap-1.5 text-ink-2">
                  <Bell className="mt-0.5 size-3.5 shrink-0 text-sun-line" /> {r.text}
                </li>
              ))}
          </ul>
        </Stage>
        <Stage on={t >= AFTER.invoice} icon={ReceiptText} title="Installer Invoices" status={status("invoices")}>
          <ul className="space-y-0.5 text-[12px]">
            {COSTED.map(([name, n]) => (
              <li key={name} className="flex justify-between">
                <span className="text-ink-2">{name}</span>
                <span className="tabular-nums text-ink">{money(n)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 space-y-0.5 border-t border-line pt-2 text-[12px]">
            <p className="flex justify-between">
              <span className="text-muted">Allowed in the quote</span>
              <span className="tabular-nums">{money(expected)}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-muted">Their invoice</span>
              <span className="tabular-nums">{t >= AFTER.billed ? money(expected + 200) : "After the install"}</span>
            </p>
            {t >= AFTER.billed && (
              <p className="mt-1 animate-[fade-up_300ms_ease-out] rounded bg-warning-soft px-2 py-1 text-warning">
                +$200: switchboard work, not on the quote
              </p>
            )}
          </div>
        </Stage>
      </div>
      <div aria-hidden className="mt-3 hidden items-center justify-center gap-2 text-[12px] text-muted lg:flex">
        Signed <ArrowRight className="size-3.5" /> ordered <ArrowRight className="size-3.5" /> booked <ArrowRight className="size-3.5" />{" "}
        installed <ArrowRight className="size-3.5" /> invoice checked
      </div>
      <figcaption className="mt-2 text-xs text-muted">An example, with made-up customers and example prices.</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// Three designs, one click.

/** The example's three designs on the demo roof, with example figures. */
const THREE_EXAMPLE = [
  {
    name: "Quickest payback",
    promise: "The smallest outlay, paying for itself soonest.",
    system: "5.70 kW solar",
    pay: 5980,
    saving: 1450,
    payback: 4.1,
    panels: 12,
    battery: false,
  },
  {
    name: "Maximum return",
    promise: "Solar and a battery: more back over the years.",
    system: "8.55 kW · 16 kWh battery",
    pay: 21480,
    saving: 2350,
    payback: 9.1,
    panels: 18,
    battery: true,
    recommended: true,
  },
  {
    name: "Maximum independence",
    promise: "The most of your power from your own roof.",
    system: "10.45 kW · 24 kWh battery",
    pay: 28900,
    saving: 2650,
    payback: 10.9,
    panels: 22,
    battery: true,
  },
];
const THREE = { press: 1200, first: 2200, gap: 1400, total: 11000 };

/** The designer's "Three designs" pressed, and three priced, strung designs arriving one after another, each laid on the roof. */
export function ThreeDesignsDemo() {
  const [t, playing] = useTimeline(THREE.total);
  const spots = ARRAYS.flatMap((a) => a.spots);
  return (
    <figure ref={playing} className="w-full" aria-label="Three designs from one click: an example">
      <div aria-hidden className="pointer-events-none flex select-none justify-center">
        <span
          className={clsx(
            "inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-[14px] font-medium transition-all duration-300",
            t >= THREE.press && t < THREE.press + 500
              ? "scale-95 border-sun-line bg-sun-line text-white"
              : "border-line bg-surface text-ink shadow-lift",
          )}
        >
          <Sparkles className="size-4" /> Three designs
        </span>
      </div>
      <div aria-hidden className="pointer-events-none mt-8 grid select-none gap-4 md:grid-cols-3">
        {THREE_EXAMPLE.map((d, i) => {
          const on = t >= THREE.first + i * THREE.gap;
          return (
            <div
              key={d.name}
              className={clsx(
                "relative overflow-hidden rounded-2xl border bg-surface transition-all duration-700",
                on ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
                d.recommended ? "border-sun-line shadow-lift" : "border-line",
              )}
            >
              {d.recommended && (
                <span className="absolute left-4 top-3 z-10 rounded-full bg-sun-line px-2.5 py-0.5 text-[11px] font-medium text-white">
                  Recommended
                </span>
              )}
              <svg viewBox="104 40 516 250" className="block w-full">
                <AerialScene />
                <PanelDefs />
                {spots.slice(0, Math.min(d.panels, spots.length)).map((p, k) => (
                  <SolarPanel key={k} x={p.x} y={p.y} w={p.w} h={p.h} />
                ))}
                {d.battery && (
                  <g transform="translate(446 222)">
                    <rect x="-10" y="-14" width="20" height="28" rx="3" fill="#0b0c0e" stroke="#86efac" strokeWidth="1.2" />
                    <rect x="-5" y="-6" width="10" height="14" rx="1" fill="none" stroke="#86efac" strokeWidth="1" />
                  </g>
                )}
              </svg>
              <div className="p-5">
                <p className="text-[16px] font-semibold text-ink">{d.name}</p>
                <p className="mt-1 text-[13px] leading-snug text-muted">{d.promise}</p>
                <p className="mt-3 text-[13px] text-ink-2">{d.system}</p>
                <p className="mt-2 text-[24px] font-semibold tabular-nums tracking-tight text-ink">{money(d.pay)}</p>
                <p className="text-[12px] text-muted">after the federal rebate</p>
                <p className="mt-3 text-[13px] text-ink">
                  Saves about {money(d.saving)} a year · pays back in about {d.payback} years
                </p>
              </div>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-3 text-xs text-muted">
        An example on a drawn roof, with example figures. Every saving and payback is an estimate.
      </figcaption>
    </figure>
  );
}

/**
 * The made-up home as a Marketplace listing shows a roof (marketplace-launch.tsx): everything round the roof blurred
 * and darkened, the house and garage roofs sharp with the design on them. Drawn, not photographed: no real home.
 */
export function ListingRoofExample({ className }: { className?: string }) {
  const roofs = (
    <>
      <rect x="116" y="56" width="328" height="208" />
      <rect x="451" y="176" width="163" height="108" />
    </>
  );
  return (
    <svg
      viewBox="80 20 580 330"
      className={className}
      role="img"
      aria-label="An example listing's roof design, everything round the roof blurred"
    >
      <defs>
        <filter id="lst-blur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="10" />
        </filter>
        <clipPath id="lst-roof">{roofs}</clipPath>
      </defs>
      <g filter="url(#lst-blur)">
        <AerialScene />
      </g>
      <rect x="0" y="0" width="640" height="400" fill="#0b0b0c" fillOpacity="0.4" />
      <g clipPath="url(#lst-roof)">
        <AerialScene />
      </g>
      <g fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="0.8">
        {roofs}
      </g>
      <PanelDefs />
      {ARRAYS.flatMap((a) => a.spots).map((p, i) => (
        <SolarPanel key={i} x={p.x} y={p.y} w={p.w} h={p.h} />
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// 5. Just ask: a whole system typed into the design tool's "Ask Sol to change it" bar.

/** The request typed out, then the panels laid one by one, the inverter and the battery, then the reply. */
const HERO_ASK = { typeFrom: 700, perChar: 55, pressGap: 350, panelEvery: 110, total: 14000 };

/**
 * The sign-up page's hero (3 Nov 2026, Martin: sell the AI over the designer, not the designer): a request typed into
 * the design tool's command bar and done, on the made-up home. The words come from the page's copy (`ASK_DEMO`), and
 * what happens is what the design tool does with them: 17 panels to about 8 kW, an inverter and a battery by rule.
 */
export function AskDesignDemo({
  label,
  request,
  reply,
  clock,
}: {
  label: string;
  request: string;
  reply: string;
  /** The time into the demo when something else plays it (the hero's film), in place of its own timeline. */
  clock?: number;
}) {
  const [own, playing] = useTimeline(HERO_ASK.total);
  const t = clock ?? own;
  const typed = Math.max(0, Math.min(request.length, Math.floor((t - HERO_ASK.typeFrom) / HERO_ASK.perChar)));
  const pressAt = HERO_ASK.typeFrom + request.length * HERO_ASK.perChar + HERO_ASK.pressGap;
  const spots = ARRAYS.flatMap((a) => a.spots).slice(0, 17);
  const laid = t < pressAt + 300 ? 0 : Math.min(spots.length, Math.floor((t - pressAt - 300) / HERO_ASK.panelEvery) + 1);
  const panelsDone = pressAt + 300 + spots.length * HERO_ASK.panelEvery;
  const inverterOn = t >= panelsDone + 300;
  const batteryOn = t >= panelsDone + 800;
  const replyOn = t >= panelsDone + 1300;
  const kw = (laid * WATTS) / 1000;
  const pressing = t >= pressAt && t < pressAt + 350;
  return (
    <figure ref={playing} className="w-full min-w-0" aria-label={`${request}: an example in the design tool`}>
      <div
        aria-hidden
        className="pointer-events-none relative select-none overflow-hidden rounded-2xl bg-surface shadow-[0_30px_80px_-30px_rgba(11,11,12,0.35)] ring-1 ring-line [container-type:inline-size]"
      >
        <div className="flex h-7 items-center gap-1.5 border-b border-line bg-surface-2 px-3">
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
          <span className="size-2.5 rounded-full bg-line-strong" />
        </div>
        {/* The figures over the picture, as in the design tool. */}
        <div className="grid grid-cols-3 gap-px bg-white/10 text-white">
          {[
            { k: "Solar", v: laid ? `${kw.toFixed(2)} kW` : "0.00 kW", s: `${laid} panels` },
            { k: "Inverter", v: inverterOn ? "8 kW" : "–", s: inverterOn ? "hybrid" : "none yet" },
            { k: "Battery", v: batteryOn ? "16 kWh" : "–", s: batteryOn ? "2 modules" : "none yet" },
          ].map((f) => (
            <div key={f.k} className="bg-primary px-[2.4cqw] py-[1.4cqw]">
              <p className="text-[1.5cqw] uppercase tracking-[0.14em] text-white/55">{f.k}</p>
              <p className="text-[3cqw] font-medium tabular-nums leading-tight text-sun-line">{f.v}</p>
              <p className="text-[1.5cqw] text-white/60">{f.s}</p>
            </div>
          ))}
        </div>
        <div className="relative">
          <svg viewBox="104 30 520 320" className="block w-full">
            <AerialScene />
            <PanelDefs />
            {spots.slice(0, laid).map((p, i) => (
              <SolarPanel key={i} x={p.x} y={p.y} w={p.w} h={p.h} picked={i >= laid - 2 && laid < spots.length} />
            ))}
            {inverterOn && (
              <g transform="translate(560 168)">
                <rect x="-13" y="-11" width="26" height="22" rx="3" fill="#0b0c0e" stroke="var(--sun-line)" strokeWidth="1.2" />
                <text y="3.5" textAnchor="middle" fontSize="8" fontWeight="600" fill="#fff">
                  INV
                </text>
              </g>
            )}
            {batteryOn && (
              <g transform="translate(592 168)">
                <rect x="-10" y="-14" width="20" height="28" rx="3" fill="#0b0c0e" stroke="#86efac" strokeWidth="1.2" />
                <rect x="-5" y="-6" width="10" height="14" rx="1" fill="none" stroke="#86efac" strokeWidth="1" />
              </g>
            )}
          </svg>
          {/* The command bar, floating over the picture as it does in the design tool. */}
          <div className="absolute inset-x-[6cqw] top-[3cqw]">
            <div
              className={clsx(
                "flex items-center gap-[1.4cqw] rounded-full bg-surface/95 px-[2cqw] py-[1.4cqw] shadow-lift ring-1 backdrop-blur transition-all duration-300",
                pressing ? "scale-[0.98] ring-sun-line" : "ring-line",
              )}
            >
              <SolBadge className="size-[3.2cqw] shrink-0" />
              <span className="min-w-0 flex-1 truncate text-[2.3cqw] text-ink">
                {typed ? (
                  <>
                    {request.slice(0, typed)}
                    {typed < request.length && <span className="ml-px inline-block h-[2.4cqw] w-px animate-pulse bg-ink align-middle" />}
                  </>
                ) : (
                  <span className="text-muted">{label}…</span>
                )}
              </span>
              <span
                className={clsx(
                  "grid size-[3.6cqw] shrink-0 place-items-center rounded-full text-white transition-colors",
                  typed === request.length ? "bg-sun-line" : "bg-line-strong",
                )}
              >
                <ArrowRight className="size-[2cqw]" />
              </span>
            </div>
            <p
              className={clsx(
                "mt-[1.2cqw] inline-flex items-start gap-[1cqw] rounded-2xl bg-surface/95 px-[2cqw] py-[1.2cqw] text-[2cqw] leading-snug text-ink shadow-lift ring-1 ring-line backdrop-blur transition-all duration-500",
                replyOn ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
              )}
            >
              <Check className="mt-[0.3cqw] size-[2.2cqw] shrink-0 text-sun-line" />
              {reply}
            </p>
          </div>
        </div>
      </div>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// 6. Ask Sol anything: the sign-up page's hero, requests typed and answered one after another.

type Exchange = { ask: string; answer: string };
const CHAT_PACE = { perChar: 32, think: 1000, hold: 2200, start: 500 };

/** When each request starts typing, is sent and is answered, and how long the whole loop runs. */
function chatTimes(prompts: readonly Exchange[]) {
  let at = CHAT_PACE.start;
  const times = prompts.map((p) => {
    const typeAt = at;
    const sendAt = typeAt + p.ask.length * CHAT_PACE.perChar;
    const answerAt = sendAt + CHAT_PACE.think;
    at = answerAt + CHAT_PACE.hold;
    return { typeAt, sendAt, answerAt };
  });
  return { times, total: at };
}

/**
 * The sign-up page's hero (3 Nov 2026, Martin: spark what's possible with AI, not a design picture): Sol's box typing
 * one request after another, each sent and answered, the latest three kept in view. Words from the page's copy
 * (`ASK_ANYTHING`); with reduced motion, the last three still.
 */
export function SolAskDemo({ label, prompts }: { label: string; prompts: readonly Exchange[] }) {
  const { times, total } = chatTimes(prompts);
  const [t, playing] = useTimeline(total, 50);
  const sent = prompts.map((p, i) => ({ ...p, ...times[i], i })).filter((x) => t >= x.sendAt);
  const shown = sent.slice(-3);
  const typing = prompts.findIndex((_, i) => t >= times[i].typeAt && t < times[i].sendAt);
  const typed = typing >= 0 ? prompts[typing].ask.slice(0, Math.floor((t - times[typing].typeAt) / CHAT_PACE.perChar)) : "";
  return (
    <figure ref={playing} className="w-full min-w-0" aria-label="Requests made to Sol, RENUABL's AI, and his answers: an example">
      <div
        aria-hidden
        className="pointer-events-none relative select-none overflow-hidden rounded-[28px] bg-primary p-5 text-white shadow-[0_40px_90px_-30px_rgba(11,11,12,0.55)] sm:p-7"
      >
        <div
          className="absolute -right-24 -top-24 size-72 rounded-full"
          style={{ background: "radial-gradient(closest-side, rgba(255,90,31,0.35), rgba(255,90,31,0))" }}
        />
        <div className="relative flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-white/10">
            <SolBadge className="size-6" />
          </span>
          <div>
            <p className="text-[15px] font-semibold">Sol</p>
            <p className="text-[12px] text-white/55">Your AI, inside RENUABL</p>
          </div>
        </div>
        <div className="relative mt-5 flex h-[22rem] flex-col justify-end gap-4 overflow-hidden sm:h-[24rem]">
          {shown.map((x) => (
            <div key={x.i} className="flex flex-col gap-2">
              <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-white px-4 py-2.5 text-[14px] leading-snug text-ink sm:text-[15px]">
                {x.ask}
              </p>
              <div className="flex max-w-[90%] items-start gap-2.5">
                <SolBadge className="mt-1 size-5 shrink-0" />
                {t >= x.answerAt ? (
                  <p className="rounded-2xl rounded-tl-md bg-white/10 px-4 py-2.5 text-[14px] leading-snug text-white/90 sm:text-[15px]">
                    {x.answer}
                  </p>
                ) : (
                  <span className="flex gap-1 rounded-2xl bg-white/10 px-4 py-3.5">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="size-1.5 animate-pulse rounded-full bg-sun-bright"
                        style={{ animationDelay: `${d * 150}ms` }}
                      />
                    ))}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="relative mt-5 flex items-center gap-3 rounded-full bg-white/10 px-4 py-3 ring-1 ring-white/15">
          <span className="min-w-0 flex-1 truncate text-[14px] sm:text-[15px]">
            {typed ? (
              <>
                {typed}
                <span className="ml-px inline-block h-4 w-px animate-pulse bg-white align-middle" />
              </>
            ) : (
              <span className="text-white/45">{label}…</span>
            )}
          </span>
          <span className={clsx("grid size-8 shrink-0 place-items-center rounded-full", typed ? "bg-sun-line" : "bg-white/15")}>
            <ArrowRight className="size-4" />
          </span>
        </div>
      </div>
    </figure>
  );
}
