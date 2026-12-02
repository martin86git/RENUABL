import { describe, expect, it } from "vitest";
import {
  NO_COUNTS,
  addCounts,
  healthOf,
  linkTable,
  overallHealth,
  rateWords,
  ratesOf,
  recipientsCsv,
  shortLink,
  timeline,
  type EmailCounts,
} from "./analytics";

const counts = (c: Partial<EmailCounts>): EmailCounts => ({ ...NO_COUNTS, ...c });

describe("ratesOf", () => {
  it("works each rate out of those delivered, and bounces out of those sent", () => {
    const r = ratesOf(counts({ sent: 1000, bounced: 20, opened: 392, clicked: 49, unsubscribed: 4, complained: 1 }));
    expect(r.delivered).toBe(980);
    expect(r.openRate).toBeCloseTo(0.4);
    expect(r.clickRate).toBeCloseTo(0.05);
    expect(r.clickToOpen).toBeCloseTo(0.125);
    expect(r.bounceRate).toBeCloseTo(0.02);
    expect(r.unsubscribeRate).toBeCloseTo(4 / 980);
    expect(r.complaintRate).toBeCloseTo(1 / 980);
  });

  it("leaves out people only a link scanner clicked for", () => {
    const r = ratesOf(counts({ sent: 100, opened: 40, clicked: 10, machineClicked: 4 }));
    expect(r.humanClicked).toBe(6);
    expect(r.clickRate).toBeCloseTo(0.06);
  });

  it("has no rates with nothing sent", () => {
    const r = ratesOf(NO_COUNTS);
    expect(r.openRate).toBeNull();
    expect(r.clickToOpen).toBeNull();
    expect(r.bounceRate).toBeNull();
  });
});

describe("rateWords", () => {
  it("keeps two places for small rates", () => {
    expect(rateWords(0.0008)).toBe("0.08%");
    expect(rateWords(0.234)).toBe("23.4%");
    expect(rateWords(0)).toBe("0%");
    expect(rateWords(null)).toBe("--");
  });
});

describe("healthOf", () => {
  it("says nothing until enough has gone", () => {
    expect(healthOf(counts({ sent: 30, complained: 5 }))).toEqual([]);
    expect(overallHealth([])).toBeNull();
  });

  it("stops on complaints over Gmail's limit, worst first", () => {
    const checks = healthOf(counts({ sent: 1000, opened: 300, complained: 4 }));
    expect(checks[0].key).toBe("complaints");
    expect(checks[0].health).toBe("stop");
    expect(overallHealth(checks)).toBe("stop");
  });

  it("watches bounces over 2%", () => {
    const checks = healthOf(counts({ sent: 1000, opened: 300, bounced: 30 }));
    expect(checks.find((c) => c.key === "bounces")?.health).toBe("watch");
  });

  it("flags low opens", () => {
    expect(healthOf(counts({ sent: 1000, opened: 50 })).find((c) => c.key === "opens")?.health).toBe("stop");
    expect(overallHealth(healthOf(counts({ sent: 1000, opened: 300 })))).toBe("good");
  });
});

describe("addCounts", () => {
  it("adds every figure", () => {
    expect(addCounts(counts({ sent: 2, clicks: 3 }), counts({ sent: 5, clicks: 1 }))).toMatchObject({ sent: 7, clicks: 4 });
  });
});

describe("timeline", () => {
  const now = new Date("2026-11-29T12:00:00Z");
  it("buckets by the hour in the first two days", () => {
    const t = timeline("2026-11-28T09:10:00Z", ["2026-11-28T09:20:00Z", "2026-11-28T11:05:00Z"], ["2026-11-28T09:30:00Z"], now);
    expect(t[0]).toEqual({ at: "2026-11-28T09:00:00.000Z", opened: 1, clicked: 1 });
    expect(t[2].opened).toBe(1);
    expect(t).toHaveLength(3);
  });

  it("goes by the day after that", () => {
    const t = timeline("2026-11-20T09:00:00Z", ["2026-11-25T03:00:00Z"], [], now);
    expect(t[0].at).toBe("2026-11-20T00:00:00.000Z");
    expect(t[5].opened).toBe(1);
  });

  it("is empty before anything has gone", () => {
    expect(timeline(null, [], [])).toEqual([]);
  });
});

describe("linkTable", () => {
  it("counts people and clicks a link, most clicked first", () => {
    const t = linkTable([
      { index: 0, url: "https://a.example/", sendId: "s1" },
      { index: 1, url: "https://b.example/x", sendId: "s1" },
      { index: 1, url: "https://b.example/x", sendId: "s2" },
      { index: 1, url: "https://b.example/x", sendId: "s2" },
    ]);
    expect(t[0]).toEqual({ index: 1, url: "https://b.example/x", people: 2, clicks: 3 });
    expect(t[1].people).toBe(1);
  });

  it("shows a link short", () => {
    expect(shortLink("https://www.renuabl.com.au/design?utm=x")).toBe("renuabl.com.au/design");
    expect(shortLink("https://renuabl.com.au/")).toBe("renuabl.com.au");
    expect(shortLink("https://www.renuabl.com.au/#pricing")).toBe("renuabl.com.au#pricing");
  });
});

describe("recipientsCsv", () => {
  it("guards cells that would run as formulas", () => {
    const csv = recipientsCsv([
      {
        email: "a@b.example",
        name: "=HYPERLINK(1)",
        company: "Sun, Co",
        status: "sent",
        sentAt: null,
        openedAt: null,
        opens: 0,
        clickedAt: null,
        clicks: 0,
        unsubscribedAt: null,
        bouncedAt: null,
        complainedAt: null,
      },
    ]);
    expect(csv.split("\n")[1]).toContain("'=HYPERLINK(1)");
    expect(csv).toContain('"Sun, Co"');
  });
});
