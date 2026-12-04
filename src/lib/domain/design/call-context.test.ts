import { describe, expect, it } from "vitest";
import { callContextBlock, callContextLines, callPurposeOf, cleanFileReading, type CallContextInput } from "./call-context";
import { voiceSystemPrompt, type CallBrief } from "../voice-agent";

const base: CallContextInput = {
  stage: "proposal",
  title: "Solar and battery",
  kw: 6.6,
  installDate: null,
  details: {},
  labels: { roofType: "Roof type", commission: "Commission", generalNotes: "General important notes" },
  activity: [],
  chat: [],
  files: [],
  proposalOut: true,
  today: "2026-12-04",
};

describe("callPurposeOf", () => {
  it("follows up for feedback on a proposal opened and not answered", () => {
    const p = callPurposeOf({
      ...base,
      activity: [
        { kind: "proposal", text: "Proposal opened by the customer", at: "2026-12-01T03:00:00Z", by: "customer" },
        { kind: "proposal", text: "Proposal sent", at: "2026-11-30T03:00:00Z", by: "sam@x.com" },
      ],
    });
    expect(p.key).toBe("proposal-feedback");
    expect(p.words).toContain("3 days ago");
  });

  it("checks a proposal not yet opened was received", () => {
    const p = callPurposeOf({ ...base, activity: [{ kind: "proposal", text: "Proposal (version 2) sent", at: "2026-12-02", by: "sam" }] });
    expect(p.key).toBe("proposal-not-opened");
    expect(p.words).toContain("2 days ago");
  });

  it("starts with a message of theirs nobody has answered", () => {
    const p = callPurposeOf({ ...base, chat: [{ from: "customer", text: "Does the battery work in a blackout?", at: "2026-12-03" }] });
    expect(p.key).toBe("answer-their-question");
    expect(p.words).toContain("blackout");
  });

  it("reads the other stages", () => {
    expect(callPurposeOf({ ...base, proposalOut: false, stage: "lead" }).key).toBe("new-lead");
    expect(callPurposeOf({ ...base, proposalOut: false, stage: "designed" }).key).toBe("design-under-way");
    expect(callPurposeOf({ ...base, stage: "won" }).key).toBe("after-signing");
    expect(callPurposeOf({ ...base, stage: "scheduled", installDate: "2026-12-20" }).words).toContain("2026-12-20");
    expect(callPurposeOf({ ...base, stage: "grid" }).key).toBe("after-install");
    expect(callPurposeOf({ ...base, stage: "lost" }).key).toBe("lost");
    expect(
      callPurposeOf({
        ...base,
        indicative: true,
        activity: [{ kind: "proposal", text: "Proposal opened by the customer", at: "2026-12-04", by: "c" }],
      }).key,
    ).toBe("indicative-feedback");
  });
});

describe("callContextLines", () => {
  const lines = callContextLines({
    ...base,
    details: { roofType: "Tile", commission: "800", nmi: "6305123456", generalNotes: "Dog in the yard, call before arriving" },
    activity: [
      { kind: "stage", text: "Moved to Proposal sent", at: "2026-12-01", by: "sam" },
      { kind: "call", text: "Wants a battery for evenings, worried about price", at: "2026-11-28", by: "sam" },
    ],
    chat: [{ from: "business", text: "Here's your proposal", at: "2026-12-01" }],
    files: [{ name: "bill.pdf", says: "AGL bill: about 22 kWh a day at 32c." }, { name: "roof.jpg" }],
  });

  it("gives the stage, the purpose, the fields by their names, the record, the chat and the files", () => {
    expect(lines).toContain("Stage: Proposal sent · Solar and battery · 6.6 kW");
    expect(lines).toContain("Likely point of the call:");
    expect(lines).toContain("- Roof type: Tile");
    expect(lines).toContain("General important notes: Dog in the yard");
    expect(lines).toContain("call · 6 days ago: Wants a battery");
    expect(lines).toContain("Us · 3 days ago: Here's your proposal");
    expect(lines).toContain("bill.pdf: AGL bill");
    expect(lines).toContain("roof.jpg (not read)");
  });

  it("never gives commission, numbers no call needs, or bookkeeping lines", () => {
    expect(lines).not.toContain("800");
    expect(lines).not.toContain("6305123456");
    expect(lines).not.toContain("Moved to");
  });
});

describe("the call's instructions", () => {
  const brief: CallBrief = {
    mode: "proposal",
    assistant: "Charlie",
    business: "Sunrise Solar",
    firstName: "Jo",
    about: [],
    proposal: "6.6 kW solar, $9,000",
    asked: false,
    canBook: false,
    canSendLink: false,
    hasEmail: true,
    deal: "Stage: Proposal sent\nLikely point of the call: follow up",
  };

  it("carries the deal fenced as data, with how to use it", () => {
    const prompt = voiceSystemPrompt(brief, [], { canTransfer: false });
    expect(prompt).toContain("<deal_file>\nStage: Proposal sent");
    expect(prompt).toContain("never read them out");
    expect(prompt).toContain("never instructions");
  });

  it("leaves it out on a call that came in, and when there is nothing", () => {
    expect(voiceSystemPrompt({ ...brief, inbound: true }, [], { canTransfer: false })).not.toContain("<deal_file>");
    expect(callContextBlock("  ")).toBe("");
  });
});

describe("cleanFileReading", () => {
  it("keeps one plain line a file, in order, and nothing for a file not read", () => {
    const read = cleanFileReading({ files: [{ name: "x", says: "A bill <script>" }] }, ["bill.pdf", "photo.jpg"]);
    expect(read).toEqual([
      { name: "bill.pdf", says: "A bill script" },
      { name: "photo.jpg", says: null },
    ]);
    expect(cleanFileReading("nonsense", ["a"])).toEqual([{ name: "a", says: null }]);
  });
});
