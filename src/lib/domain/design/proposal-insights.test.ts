import { describe, expect, it } from "vitest";
import {
  cleanBeat,
  cleanWhat,
  mergeBeat,
  platformInsights,
  proposalInsights,
  readVisit,
  visitLine,
  type Beat,
  type Visit,
} from "./proposal-insights";

const beat = (b: Partial<Beat> = {}): Beat => ({
  visit: "abc12345",
  page: "proposal",
  device: "computer",
  active: 0,
  blocks: {},
  returns: {},
  scroll: 0,
  options: {},
  picks: {},
  taps: [],
  ups: 0,
  shown: [],
  ...b,
});
const visit = (b: Partial<Beat> = {}, at = "2026-11-30T01:00:00.000Z"): Visit => mergeBeat(null, beat(b), at);

describe("cleanBeat", () => {
  it("keeps what is known and drops the rest", () => {
    const b = cleanBeat({
      visit: "abc12345",
      page: "proposal",
      device: "phone",
      active: 999,
      blocks: { price: 20, "Bad Key": 5, roof: -3 },
      scroll: 140,
      taps: [{ block: "price", what: "Call 0412345678 now", kind: "figure", rage: true }],
      shown: ["cover", "price", "<x>"],
    });
    expect(b).not.toBeNull();
    expect(b!.active).toBe(120);
    expect(b!.blocks).toEqual({ price: 20 });
    expect(b!.scroll).toBe(100);
    expect(b!.taps[0]).toEqual({ block: "price", what: "Call … now", kind: "figure", rage: true });
    expect(b!.shown).toEqual(["cover", "price"]);
  });
  it("refuses a beat with no visit or page", () => {
    expect(cleanBeat({ page: "proposal" })).toBeNull();
    expect(cleanBeat({ visit: "abc12345", page: "elsewhere" })).toBeNull();
  });
  it("takes emails out of tapped words", () => expect(cleanWhat("jo@example.com")).toBe("…"));
});

describe("mergeBeat and readVisit", () => {
  it("adds beats up and keeps the furthest scroll", () => {
    let v = mergeBeat(null, beat({ active: 10, blocks: { price: 10 }, scroll: 40 }), "2026-11-30T01:00:00.000Z");
    v = mergeBeat(v, beat({ active: 5, blocks: { price: 3, roof: 2 }, scroll: 30, ups: 1 }), "2026-11-30T01:00:15.000Z");
    expect(v.active).toBe(15);
    expect(v.blocks).toEqual({ price: 13, roof: 2 });
    expect(v.scroll).toBe(40);
    expect(v.lastAt).toBe("2026-11-30T01:00:15.000Z");
    expect(readVisit(JSON.parse(JSON.stringify({ ...v, active: 500 })))?.active).toBe(500);
  });
});

describe("proposalInsights", () => {
  const shown = ["cover", "options", "system", "roof", "price", "accept", "terms"];
  it("says nothing when nobody has looked", () => {
    const i = proposalInsights([], { firstName: "Jo" });
    expect(i.visits).toBe(0);
    expect(i.signals).toEqual([]);
  });
  it("reads where the time went, what was missed, and what it may mean", () => {
    const i = proposalInsights(
      [
        visit({
          active: 200,
          blocks: { cover: 20, price: 120, roof: 60 },
          returns: { price: 3 },
          scroll: 70,
          shown,
          options: { payback: 80, return: 20 },
          picks: { "pick:payback": 2 },
        }),
        visit(
          { device: "phone", active: 60, blocks: { price: 30 }, taps: [{ block: "roof", what: "6.6 kW", kind: "figure", rage: true }] },
          "2026-12-02T01:00:00.000Z",
        ),
      ],
      {
        firstName: "Jo",
        options: [
          { key: "payback", name: "Fastest payback" },
          { key: "return", name: "Best return" },
        ],
      },
    );
    expect(i.visits).toBe(2);
    expect(i.days).toBe(2);
    expect(i.parts[0].id).toBe("price");
    expect(i.notReached).toContain("Your system");
    expect(i.options[0].name).toBe("Fastest payback");
    const words = i.signals.map((s) => s.text).join(" ");
    expect(words).toContain("Came back on 2 different days");
    expect(words).toContain("phone and a computer");
    expect(words).toContain("on the price");
    expect(words).toContain("Most interested in Fastest payback");
    expect(words).toContain('Tapped "6.6 kW"');
    expect(i.signals[0].tone).toBe("act");
  });
  it("says when the price was never reached", () => {
    const i = proposalInsights([visit({ active: 90, blocks: { cover: 90 }, scroll: 20, shown })], { firstName: "Jo" });
    expect(i.signals.map((s) => s.text)).toContain("Jo never scrolled as far as the price.");
  });
});

describe("platformInsights", () => {
  it("adds every business's visits up with no words from the page", () => {
    const rows = Array.from({ length: 12 }, (_, n) => ({
      ...visit({
        active: 60,
        blocks: { cover: 30, ...(n < 4 ? { price: 30 } : {}) },
        scroll: n < 4 ? 100 : 30,
        taps: [{ block: "roof", what: "Secret Street", kind: "text" }],
      }),
      proposal: `p${n % 6}`,
    }));
    const p = platformInsights(rows);
    expect(p.visits).toBe(12);
    expect(p.proposals).toBe(6);
    expect(p.parts.find((x) => x.id === "price")?.reach).toBeCloseTo(4 / 12);
    expect(p.watch.join(" ")).toContain("reach the price");
    expect(JSON.stringify(p)).not.toContain("Secret Street");
  });
});

describe("visitLine", () => {
  const options = [
    { key: "payback", name: "Fastest payback" },
    { key: "return", name: "Best return" },
  ];
  it("says nothing for a glance", () => expect(visitLine(visit({ active: 10 }))).toBeNull());
  it("says where the time went, what was pressed and what was tapped", () => {
    const line = visitLine(
      visit({
        device: "phone",
        active: 240,
        blocks: { cover: 20, price: 120 },
        returns: { price: 3 },
        scroll: 80,
        options: { payback: 30, return: 90 },
        picks: { "pick:return": 1, "like:payback": 1 },
        taps: [{ block: "roof", what: "6.6 kW", kind: "figure", rage: true }],
      }),
      { options, headings: { price: "What it costs" } },
    );
    expect(line).toBe(
      'The customer viewed their proposal on a phone for 4m · most time on What it costs (2m, back 3×) · read 80% of the way down · looked at Best return most · picked Best return · liked Fastest payback · tapped "6.6 kW" again and again (nothing happens there).',
    );
  });
  it("names the configurator's steps pressed", () => {
    const line = visitLine(
      visit({ page: "configure", active: 90, blocks: { "cfg-battery": 60 }, picks: { "cfg-battery": 4, "cfg-size": 2 } }),
    );
    expect(line).toBe("The customer tried the configurator on a computer for 2m · pressed Battery 4×, Size 2×.");
  });
});
