import { describe, expect, it } from "vitest";
import { INDUCTION_QUESTIONS } from "./sol-induction";
import { ACTION_EXAMPLES, GUIDE_ANSWERS, SOL_GUIDE, answersOffered, guideSteps } from "./sol-setup-guide";

describe("Sol's setup guide", () => {
  it("walks through every question Sol asks, in his order", () => {
    expect(guideSteps().map((s) => s.question.key)).toEqual(INDUCTION_QUESTIONS.map((q) => q.key));
  });

  it("uses only answers Sol offers", () => {
    expect(answersOffered()).toBe(true);
  });

  it("shows the preference Sol keeps", () => {
    const sign = guideSteps().find((s) => s.question.key === "signoff");
    expect(sign?.kept).toMatch(/Cheers/);
    const never = guideSteps().find((s) => s.question.key === "never");
    expect(never?.kept).toMatch(/^Never:/);
  });

  it("names only made-up customers and addresses", () => {
    const words = JSON.stringify(ACTION_EXAMPLES);
    for (const a of ACTION_EXAMPLES) if ("address" in a) expect(a.address).toMatch(/Sample Street/);
    expect(words).not.toMatch(/@(?!example\.com)/);
  });

  it("makes no claim we can't back up", () => {
    const words = JSON.stringify([SOL_GUIDE, GUIDE_ANSWERS, ACTION_EXAMPLES]).toLowerCase();
    for (const w of [/guarantee/, /\bthe best\b/, /\b(the )?first (ai|platform|solar)/, /\bleading\b/, /always right/, /\bexact(ly)? (figure|price|saving)/])
      expect(words).not.toMatch(w);
  });
});
