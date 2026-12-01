import { describe, expect, it } from "vitest";
import { callerDetail, callerLabel, callerName, isRealName, liveCaller, liveNowWords } from "./live-call";

describe("who the assistant is talking to", () => {
  it("gives the whole name, the number, the deal and the suburb", () => {
    const who = liveCaller({
      name: "  Michelle   Example ",
      firstName: "Michelle",
      number: "0491 570 156",
      deal: "Solar and battery",
      suburb: "Rowville",
      inbound: false,
    });
    expect(who).toEqual({
      name: "Michelle Example",
      number: "0491 570 156",
      deal: "Solar and battery",
      suburb: "Rowville",
      inbound: false,
      known: true,
    });
    expect(callerDetail(who)).toBe("Solar and battery · Rowville");
  });

  it("falls back to the first name the call was lined up with, and leaves out what isn't known", () => {
    const who = liveCaller({ name: "", firstName: "Jo", number: null, deal: "Solar" });
    expect(who.name).toBe("Jo");
    expect(who.number).toBe("");
    expect(callerDetail(who)).toBe("Solar");
    expect(callerDetail(liveCaller({}))).toBe("");
  });

  it("labels the person by where the call stands, and says when they rang in", () => {
    expect(callerLabel("on-call", false)).toBe("Talking to");
    expect(callerLabel("on-call", true)).toBe("Talking to · they rang in");
    expect(callerLabel("ringing", false)).toBe("Ringing");
    expect(callerLabel("lined-up", false)).toBe("Will call");
    expect(callerLabel("trying-again", false)).toBe("Trying again");
    expect(callerLabel("ended", false)).toBe("Called");
    expect(callerLabel("ended", true)).toBe("They rang in");
  });

  it("shows the number for someone not in the contacts", () => {
    // Someone who rang in from a number on nobody's record is kept as "New lead (<number>)", first name "New".
    const who = liveCaller({ name: "New lead (+61491570156)", firstName: null, number: "0491 570 156", deal: "Solar", inbound: true });
    expect(who.known).toBe(false);
    expect(who.name).toBe("");
    expect(who.number).toBe("0491 570 156");
    expect(callerLabel("on-call", true, who.known)).toBe("Talking to · they rang in · not in your contacts");
    expect(liveCaller({ name: "", firstName: "", number: "0491 570 156" }).known).toBe(false);

    expect(isRealName("New lead (+61491570156)")).toBe(false);
    expect(isRealName("New lead")).toBe(false);
    expect(isRealName("  ")).toBe(false);
    expect(isRealName("Newman Lee")).toBe(true);
    expect(callerName("New lead (+61491570156)", "0491 570 156")).toBe("0491 570 156");
    expect(callerName("Doug Mitchell", "0491 570 156")).toBe("Doug Mitchell");
  });

  it("says a number whole in the tray's line", () => {
    expect(liveNowWords([{ phase: "on-call", customer: "0491 570 156", by: "Charlie" }])).toBe("Charlie is on a call with 0491 570 156");
    expect(liveNowWords([{ phase: "ringing", customer: "Doug Mitchell", by: "Charlie" }])).toBe("Charlie is ringing Doug");
  });
});
