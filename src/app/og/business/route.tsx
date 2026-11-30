import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { SALES_HERO } from "@/lib/domain/design/sales-page";

/**
 * The front page's share picture: what iMessage, WhatsApp, Facebook and the rest draw under a link to
 * www.renuabl.com.au (19 Nov 2026, Martin: "super impactful and interesting for someone to open"; redrawn 30 Nov 2026,
 * Martin: "we can do a better and more impactful job with the RENUABL thumbnail that's shared in text messages").
 *
 * Built round its middle, so a square crop (WhatsApp, some Android messages) still shows the logo, the headline and Sol:
 * the real white wordmark with its line, "Solar just got a brain." large, and Sol's own sun-brain rising over the
 * earth's curve as the launch emails show him. The two cards either side are the product at work (a voice agent on a
 * call, Sol's follow-up ready), with made-up names. Every picture is read from the site's own files when it is made, so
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

/** A voice agent's mark, as the page draws it: a graphite round with the wave in its colour. */
function VoiceMark({ size, colour = ORANGE }: { size: number; colour?: string }) {
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        borderRadius: 9999,
        background: "radial-gradient(circle at 35% 30%, #3a3d44 0%, #1d1f24 65%, #141519 100%)",
        border: `1px solid ${colour}77`,
        alignItems: "center",
        justifyContent: "center",
        gap: size * 0.06,
      }}
    >
      {[0.35, 0.7, 1, 0.6, 0.35].map((v, i) => (
        <div key={i} style={{ width: size * 0.07, height: size * 0.42 * v, borderRadius: 9, background: colour }} />
      ))}
    </div>
  );
}

/** A glass card on the dark, as the product's floating windows look. */
function Card({ children, left, top, tilt }: { children: React.ReactNode; left: number; top: number; tilt: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: 300,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        padding: "18px 20px",
        borderRadius: 22,
        background: "rgba(255,255,255,0.07)",
        border: "1px solid rgba(255,255,255,0.16)",
        boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
        transform: `rotate(${tilt}deg)`,
      }}
    >
      {children}
    </div>
  );
}

const small = { display: "flex", fontSize: 17, letterSpacing: 2, color: "rgba(255,255,255,0.55)" } as const;

export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background: `radial-gradient(ellipse at 50% 0%, #2c2f37 0%, ${GROUND} 55%, #121317 100%)`,
        color: "#ffffff",
      }}
    >
      {/* Stars, faint. */}
      {[
        [96, 70],
        [210, 150],
        [1080, 96],
        [990, 190],
        [150, 300],
        [1120, 300],
        [330, 60],
        [880, 60],
      ].map(([x, y], i) => (
        <div
          key={i}
          style={{ position: "absolute", left: x, top: y, width: 3, height: 3, borderRadius: 9, background: "rgba(255,255,255,0.45)" }}
        />
      ))}

      {/* The sun's light along the horizon. */}
      <div
        style={{
          position: "absolute",
          left: 100,
          top: 330,
          width: 1000,
          height: 560,
          borderRadius: 9999,
          background: "radial-gradient(ellipse at 50% 40%, rgba(255,90,31,0.55) 0%, rgba(255,90,31,0.16) 35%, rgba(255,90,31,0) 65%)",
        }}
      />
      {/* Sol, rising. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn by ImageResponse, not the browser */}
      <img src={SOL_PNG} width={600} height={600} alt="" style={{ position: "absolute", left: 300, top: 300 }} />
      {/* The earth's curve, in front of him. */}
      <div
        style={{
          position: "absolute",
          left: -500,
          top: 560,
          width: 2200,
          height: 1400,
          borderRadius: 9999,
          background: "linear-gradient(180deg, #24262d 0%, #121317 18%)",
          borderTop: "2px solid rgba(255,150,90,0.85)",
          boxShadow: "0 -8px 40px rgba(255,90,31,0.55)",
        }}
      />

      {/* A voice agent on a call. */}
      <Card left={34} top={368} tilt={-5}>
        <div style={small}>VOICE AGENT · ON A CALL</div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <VoiceMark size={46} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 23, fontWeight: 600 }}>Charlie is calling Jo</div>
            <div style={{ display: "flex", fontSize: 18, color: "rgba(255,255,255,0.65)" }}>Booking her a call · 02:14</div>
          </div>
        </div>
      </Card>
      {/* Sol's follow-up, ready. */}
      <Card left={866} top={368} tilt={5}>
        <div style={small}>SOL · DRAFTED FOR YOU</div>
        <div style={{ display: "flex", fontSize: 21, lineHeight: 1.3, color: "rgba(255,255,255,0.9)" }}>
          Hi Sam, here’s your home from above with the system we designed…
        </div>
        <div style={{ display: "flex" }}>
          <div style={{ display: "flex", padding: "6px 16px", borderRadius: 999, background: ORANGE, fontSize: 18, fontWeight: 600 }}>
            Send
          </div>
        </div>
      </Card>

      {/* The words, down the middle. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1200,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 46,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn by ImageResponse, not the browser */}
        <img src={LOGO_PNG} width={300} height={68} alt="" />
        <div style={{ display: "flex", marginTop: 34, fontSize: 104, lineHeight: 1, letterSpacing: -4, fontWeight: 600 }}>
          {SALES_HERO.headline[0]}
        </div>
        <div style={{ display: "flex", fontSize: 104, lineHeight: 1.04, letterSpacing: -4, fontWeight: 600, color: ORANGE }}>
          {SALES_HERO.headline[1]}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginTop: 14,
            fontSize: 36,
            fontWeight: 600,
            letterSpacing: -1,
            color: "rgba(255,255,255,0.85)",
          }}
        >
          {SALES_HERO.andVoice}
          <VoiceMark size={40} />
        </div>
      </div>
    </div>,
    SIZE,
  );
}
