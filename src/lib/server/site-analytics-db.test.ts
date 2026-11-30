/**
 * Runs against a real Postgres when TEST_DATABASE_URL is set (skipped otherwise; `npm run test:db` sets it): RENUABL's
 * own website analytics (site-analytics-repo.ts). Two sessions kept, then the summary staff read.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { cleanBatch } from "@/lib/domain/site-analytics";

const url = process.env.TEST_DATABASE_URL;
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15";

describe.skipIf(!url)("website analytics (database)", () => {
  let db: typeof import("./db");

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    db = await import("./db");
    await db.resetDbForTests();
    await db.query(`drop table if exists site_events`);
  });

  it("keeps sessions and sums them up", async () => {
    const repo = await import("./site-analytics-repo");
    const now = Date.now();
    const one = cleanBatch(
      {
        v: "visitorAAAAAAAA",
        s: "sessionAAAAAAAA",
        a: { utm_source: "google", utm_medium: "cpc", utm_campaign: "launch" },
        w: 1400,
        e: [
          { k: "page", p: "/", t: now - 60_000 },
          { k: "view", n: "pricing", p: "/", t: now - 50_000 },
          { k: "event", n: "pricing-view", p: "/", t: now - 50_000 },
          { k: "click", n: "Continue", p: "/", h: "#pricing", t: now - 40_000 },
          { k: "event", n: "signup-start", p: "/", t: now - 40_000 },
          { k: "event", n: "checkout-open", p: "/", t: now - 39_000 },
        ],
      },
      UA,
      ["renuabl.com.au"],
      now,
    )!;
    const two = cleanBatch(
      { v: "visitorBBBBBBBB", s: "sessionBBBBBBBB", a: {}, w: 1400, e: [{ k: "page", p: "/learn", t: now }] },
      UA,
      ["renuabl.com.au"],
      now,
    )!;
    await repo.keepEvents(one, { country: "AU", region: "VIC" });
    await repo.keepEvents(two, { country: null, region: null });

    const s = await repo.siteSummary("7d");
    expect(s.totals).toMatchObject({ visitors: 2, sessions: 2, pageViews: 2 });
    expect(s.totals.bounceRate).toBe(0.5);
    expect(s.days).toHaveLength(7);
    expect(s.sources.find((r) => r.label === "google")).toMatchObject({ sub: "cpc", count: 1, signups: 1 });
    expect(s.campaigns[0]).toMatchObject({ label: "launch", count: 1 });
    expect(s.funnels.find((f) => f.key === "signup")!.steps.map((x) => x.count)).toEqual([1, 1, 1, 1, 0]);
    expect(s.clicks[0]).toMatchObject({ label: "Continue", sub: "#pricing" });
    expect(s.recent).toHaveLength(2);
    expect(s.live).toBe(2);
  });
});
