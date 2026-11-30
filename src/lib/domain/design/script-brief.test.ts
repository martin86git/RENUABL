import { describe, expect, it } from "vitest";
import { briefBlock, briefLines, cleanCallSetup, cleanBrief, openingPreview, sameCallSetup } from "./call-setup";
import { chooseScript, startScript } from "./call-scripts";
import { openingBlock, voiceSystemPrompt, type CallBrief } from "../voice-agent";

const brief = {
  goal: "Book a demo of voice agents",
  intro: "Hi, it's Gary, Renewable's automated voice assistant.",
  dos: "1. Explain this call is the demo\n- Keep it short\nKeep it short",
  donts: "Quote prices",
  close: "Read back the time and say goodbye.",
};

describe("script fields", () => {
  it("cleans lines, numbering and repeats", () => {
    expect(briefLines(brief.dos)).toEqual(["Explain this call is the demo", "Keep it short"]);
    expect(cleanBrief(brief).donts).toEqual(["Quote prices"]);
  });

  it("is kept on a setup only when filled in, and compared", () => {
    expect(cleanCallSetup({}).brief).toBeUndefined();
    const s = cleanCallSetup({ brief });
    expect(s.brief?.goal).toBe("Book a demo of voice agents");
    expect(sameCallSetup(s, cleanCallSetup({}))).toBe(false);
  });

  it("goes with a script when another is chosen", () => {
    const live = { name: "Web test", notes: [], setup: cleanCallSetup({ brief }) };
    const started = startScript(live, [], { name: "Other", copy: false, fileId: "sc_aaaaaaaa", at: "x" });
    if (!started.ok) throw new Error();
    expect(started.live.setup.brief).toBeUndefined();
    const back = chooseScript(started.live, started.saved, "sc_aaaaaaaa", { fileId: "sc_bbbbbbbb", at: "y" });
    if (!back.ok) throw new Error();
    expect(back.live.setup.brief?.intro).toContain("Gary");
  });

  it("is in the call's instructions and its opening", () => {
    const b: CallBrief = {
      mode: "lead",
      assistant: "Gary",
      business: "Renuabl",
      firstName: "Sam",
      about: [],
      proposal: null,
      asked: false,
      canBook: false,
      canSendLink: false,
      hasEmail: false,
      brief: cleanBrief(brief),
    };
    expect(briefBlock(b.brief, "Renuabl")).toContain('Don\'t:\n- "Quote prices"');
    const prompt = voiceSystemPrompt(b, [], { canTransfer: false });
    expect(prompt).toContain("Close with:");
    expect(openingBlock(b)).toContain("script's own intro");
    expect(
      openingPreview({ name: "Gary", saidAs: "", business: "Renuabl", audience: "enquired", reason: "", intro: brief.intro }),
    ).toContain("Gary, Renewable");
  });
});

describe("demo bookings", () => {
  it("tells the agent to book a demo, and says so to the person", async () => {
    const { objectiveLine } = await import("./call-setup");
    const { demoBookedEmail } = await import("./business-leads");
    expect(objectiveLine("demo", { canBook: true, business: "Renuabl" })).toContain("book_call");
    expect(objectiveLine("demo", { canBook: false, business: "Renuabl" })).toContain("request_callback");
    const mail = demoBookedEmail({ firstName: "Sam", when: "Tuesday 2 December at 10:00am", assistant: "Gary" });
    expect(mail.subject).toContain("demo");
    expect(mail.text).toContain("automated");
  });
});
