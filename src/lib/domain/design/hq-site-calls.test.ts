import { describe, expect, it } from "vitest";
import { cleanSiteLines } from "./hq";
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

  it("keeps only the two speakers' words", () => {
    expect(
      cleanSiteLines([{ role: "assistant", text: " Hi " }, { role: "team", text: "x" }, { role: "customer", text: "" }, "junk"]),
    ).toEqual([{ role: "assistant", text: "Hi" }]);
    expect(cleanSiteLines(null)).toEqual([]);
  });
});
