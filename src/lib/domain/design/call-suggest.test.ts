import { describe, expect, it } from "vitest";
import { cleanSuggestion, contactWords, lastContact, ruleSuggestion, suggestPrompt } from "./call-suggest";
import type { CallContextInput } from "./call-context";

const base: CallContextInput = {
  stage: "proposal",
  title: "Solar and battery",
  kw: 6.6,
  installDate: null,
  details: {},
  labels: {},
  activity: [],
  chat: [],
  files: [],
  proposalOut: true,
  today: "2026-12-05",
};

describe("lastContact and contactWords", () => {
  it("says nobody has been in touch", () => {
    expect(contactWords(lastContact(base), base.today)).toBe("Nobody has been in touch with them yet.");
  });
  it("reads our last email and the silence since", () => {
    const i = {
      ...base,
      activity: [{ kind: "email", text: "Email to jo@example.com: Your proposal", at: "2026-11-29T01:00:00Z", by: "sam" }],
    };
    expect(contactWords(lastContact(i), i.today)).toBe("Our last email was 6 days ago; no reply since.");
  });
  it("puts their unanswered message first", () => {
    const i = {
      ...base,
      activity: [{ kind: "email", text: "Email to jo@example.com: Your proposal", at: "2026-11-29T01:00:00Z", by: "sam" }],
      chat: [{ from: "customer" as const, text: "Can we add an EV charger?", at: "2026-12-04T01:00:00Z" }],
    };
    expect(contactWords(lastContact(i), i.today)).toBe("Their last message was yesterday and hasn't had an answer.");
  });
});

describe("ruleSuggestion", () => {
  it("follows up an opened proposal and says we haven't heard back", () => {
    const i = {
      ...base,
      activity: [
        { kind: "proposal", text: "Opened by the customer", at: "2026-11-30T01:00:00Z", by: "customer" },
        { kind: "email", text: "Email to jo@example.com: Your proposal", at: "2026-11-29T01:00:00Z", by: "sam" },
        { kind: "proposal", text: "Proposal sent", at: "2026-11-29T00:00:00Z", by: "sam" },
      ],
    };
    const s = ruleSuggestion(i, "Jo");
    expect(s.about).toMatch(/^Follow up Jo on their proposal/);
    expect(s.about).toMatch(/We last emailed them 6 days ago and haven't heard back\.$/);
    expect(s.why).toBe("Proposal sent. Our last email was 6 days ago; no reply since.");
    expect(s.by).toBe("rule");
  });
  it("answers their waiting message first", () => {
    const i = { ...base, chat: [{ from: "customer" as const, text: "Is the battery worth it?", at: "2026-12-04T01:00:00Z" }] };
    expect(ruleSuggestion(i, "Jo").about).toBe("Get back to Jo on their last message, then check where they're at.");
  });
});

describe("Sol's suggestion", () => {
  it("fences the deal as data and cleans the answer", () => {
    const p = suggestPrompt({ agent: "Michael", firstName: "Jo", file: "Stage: Proposal sent", contact: "x", today: "2026-12-05" });
    expect(p).toContain("<deal_file>\nStage: Proposal sent\n</deal_file>");
    expect(cleanSuggestion({ about: "Follow up <b>Jo</b>\n on the proposal.", why: "Proposal sent" })).toEqual({
      about: "Follow up b Jo /b on the proposal.",
      why: "Proposal sent",
    });
    expect(cleanSuggestion({ about: "hi", why: "" })).toBeNull();
  });
});
