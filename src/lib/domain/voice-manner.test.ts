import { describe, expect, it } from "vitest";
import { SILENT_TOOL_START, VOICE_MANNER } from "./voice-manner";

describe("how every voice agent carries itself", () => {
  it("keeps its thinking unspoken, says who it is once, takes a call time and ends well", () => {
    expect(VOICE_MANNER).toMatch(/spoken out loud/);
    expect(VOICE_MANNER).toMatch(/Never say your reasoning/);
    expect(VOICE_MANNER).toMatch(/once on the call/);
    expect(VOICE_MANNER).toMatch(/request_callback \(its "when"\)/);
    expect(VOICE_MANNER).toMatch(/never refuse to take it down/);
    expect(VOICE_MANNER).toMatch(/Say sorry plainly/);
    expect(VOICE_MANNER).toMatch(/never "This will just take a sec"/);
  });
  it("turns off Vapi's stock filler as a tool starts", () => {
    expect(SILENT_TOOL_START).toEqual([{ type: "request-start", content: "" }]);
  });
});
