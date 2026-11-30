import { describe, expect, it } from "vitest";
import {
  analyticsPath,
  attributionOf,
  cleanBatch,
  cleanPath,
  cleanTarget,
  fillDays,
  funnelCounts,
  isBot,
  percent,
  FUNNELS,
} from "./site-analytics";

const OWN = ["renuabl.com.au"];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";

describe("site analytics", () => {
  it("counts public pages only", () => {
    expect(analyticsPath("/")).toBe(true);
    expect(analyticsPath("/learn/batteries")).toBe(true);
    expect(analyticsPath("/design")).toBe(false);
    expect(analyticsPath("/p/abc")).toBe(false);
    expect(analyticsPath("/admin")).toBe(false);
  });

  it("keeps no query or token in a path", () => {
    expect(cleanPath("/learn/x?email=a@b.com#top")).toBe("/learn/x");
    expect(cleanPath("/brief/0123456789abcdef0123456789abcdef")).toBe("/brief/:id");
    expect(cleanPath("https://evil")).toBeNull();
  });

  it("says where a click goes safely", () => {
    expect(cleanTarget("tel:0400000000", OWN)).toBe("phone");
    expect(cleanTarget("mailto:a@b.com", OWN)).toBe("email");
    expect(cleanTarget("#pricing", OWN)).toBe("#pricing");
    expect(cleanTarget("https://www.renuabl.com.au/quote?x=1", OWN)).toBe("/quote");
    expect(cleanTarget("https://example.com/a/b?c", OWN)).toBe("example.com");
    expect(cleanTarget("javascript:alert(1)", OWN)).toBeNull();
  });

  it("reads a session's source as Google Analytics does", () => {
    expect(attributionOf({ utmSource: "Rexel", utmMedium: "email", utmCampaign: "Launch Nov" }, OWN)).toMatchObject({
      source: "rexel",
      medium: "email",
      campaign: "launch-nov",
    });
    expect(attributionOf({ gclid: "abc" }, OWN)).toMatchObject({ source: "google", medium: "cpc" });
    expect(attributionOf({ fbclid: "x", referrer: "https://l.instagram.com/" }, OWN)).toMatchObject({
      source: "instagram",
      medium: "paid-social",
    });
    expect(attributionOf({ referrer: "https://www.google.com.au/" }, OWN)).toMatchObject({ source: "google", medium: "organic" });
    expect(attributionOf({ referrer: "https://www.linkedin.com/feed" }, OWN)).toMatchObject({ source: "linkedin", medium: "social" });
    expect(attributionOf({ referrer: "https://solarquotes.com.au/x" }, OWN)).toMatchObject({
      source: "solarquotes.com.au",
      medium: "referral",
    });
    expect(attributionOf({ referrer: "https://www.renuabl.com.au/learn" }, OWN)).toMatchObject({ source: "(direct)", medium: "(none)" });
    expect(attributionOf({}, OWN)).toMatchObject({ source: "(direct)", medium: "(none)" });
  });

  it("leaves out robots and test browsers", () => {
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("Mozilla/5.0 HeadlessChrome/120")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot(UA)).toBe(false);
  });

  it("cleans a batch and drops private pages", () => {
    const now = Date.now();
    const b = cleanBatch(
      {
        v: "visitor123456",
        s: "session123456",
        a: { utm_source: "meta" },
        w: 390,
        e: [
          { k: "page", p: "/", t: now },
          { k: "page", p: "/design/deals/12", t: now },
          { k: "click", n: "  Request   a demo ", p: "/", h: "#demo", t: now },
          { k: "event", n: "signup-done", p: "/design/welcome", t: now },
          { k: "event", n: "<script>", p: "/", t: now },
        ],
      },
      UA,
      OWN,
      now,
    );
    expect(b?.device).toBe("mobile");
    expect(b?.attribution.source).toBe("meta");
    expect(b?.events.map((e) => [e.kind, e.name])).toEqual([
      ["page", "/"],
      ["click", "Request a demo"],
      ["event", "signup-done"],
      ["event", "script"],
    ]);
    expect(cleanBatch({ v: "bad", s: "session123456", e: [] }, UA, OWN)).toBeNull();
    expect(cleanBatch({ v: "visitor123456", s: "session123456", e: [{ k: "page", p: "/" }] }, "curl/8", OWN)).toBeNull();
  });

  it("counts a funnel step only after every step before it", () => {
    const steps = FUNNELS.find((f) => f.key === "signup")!.steps;
    const s = (pages: string[], events: string[]) => ({ pages: new Set(pages), events: new Set(events) });
    expect(
      funnelCounts(steps, [
        s(["/", "/get-started"], ["pricing-view", "signup-start", "account-made", "checkout-open", "signup-done"]),
        s(["/"], ["pricing-view"]),
        s(["/learn", "/get-started"], ["pricing-view", "signup-start"]),
        s(["/", "/get-started"], ["signup-start", "account-made"]),
      ]),
    ).toEqual([3, 2, 1, 1, 1, 1, 1]);
  });

  it("fills the days with no visits", () => {
    const out = fillDays([{ day: "2026-11-28", n: 4 }], "2026-11-29", 3, (day) => ({ day, n: 0 }));
    expect(out).toEqual([
      { day: "2026-11-27", n: 0 },
      { day: "2026-11-28", n: 4 },
      { day: "2026-11-29", n: 0 },
    ]);
  });

  it("says a share", () => {
    expect(percent(1, 4)).toBe("25%");
    expect(percent(1, 30)).toBe("3.3%");
    expect(percent(1, 0)).toBe("–");
  });
});
