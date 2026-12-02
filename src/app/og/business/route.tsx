import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SALES_HERO } from "@/lib/domain/design/sales-page";

/**
 * The front page's share picture: what iMessage, WhatsApp, Facebook and the rest draw under a link to
 * www.renuabl.com.au (19 Nov 2026, Martin: "super impactful and interesting for someone to open"; redrawn 30 Nov 2026,
 * Martin: "we can do a better and more impactful job with the RENUABL thumbnail that's shared in text messages").
 *
 * Sol is the focus (Martin: "a Sol where I can see more of the brain lines"): his whole sun-brain, large, on the right,
 * with two voice agents as glowing orbs on an orbit round him, purple and blue. On the left the real white wordmark
 * with its line, the headline (its last words in orange) and the line under it. Every picture is read from the site's own files when it is made, so
 * nothing is fetched over the network (the screenshot fetched before could fail and leave an empty frame).
 */
export const dynamic = "force-static";

const SIZE = { width: 1200, height: 630 };
const ORANGE = "#FF5A1F";
const GROUND = "#1d1f25";

const file = (path: string, type: string) => `data:${type};base64,${readFileSync(join(process.cwd(), path)).toString("base64")}`;

/** Sol as the page shows him: the hero's live sun with its brain, a see-through glow round it (the disc is half its width). */
const SOL_PNG = file("public/design/landing/sol-brain.png", "image/png");
/** The website's own wordmark with its line under it, in white (never RENUABL typed in another face). */
const LOGO_PNG = file("public/brand/renuabl-logo-tagline-white.png", "image/png");

/** A voice agent as a glowing orb in its own colour, its wave in white (30 Nov 2026, Martin: purple and blue). */
function VoiceOrb({ size, colour, glow }: { size: number; colour: string; glow: string }) {
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        borderRadius: 9999,
        background: `radial-gradient(circle at 32% 28%, #ffffff55 0%, ${colour} 38%, ${glow} 100%)`,
        boxShadow: `0 0 ${size * 0.5}px ${colour}aa, inset 0 0 ${size * 0.2}px #ffffff33`,
        alignItems: "center",
        justifyContent: "center",
        gap: size * 0.055,
      }}
    >
      {[0.35, 0.7, 1, 0.6, 0.35].map((v, i) => (
        <div key={i} style={{ width: size * 0.065, height: size * 0.44 * v, borderRadius: 9, background: "#ffffff" }} />
      ))}
    </div>
  );
}

export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background: `radial-gradient(ellipse at 70% 50%, #2c2f37 0%, ${GROUND} 50%, #111216 100%)`,
        color: "#ffffff",
      }}
    >
      {[
        [60, 560],
        [420, 600],
        [560, 40],
        [1150, 40],
        [1160, 580],
        [600, 560],
      ].map(([x, y], i) => (
        <div
          key={i}
          style={{ position: "absolute", left: x, top: y, width: 3, height: 3, borderRadius: 9, background: "rgba(255,255,255,0.4)" }}
        />
      ))}

      {/* The orbit the voice agents travel round Sol. */}
      <div
        style={{
          position: "absolute",
          left: 520,
          top: 95,
          width: 600,
          height: 440,
          borderRadius: 9999,
          border: "1.5px solid rgba(255,255,255,0.14)",
          transform: "rotate(-18deg)",
        }}
      />
      {/* Sol, the focus: his whole disc and the brain's lines. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn by ImageResponse, not the browser */}
      <img src={SOL_PNG} width={820} height={820} alt="" style={{ position: "absolute", left: 410, top: -95 }} />
      {/* The voice agents, purple and blue, on his orbit. */}
      <div style={{ position: "absolute", left: 535, top: 400, display: "flex" }}>
        <VoiceOrb size={118} colour="#8B5CF6" glow="#3b1d8f" />
      </div>
      <div style={{ position: "absolute", left: 1040, top: 92, display: "flex" }}>
        <VoiceOrb size={96} colour="#3B82F6" glow="#123a8a" />
      </div>

      {/* The words, on the left. */}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 0,
          height: 630,
          width: 560,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn by ImageResponse, not the browser */}
        <img src={LOGO_PNG} width={265} height={60} alt="" />
        <div style={{ display: "flex", marginTop: 40, fontSize: 34, lineHeight: 1.1, letterSpacing: -1, fontWeight: 600 }}>
          {SALES_HERO.headline[0]}
        </div>
        <div style={{ display: "flex", fontSize: 64, lineHeight: 1.05, letterSpacing: -2.5, fontWeight: 600, color: ORANGE }}>
          {SALES_HERO.headline[1]}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 4,
            fontSize: 34,
            lineHeight: 1.1,
            letterSpacing: -1,
            fontWeight: 600,
            color: "rgba(255,255,255,0.55)",
          }}
        >
          {SALES_HERO.headline[2]}
        </div>
        <div style={{ display: "flex", marginTop: 14, maxWidth: 420, fontSize: 22, lineHeight: 1.3, color: "rgba(255,255,255,0.6)" }}>
          {SALES_HERO.sub}
        </div>
      </div>
    </div>,
    SIZE,
  );
}
