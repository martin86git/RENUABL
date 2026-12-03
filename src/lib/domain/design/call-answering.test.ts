import { describe, expect, it } from "vitest";
import { firstMessage, voiceSystemPrompt, type CallBrief } from "../voice-agent";
import { answerPreview, cleanAnswerAsk, cleanCallSetup, sameCallSetup, DEFAULT_CALL_SETUP } from "./call-setup";

const brief = (over: Partial<CallBrief> = {}): CallBrief => ({
  mode: "lead",
  assistant: "Charlie",
  business: "Star Solar",
  firstName: "Sam",
  about: [],
  asked: false,
  canBook: false,
  canSendLink: false,
  hasEmail: false,
  inbound: true,
  ...over,
});

describe("answering a call coming in (3 Dec 2026)", () => {
  it("keeps a question as one plain line ending as a question", () => {
    expect(cleanAnswerAsk("  are you calling about solar or a battery ")).toBe("Are you calling about solar or a battery?");
    expect(cleanAnswerAsk("Hi")).toBe("");
    expect(cleanAnswerAsk(42)).toBe("");
  });

  it("is kept on a setup only when something is set, and counts as a change", () => {
    expect(cleanCallSetup({}).answering).toBeUndefined();
    expect(cleanCallSetup({ answering: { ask: "", objective: "none" } }).answering).toBeUndefined();
    const set = cleanCallSetup({ answering: { ask: "what can we help with", objective: "visit" } });
    expect(set.answering).toEqual({ ask: "What can we help with?", objective: "visit" });
    expect(sameCallSetup(set, DEFAULT_CALL_SETUP)).toBe(false);
  });

  it("always thanks them and says who it is and that it's automated before the business's question", () => {
    expect(firstMessage(brief({ answerAsk: "Are you calling about a quote?" }))).toBe(
      "Hi Sam, thanks for calling Star Solar. It's Charlie, the automated assistant. Are you calling about a quote?",
    );
    expect(firstMessage(brief())).toBe("Hi Sam, thanks for calling Star Solar. It's Charlie, the automated assistant. How can I help?");
    expect(answerPreview({ name: "Charlie", saidAs: "", business: "Star Solar", ask: "" })).toBe(
      "Hi, thanks for calling Star Solar. It's Charlie, the automated assistant. How can I help?",
    );
  });

  it("works towards its own objective on a call coming in, not the calling one", () => {
    const prompt = (over: Partial<CallBrief>) => voiceSystemPrompt(brief(over), [], { canTransfer: false });
    expect(prompt({ answerObjective: "visit" })).toMatch(/Your objective on this call: arrange a home visit/);
    expect(prompt({ objective: "visit" })).not.toMatch(/Your objective on this call/);
    expect(prompt({ inbound: false, answerObjective: "visit" })).not.toMatch(/arrange a home visit/);
  });

  it("asks an unknown caller who they are first, then its own question", () => {
    const p = voiceSystemPrompt(brief({ firstName: null, answerAsk: "Is it about a battery?" }), [], { canTransfer: false });
    expect(p).toContain(`Once you know who you're speaking with, ask: "Is it about a battery?"`);
  });
});
