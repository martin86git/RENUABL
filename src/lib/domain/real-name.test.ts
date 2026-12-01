import { describe, expect, it } from "vitest";
import {
  ASK_WHO,
  askNameRule,
  cleanGivenName,
  firstNameToSay,
  isPlaceholderName,
  isRealName,
  NAME_TOOL,
  openingThatAsksWho,
  withoutLabels,
} from "./real-name";
import {
  assistantConfig,
  type CallBrief,
  customerName,
  firstMessage,
  openingBlock,
  openingParts,
  screeningAnswer,
  voiceSystemPrompt,
  voicemailMessage,
} from "./voice-agent";
import { helloEmail, HELLO_WORDS } from "./design/first-contact";
import { helloText } from "./design/lead-opening";
import { firstNameOf } from "./design/prepared";
import { fillTemplate } from "./design/send-message";

describe("a real name to say", () => {
  it("is false for the labels a record carries in place of a name", () => {
    const labels = [
      "New lead",
      "New lead (+61432300000)",
      "new lead (mobile 0432 300 000)",
      "NEW LEAD",
      "Pylon customer",
      "Pylon customer 4471",
      "",
      "  ",
      "Customer",
      "there",
      "Unknown",
      "N/A",
    ];
    for (const label of labels) expect(isRealName(label), label).toBe(false);
    expect(isPlaceholderName("New lead (sam@example.com)")).toBe(true);
  });

  it("is false for a phone number, an email or a single letter as a name", () => {
    for (const not of ["+61432300000", "0432 300 000", "sam@example.com", "J", "(+61432300000)"]) expect(isRealName(not), not).toBe(false);
  });

  it("is true for names people have", () => {
    for (const name of ["Sam", "Mary Anne", "O'Brien", "Jean-Luc", "Li", "Zoë", "Newton", "Leadbeater"])
      expect(isRealName(name), name).toBe(true);
  });

  it("gives the first name to greet by, or nothing", () => {
    expect(firstNameToSay({ firstName: "Sam", name: "Sam Lee" })).toBe("Sam");
    expect(firstNameToSay({ firstName: "Mary Anne", name: "Mary Anne Lee" })).toBe("Mary Anne");
    expect(firstNameToSay("Sam Lee")).toBe("Sam");
    expect(firstNameToSay({ firstName: "New lead", name: "New lead (+61432300000)" })).toBe("");
    // However the record was split, a label is no name.
    expect(firstNameToSay({ firstName: "New", name: "New lead (+61432300000)" })).toBe("");
    expect(firstNameToSay("New lead (+61432300000)")).toBe("");
    expect(firstNameToSay({ firstName: "Pylon customer", name: "Pylon customer P-1023" })).toBe("");
    expect(firstNameToSay({ firstName: "0432 300 000" })).toBe("");
    expect(firstNameToSay(null)).toBe("");
    expect(firstNameOf("New lead (+61432300000)")).toBe("");
  });

  it("takes a name given on a call only when it is plainly a name", () => {
    expect(cleanGivenName({ first_name: "Jo", last_name: "Smith" })).toEqual({ firstName: "Jo", lastName: "Smith" });
    expect(cleanGivenName({ first_name: "  jo   smith " })).toEqual({ firstName: "jo", lastName: "smith" });
    expect(cleanGivenName({ first_name: "Jo" })).toEqual({ firstName: "Jo", lastName: "" });
    const bad = [
      { first_name: "New lead" },
      { first_name: "0432300000" },
      { first_name: "<b>Jo</b>" },
      { first_name: "jo@example.com" },
      { first_name: "" },
      { first_name: "customer" },
      {},
      null,
      "Jo",
    ];
    for (const b of bad) expect(cleanGivenName(b), JSON.stringify(b)).toBeNull();
  });
});

const base: CallBrief = {
  mode: "lead",
  assistant: "Gary",
  business: "Sunrise Solar",
  firstName: "New lead",
  about: [],
  asked: false,
  canBook: false,
  canSendLink: false,
  hasEmail: false,
};
const config = (brief: CallBrief) =>
  assistantConfig({ brief, slots: [], serverUrl: "https://example.com/api/voice/vapi?ref=vc_1", secret: "s".repeat(24), model: "m" });
const toolNames = (brief: CallBrief) =>
  (config(brief).model.tools as { function?: { name: string } }[]).map((t) => t.function?.name).filter(Boolean);

const kinds: Record<string, CallBrief> = {
  inbound: { ...base, asked: true, inbound: true },
  "outbound lead": base,
  cold: { ...base, audience: "cold" },
  asked: { ...base, asked: true },
  "call back to ask": { ...base, teamAsk: "Which roof is the shed on?" },
  "handed over": { ...base, teamAbout: "their call back about the battery" },
  proposal: { ...base, mode: "proposal", proposal: "System: 6.6 kW" },
  "proposal they asked for": { ...base, mode: "proposal", asked: true, proposal: "System: 6.6 kW" },
  booking: { ...base, mode: "install", installDays: [] },
  "a phone number as the name": { ...base, firstName: "+61432300000" },
  "the label with its number": { ...base, firstName: "New lead (+61432300000)" },
};

describe("a call to someone whose record has no real name", () => {
  it("never says the label, anywhere the call is given words", () => {
    for (const [kind, b] of Object.entries(kinds)) {
      const all = [firstMessage(b), screeningAnswer(b), voicemailMessage(b), openingBlock(b), JSON.stringify(config(b))].join("\n");
      // The one place the words appear is the rule that forbids them.
      const said = all.replaceAll(askNameRule(), "").replaceAll(JSON.stringify(askNameRule()).slice(1, -1), "");
      expect(said, kind).not.toMatch(/new lead/i);
      expect(said, kind).not.toMatch(/Hi, is that/i);
      expect(said, kind).not.toContain("432300000");
      expect(customerName(b.firstName), kind).toBe("");
    }
  });

  it("opens a call that came in with thanks, who it is and that it's automated, and no name", () => {
    expect(firstMessage(kinds.inbound)).toBe(
      "Hi, thanks for calling Sunrise Solar. It's Gary, the automated assistant. Can I ask who I'm speaking with?",
    );
    // This is the line Vapi itself plays on a call that comes in: no script rule or note can change it.
    expect((config(kinds.inbound) as { firstMessage?: string }).firstMessage).toBe(firstMessage(kinds.inbound));
  });

  it("asks who it's speaking with in the opening itself, on every call but a cold one", () => {
    for (const [kind, b] of Object.entries(kinds)) {
      if (kind === "cold") continue;
      expect(firstMessage(b), kind).toMatch(/automated assistant.* Can I ask who I'm speaking with\?$/);
      // On a call we place the model says the opening: it is given the same words, and told to ask if it hasn't.
      if (!b.inbound) expect(voiceSystemPrompt(b, [], { canTransfer: false }), kind).toContain(firstMessage(b));
    }
    // A cold call asks nobody anything by name up front; it must ask once they've said they have a minute.
    expect(firstMessage(kinds.cold)).toMatch(/Have you got a minute\?$/);
    expect(askNameRule()).toContain("You must ask who you're speaking with");
    expect(askNameRule()).toContain("they've just said they have a minute");
    expect(openingBlock({ ...base, brief: { intro: "G'day, quick one about solar." } as never })).toContain(ASK_WHO);
    expect(openingThatAsksWho("Hi, it's Gary. Have you got a minute?")).toBe(`Hi, it's Gary. ${ASK_WHO}`);
    expect(openingThatAsksWho("Hi, it's Gary.")).toBe(`Hi, it's Gary. ${ASK_WHO}`);
  });

  it("is never handed the label in a deal's facts, the team's note or a proposal", () => {
    expect(withoutLabels("Call New lead (+61432300000) back about the battery")).toBe("Call the caller back about the battery");
    expect(withoutLabels("Pylon customer P-102 wants a day")).toBe("the caller P-102 wants a day");
    const handed: CallBrief[] = [
      { ...base, about: ["Customer: New lead (+61432300000)"] },
      { ...base, teamAsk: "Ask New lead which roof the shed is on" },
      { ...base, teamAbout: "New lead (+61432300000) wanted a call back about the battery" },
      { ...base, mode: "proposal", proposal: "Customer: New lead (+61432300000), at 1 Sample Street." },
      { ...base, mode: "install", installDays: [], about: ["Their job: New lead (+61432300000)"] },
    ];
    for (const b of handed) {
      const prompt = voiceSystemPrompt(b, [], { canTransfer: false }).replaceAll(askNameRule(), "");
      expect(prompt).not.toMatch(/new lead/i);
    }
  });

  it('opens a call we place with a plain "Hi," then who it is', () => {
    expect(firstMessage(base)).toMatch(/^Hi, it's Gary, Sunrise Solar's automated assistant, calling /);
    expect(firstMessage(kinds.asked)).toMatch(/^Hi, it's Gary, Sunrise Solar's automated assistant\. You said yes/);
    expect(firstMessage(kinds["call back to ask"])).toMatch(/^Hi, it's Gary, Sunrise Solar's automated assistant, calling back/);
    expect(firstMessage(kinds.proposal)).toMatch(/^Hi, it's Gary, Sunrise Solar's automated assistant, calling about the solar proposal/);
    expect(firstMessage(kinds.booking)).toMatch(/^Hi, it's Gary, Sunrise Solar's automated assistant, /);
    expect(firstMessage(kinds.cold)).toMatch(/^Hi, it's Gary, Sunrise Solar's automated assistant, calling /);
    // With nobody to ask for, the opening is one turn.
    expect(openingParts(base).ask).toBeNull();
    for (const b of Object.values(kinds)) expect(firstMessage(b)).toMatch(/automated assistant/);
  });

  it("is told to ask who it's speaking with, and given the tool that keeps the name", () => {
    for (const [kind, b] of Object.entries(kinds)) {
      const prompt = voiceSystemPrompt(b, [], { canTransfer: false });
      expect(prompt, kind).toContain(askNameRule());
      expect(prompt, kind).toContain(`- ${NAME_TOOL}:`);
      expect(toolNames(b), kind).toContain(NAME_TOOL);
    }
  });

  it("puts the rule with the rules every call keeps, ahead of the script's notes", () => {
    const prompt = voiceSystemPrompt({ ...kinds.inbound, coaching: ["Open warmly."], locked: ["Always thank them."] }, [], {
      canTransfer: false,
    });
    expect(prompt.indexOf(askNameRule())).toBeGreaterThan(prompt.indexOf("Rules you always keep"));
    expect(prompt.indexOf(askNameRule())).toBeLessThan(prompt.indexOf("Open warmly."));
  });
});

describe("a call to someone with a real name", () => {
  const named = { ...base, firstName: "Sam" };
  it("is as it was: asked for by name, no name rule, no name tool", () => {
    expect(firstMessage(named)).toMatch(/^Hi, is that Sam\? It's Gary, Sunrise Solar's automated assistant, calling /);
    expect(openingParts(named).ask).toBe("Hi, is that Sam?");
    expect(firstMessage({ ...named, asked: true, inbound: true })).toBe(
      "Hi Sam, thanks for calling Sunrise Solar. It's Gary, the automated assistant. How can I help?",
    );
    expect(firstMessage({ ...named, mode: "install", installDays: [] })).toMatch(/^Hi, is that Sam\? It's Gary/);
    expect(voiceSystemPrompt(named, [], { canTransfer: false })).not.toContain(NAME_TOOL);
    expect(toolNames(named)).not.toContain(NAME_TOOL);
  });
});

describe("written greetings to someone whose record has no real name", () => {
  it('are a plain "Hi,"', () => {
    const o = { business: "Sunrise Solar", url: "https://example.com/hello/abc" };
    expect(helloEmail({ firstName: "New lead", ...o }).body).toMatch(/^Hi,\n/);
    expect(helloEmail({ firstName: "Sam", ...o }).body).toMatch(/^Hi Sam,\n/);
    expect(helloText({ firstName: "New lead (+61432300000)", ...o })).toMatch(/^Hi, thanks/);
    expect(HELLO_WORDS.title("")).toBe("Hi, here's your home from above.");
    expect(HELLO_WORDS.title("Sam")).toBe("Hi Sam, here's your home from above.");
    const sent = fillTemplate("hello", { first: "New lead", business: "Sunrise Solar", until: "1 January" } as never);
    expect(sent).not.toMatch(/new lead/i);
  });
});
