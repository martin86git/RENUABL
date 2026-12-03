import { describe, expect, it } from "vitest";
import { CALL_BOX, callBoxSize, cleanSiteLines, teamLineWords } from "./hq";
import { HQ_TABS, callLengthWords, callNumberWords, callsToday, cleanHqTab, endedWords, siteCallState } from "./hq";

const now = new Date("2026-12-03T03:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

describe("the homepage's test calls in RENUABL admin", () => {
  it("has its own tab", () => {
    expect(HQ_TABS.some((t) => t.id === "calls")).toBe(true);
    expect(cleanHqTab("calls")).toBe("calls");
  });

  it("reads a call as on until its report comes, for a few minutes at most", () => {
    expect(siteCallState({ at: ago(1), endedAt: null, booked: false }, now)).toBe("calling");
    expect(siteCallState({ at: ago(30), endedAt: null, booked: false }, now)).toBe("unknown");
    expect(siteCallState({ at: ago(3), endedAt: ago(1), booked: false }, now)).toBe("ended");
    expect(siteCallState({ at: ago(3), endedAt: ago(1), booked: true }, now)).toBe("booked");
    expect(siteCallState({ at: ago(1), endedAt: null, booked: false, liveStatus: "ringing" }, now)).toBe("ringing");
    expect(siteCallState({ at: ago(1), endedAt: null, booked: false, liveStatus: "in-progress" }, now)).toBe("calling");
    expect(siteCallState({ at: ago(1), endedAt: null, booked: true, liveStatus: "in-progress" }, now)).toBe("calling");
    expect(siteCallState({ at: ago(1), endedAt: null, booked: false, liveStatus: "ended" }, now)).toBe("ended");
  });

  it("shows the whole number only while it is kept, else its last three digits", () => {
    expect(callNumberWords({ mobile: "+61412345678", tail: "678" })).toBe("0412 345 678");
    expect(callNumberWords({ mobile: null, tail: "678" })).toBe("•••• ••• 678");
    expect(callNumberWords({ mobile: null, tail: null })).toBe("Number not kept");
  });

  it("says how a call ended and how long it ran", () => {
    expect(endedWords("customer-ended-call")).toBe("They hung up");
    expect(endedWords("pipeline-error-something")).toBe("Pipeline error something");
    expect(endedWords(null)).toBe("");
    expect(callLengthWords(80)).toBe("1 min 20 s");
    expect(callLengthWords(45)).toBe("45 s");
    expect(callLengthWords(120)).toBe("2 min");
    expect(callLengthWords(null)).toBe("");
  });

  it("counts the last day's calls for the tab", () => {
    expect(callsToday([{ at: ago(10) }, { at: ago(60 * 23) }, { at: ago(60 * 25) }], now)).toBe(2);
  });

  it("keeps the two speakers' words and what staff told the agent", () => {
    expect(
      cleanSiteLines([
        { role: "assistant", text: " Hi " },
        { role: "team", text: "x" },
        { role: "customer", text: "" },
        { role: "nope", text: "y" },
        "junk",
      ]),
    ).toEqual([
      { role: "assistant", text: "Hi" },
      { role: "team", text: "x" },
    ]);
    expect(cleanSiteLines(null)).toEqual([]);
  });
});

describe("the live call box's size (3 Dec 2026)", () => {
  const big = { width: 1600, height: 1000 };
  it("starts larger, and keeps a dragged size inside the window", () => {
    expect(callBoxSize(null, big)).toEqual({ width: CALL_BOX.width, height: CALL_BOX.height });
    expect(callBoxSize({ width: 900, height: 500 }, big)).toEqual({ width: 900, height: 500 });
    expect(callBoxSize({ width: 100, height: 50 }, big)).toEqual({ width: CALL_BOX.minWidth, height: CALL_BOX.minHeight });
    expect(callBoxSize({ width: 5000, height: 5000 }, big)).toEqual({
      width: 1600 - CALL_BOX.margin,
      height: 1000 - 120 - CALL_BOX.margin,
    });
    expect(callBoxSize({ width: "x" }, big).width).toBe(CALL_BOX.width);
  });
  it("words what staff told the agent", () => {
    expect(teamLineWords({ role: "team", text: "mention the free month" }, "Gary")).toBe("You told Gary: mention the free month");
    expect(teamLineWords({ role: "team-say", text: "Hi" }, null)).toBe("You had it say: Hi");
  });
});
