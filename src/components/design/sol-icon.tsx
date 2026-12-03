import { forwardRef, useId } from "react";
import type { LucideIcon, LucideProps } from "lucide-react";

/** A four-pointed sparkle with its sides drawn in, centred on (cx, cy) and reaching r from it: the AI's mark. */
function sparkle(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  const p = (x: number, y: number) => `${Math.round((cx + x) * 100) / 100} ${Math.round((cy + y) * 100) / 100}`;
  return `M${p(0, -r)}C${p(k, -k)} ${p(k, -k)} ${p(r, 0)}C${p(k, k)} ${p(k, k)} ${p(0, r)}C${p(-k, k)} ${p(-k, k)} ${p(-r, 0)}C${p(-k, -k)} ${p(-k, -k)} ${p(0, -r)}Z`;
}

/**
 * Sol's mark, small, in the line's colour (3 Dec 2026, Martin: "use the spark everywhere"): a spark over two lines of
 * text, Sol as written intelligence beside the voice agents' sound wave. Drawn like the icons beside it and typed as one.
 */
export const SolIcon = forwardRef<SVGSVGElement, LucideProps>(function SolIcon(
  { size = 24, color = "currentColor", strokeWidth: _w, absoluteStrokeWidth: _abs, ...rest },
  ref,
) {
  void _w;
  void _abs;
  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" {...rest}>
      <SparkShapes fill={color} />
    </svg>
  );
}) as LucideIcon;

/** Sol at small sizes in his own colour, where a round would be too much (a chat line, a box): the orange spark. */
export function SolBadgeFlat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <SparkShapes fill="#FF5A1F" />
    </svg>
  );
}

/**
 * The brain in Sol's sun, the one drawing for every sun (21 Nov 2026, Martin: the large sun's white lines are the look,
 * "make the small icons match too"): two hemispheres seen from above and a few folds, in fine white lines on a grid
 * whose box "11 12 78 78" is the disc. The live sun and `SolMark` both draw it, softly blended into the disc.
 */
export function SunBrainLines({ stroke = "white", width = 1.2 }: { stroke?: string; width?: number } = {}) {
  const half = (
    <>
      <path d="M48 17C37 13 24 18 20 30C13 35 11 47 16 55C12 64 17 76 27 80C31 87 41 89 48 85" />
      <path d="M45 25C37 24 31 28 32 35" />
      <path d="M22 40C29 37 36 41 35 48" />
      <path d="M44 38C39 41 43 47 38 51" />
      <path d="M19 59C26 56 32 60 30 67" />
      <path d="M45 57C37 57 33 63 36 70" />
      <path d="M33 78C37 74 43 76 44 72" />
    </>
  );
  return (
    <g fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {half}
      <g transform="translate(100 0) scale(-1 1)">{half}</g>
      <path d="M50 18C51 30 49 42 50 54C51 66 49 76 50 84" strokeOpacity={0.7} />
    </g>
  );
}

/**
 * Sol in his round (3 Dec 2026, Martin: "use the spark everywhere"): a graphite round like the voice agents', holding
 * the spark over two lines in his orange. Fills its box. `glow` is kept for the callers that pass it and draws nothing.
 */
export function SolMarkFlat({ className }: { className?: string; glow?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className ? `sol-sun ${className}` : "sol-sun"} aria-hidden>
      <circle cx="12" cy="12" r="12" fill="#3a3d43" />
      <g transform="translate(5.4 5.4) scale(0.55)">
        <SparkShapes fill="#FF5A1F" />
      </g>
    </svg>
  );
}

/**
 * Sol as an etching (22 Nov 2026, Martin, on Today's Business view: "only the outlines / etches of the brain. remove
 * the color from the sun", to keep the brand and the focus on intelligence without Sol's bright, intense look): the
 * same brain as `SunBrainLines` in fine lines of the text colour, with no disc, fill or glow.
 */
export function SolEtch({ className, width = 1.5 }: { className?: string; width?: number }) {
  return (
    <svg viewBox="9 10 82 82" className={className} aria-hidden>
      <SunBrainLines stroke="currentColor" width={width} />
    </svg>
  );
}

/**
 * The AI's stars that float over Sol's round, diagonally above it and outside it: a larger sparkle and a smaller one,
 * gold to orange. Placed by whoever draws the round.
 */
export function SolStars({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-star`} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFD27A" />
          <stop offset="1" stopColor="#FF5A1F" />
        </linearGradient>
      </defs>
      <path d={sparkle(9, 15, 8.4)} fill={`url(#${id}-star)`} />
      <path d={sparkle(19.4, 4.8, 4.2)} fill={`url(#${id}-star)`} />
    </svg>
  );
}

/**
 * Sol as written intelligence (3 Dec 2026, Martin: the voice agents are plainly a sound wave, so Sol, who writes, is a
 * spark over two lines of text; of four marks he chose "D, the spark"). Drawn in the text colour, for a graphite round.
 */
export function SolSpark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <SparkShapes fill="currentColor" />
    </svg>
  );
}

/** The spark over two lines of text on a 24 grid: one drawing for every Sol mark. */
function SparkShapes({ fill }: { fill: string }) {
  return (
    <>
      <path d="M15.5 2.5Q16 6 19.5 6.6Q16 7.2 15.5 10.7Q15 7.2 11.5 6.6Q15 6 15.5 2.5Z" fill={fill} />
      <rect x="4" y="13" width="14" height="2" rx="1" fill={fill} />
      <rect x="4" y="18" width="9" height="2" rx="1" fill={fill} />
    </>
  );
}
